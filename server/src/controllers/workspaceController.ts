import { Response } from 'express';
import {
  CreateWorkspaceSchema,
  ResolveConflictSchema,
  StateMutationSchema,
  applyFieldChangeToState,
  createDefaultWorkspaceState,
  sanitizeStateForSync,
} from '@statesync/shared';
import { AuthenticatedRequest } from '../middleware/auth.js';
import { HttpError } from '../middleware/errorHandler.js';
import { WorkspaceModel } from '../models/Workspace.js';
import { WorkspaceSnapshotModel } from '../models/WorkspaceSnapshot.js';
import { StateMutationModel } from '../models/StateMutation.js';
import { SyncConflictModel } from '../models/SyncConflict.js';
import { ActivityLogModel } from '../models/ActivityLog.js';
import { getSocketServer, processStateMutation } from '../services/syncService.js';

export async function listWorkspaces(req: AuthenticatedRequest, res: Response): Promise<void> {
  const userId = req.user!.id;
  const workspaces = await WorkspaceModel.find({ ownerId: userId })
    .sort({ updatedAt: -1 })
    .select('name description revision schemaVersion lastSyncedAt lastDeviceId state.workflow state.navigation state.selectedWidgetId createdAt updatedAt');

  res.json({
    workspaces: workspaces.map((w) => ({
      id: w._id.toString(),
      name: w.name,
      description: w.description,
      revision: w.revision,
      schemaVersion: w.schemaVersion,
      lastSyncedAt: w.lastSyncedAt,
      lastDeviceId: w.lastDeviceId,
      workflowStage: w.state?.workflow?.stage,
      currentRoute: w.state?.navigation?.currentRoute,
      selectedWidgetId: w.state?.selectedWidgetId,
      updatedAt: w.updatedAt,
    })),
  });
}

export async function createWorkspace(req: AuthenticatedRequest, res: Response): Promise<void> {
  const userId = req.user!.id;
  const parsed = CreateWorkspaceSchema.parse(req.body);
  const state = createDefaultWorkspaceState(
    parsed.template || 'default',
    req.auth!.deviceId,
    req.auth!.sessionId
  );

  const workspace = await WorkspaceModel.create({
    ownerId: userId,
    name: parsed.name,
    description: parsed.description || '',
    revision: 1,
    schemaVersion: 1,
    state,
    lastDeviceId: req.auth!.deviceId,
  });

  await WorkspaceSnapshotModel.create({
    workspaceId: workspace._id,
    ownerId: userId,
    revision: 1,
    schemaVersion: 1,
    label: 'Initial Snapshot',
    deviceId: req.auth!.deviceId,
    state,
  });

  await ActivityLogModel.create({
    ownerId: userId,
    workspaceId: workspace._id,
    deviceId: req.auth!.deviceId,
    eventType: 'WORKSPACE_CREATED',
    summary: `Created workspace "${workspace.name}"`,
  });

  res.status(201).json({
    workspace: {
      id: workspace._id.toString(),
      name: workspace.name,
      description: workspace.description,
      revision: workspace.revision,
      state: workspace.state,
      lastSyncedAt: workspace.lastSyncedAt,
    },
  });
}

export async function getWorkspace(req: AuthenticatedRequest, res: Response): Promise<void> {
  const userId = req.user!.id;
  const workspace = await WorkspaceModel.findOne({
    _id: req.params.id,
    ownerId: userId,
  });
  if (!workspace) {
    throw new HttpError(404, 'Workspace not found');
  }

  const unresolvedConflicts = await SyncConflictModel.countDocuments({
    workspaceId: workspace._id,
    ownerId: userId,
    status: 'unresolved',
  });

  res.json({
    workspace: {
      id: workspace._id.toString(),
      name: workspace.name,
      description: workspace.description,
      revision: workspace.revision,
      schemaVersion: workspace.schemaVersion,
      state: workspace.state,
      lastSyncedAt: workspace.lastSyncedAt,
      lastDeviceId: workspace.lastDeviceId,
      unresolvedConflicts,
    },
  });
}

export async function updateWorkspaceMeta(req: AuthenticatedRequest, res: Response): Promise<void> {
  const userId = req.user!.id;
  const { name, description } = req.body as { name?: string; description?: string };
  const workspace = await WorkspaceModel.findOneAndUpdate(
    { _id: req.params.id, ownerId: userId },
    {
      $set: {
        ...(name ? { name: String(name).trim().slice(0, 100) } : {}),
        ...(description !== undefined ? { description: String(description).slice(0, 500) } : {}),
      },
    },
    { new: true }
  );
  if (!workspace) {
    throw new HttpError(404, 'Workspace not found');
  }
  res.json({
    workspace: {
      id: workspace._id.toString(),
      name: workspace.name,
      description: workspace.description,
      revision: workspace.revision,
    },
  });
}

export async function deleteWorkspace(req: AuthenticatedRequest, res: Response): Promise<void> {
  const userId = req.user!.id;
  const workspace = await WorkspaceModel.findOneAndDelete({
    _id: req.params.id,
    ownerId: userId,
  });
  if (!workspace) {
    throw new HttpError(404, 'Workspace not found');
  }
  await Promise.all([
    WorkspaceSnapshotModel.deleteMany({ workspaceId: workspace._id }),
    StateMutationModel.deleteMany({ workspaceId: workspace._id }),
    SyncConflictModel.deleteMany({ workspaceId: workspace._id }),
  ]);
  res.json({ ok: true });
}

export async function submitMutation(req: AuthenticatedRequest, res: Response): Promise<void> {
  const userId = req.user!.id;
  const parsed = StateMutationSchema.parse({
    ...req.body,
    workspaceId: req.params.id,
  });

  const result = await processStateMutation(userId, parsed);
  res.json(result);
}

export async function getStateHistory(req: AuthenticatedRequest, res: Response): Promise<void> {
  const userId = req.user!.id;
  const workspace = await WorkspaceModel.findOne({ _id: req.params.id, ownerId: userId });
  if (!workspace) {
    throw new HttpError(404, 'Workspace not found');
  }

  const [snapshots, mutations] = await Promise.all([
    WorkspaceSnapshotModel.find({ workspaceId: workspace._id, ownerId: userId })
      .sort({ revision: -1 })
      .limit(50),
    StateMutationModel.find({ workspaceId: workspace._id, ownerId: userId })
      .sort({ resultingRevision: -1 })
      .limit(50)
      .select('mutationId deviceId baseRevision resultingRevision opType targetPath status createdAt'),
  ]);

  res.json({
    currentRevision: workspace.revision,
    snapshots: snapshots.map((s) => ({
      id: s._id.toString(),
      revision: s.revision,
      label: s.label,
      deviceId: s.deviceId,
      createdAt: s.createdAt,
      state: s.state,
    })),
    mutations,
  });
}

export async function createManualSnapshot(req: AuthenticatedRequest, res: Response): Promise<void> {
  const userId = req.user!.id;
  const workspace = await WorkspaceModel.findOne({ _id: req.params.id, ownerId: userId });
  if (!workspace) {
    throw new HttpError(404, 'Workspace not found');
  }
  const label = (req.body?.label as string) || `Manual Checkpoint (rev ${workspace.revision})`;
  const snap = await WorkspaceSnapshotModel.create({
    workspaceId: workspace._id,
    ownerId: userId,
    revision: workspace.revision,
    schemaVersion: workspace.schemaVersion,
    label,
    deviceId: req.auth!.deviceId,
    state: workspace.state,
  });

  res.status(201).json({
    snapshot: {
      id: snap._id.toString(),
      revision: snap.revision,
      label: snap.label,
      deviceId: snap.deviceId,
      createdAt: snap.createdAt,
    },
  });
}

export async function restoreSnapshot(req: AuthenticatedRequest, res: Response): Promise<void> {
  const userId = req.user!.id;
  const workspace = await WorkspaceModel.findOne({ _id: req.params.id, ownerId: userId });
  if (!workspace) {
    throw new HttpError(404, 'Workspace not found');
  }

  const snapshot = await WorkspaceSnapshotModel.findOne({
    _id: req.params.snapshotId,
    workspaceId: workspace._id,
    ownerId: userId,
  });
  if (!snapshot) {
    throw new HttpError(404, 'Snapshot not found');
  }

  // Non-destructive restore: create a NEW revision & snapshot preserving all history
  const nextRevision = workspace.revision + 1;
  const restoredState = sanitizeStateForSync(snapshot.state);

  workspace.state = restoredState;
  workspace.revision = nextRevision;
  workspace.lastSyncedAt = new Date();
  workspace.lastDeviceId = req.auth!.deviceId;
  await workspace.save();

  await WorkspaceSnapshotModel.create({
    workspaceId: workspace._id,
    ownerId: userId,
    revision: nextRevision,
    schemaVersion: workspace.schemaVersion,
    label: `Restored from rev ${snapshot.revision}`,
    deviceId: req.auth!.deviceId,
    state: restoredState,
  });

  await ActivityLogModel.create({
    ownerId: userId,
    workspaceId: workspace._id,
    deviceId: req.auth!.deviceId,
    eventType: 'VERSION_RESTORED',
    summary: `Restored workspace to snapshot rev ${snapshot.revision} as new rev ${nextRevision}`,
  });

  const io = getSocketServer();
  if (io) {
    io.to(`workspace:${workspace._id.toString()}`).emit('state:updated', {
      workspaceId: workspace._id.toString(),
      revision: nextRevision,
      state: restoredState,
      sourceDeviceId: req.auth!.deviceId,
    });
  }

  res.json({
    revision: nextRevision,
    state: restoredState,
    restoredFromRevision: snapshot.revision,
  });
}

export async function listConflicts(req: AuthenticatedRequest, res: Response): Promise<void> {
  const userId = req.user!.id;
  const workspace = await WorkspaceModel.findOne({ _id: req.params.id, ownerId: userId });
  if (!workspace) {
    throw new HttpError(404, 'Workspace not found');
  }

  const conflicts = await SyncConflictModel.find({
    workspaceId: workspace._id,
    ownerId: userId,
  }).sort({ createdAt: -1 });

  res.json({ conflicts });
}

export async function resolveConflict(req: AuthenticatedRequest, res: Response): Promise<void> {
  const userId = req.user!.id;
  const parsed = ResolveConflictSchema.parse(req.body);

  const conflict = await SyncConflictModel.findOne({
    conflictId: req.params.conflictId,
    workspaceId: req.params.id,
    ownerId: userId,
  });
  if (!conflict) {
    throw new HttpError(404, 'Conflict not found');
  }

  const workspace = await WorkspaceModel.findOne({ _id: req.params.id, ownerId: userId });
  if (!workspace) {
    throw new HttpError(404, 'Workspace not found');
  }

  let winningValue: unknown = conflict.remoteValue;
  if (parsed.resolution === 'resolved_local') {
    winningValue = conflict.localValue;
  } else if (parsed.resolution === 'resolved_merged') {
    winningValue = parsed.mergedValue !== undefined ? parsed.mergedValue : conflict.localValue;
  }

  const nextState = applyFieldChangeToState(workspace.state, {
    path: conflict.fieldPath,
    newValue: winningValue,
  });
  const nextRevision = workspace.revision + 1;

  workspace.state = nextState;
  workspace.revision = nextRevision;
  workspace.lastSyncedAt = new Date();
  workspace.lastDeviceId = req.auth!.deviceId;
  await workspace.save();

  conflict.status = parsed.resolution;
  conflict.resolvedValue = winningValue;
  conflict.resolvedAt = new Date();
  await conflict.save();

  await ActivityLogModel.create({
    ownerId: userId,
    workspaceId: workspace._id,
    deviceId: req.auth!.deviceId,
    eventType: 'CONFLICT_RESOLVED',
    summary: `Resolved conflict on ${conflict.fieldPath} (${parsed.resolution})`,
  });

  const io = getSocketServer();
  if (io) {
    io.to(`workspace:${workspace._id.toString()}`).emit('state:updated', {
      workspaceId: workspace._id.toString(),
      revision: nextRevision,
      state: nextState,
      sourceDeviceId: req.auth!.deviceId,
    });
  }

  res.json({
    conflict,
    revision: nextRevision,
    state: nextState,
  });
}
