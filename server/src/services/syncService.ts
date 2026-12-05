import crypto from 'crypto';
import { Server as SocketIOServer } from 'socket.io';
import {
  evaluateAndApplyMutation,
  RecentFieldEdit,
  sanitizeStateForSync,
  StateMutation,
  WorkspaceState,
} from '@statesync/shared';
import { WorkspaceModel } from '../models/Workspace.js';
import { StateMutationModel } from '../models/StateMutation.js';
import { WorkspaceSnapshotModel } from '../models/WorkspaceSnapshot.js';
import { SyncConflictModel } from '../models/SyncConflict.js';
import { DeviceModel } from '../models/Device.js';
import { ActivityLogModel } from '../models/ActivityLog.js';
import { HttpError } from '../middleware/errorHandler.js';

let ioInstance: SocketIOServer | null = null;

export function setSocketServer(io: SocketIOServer): void {
  ioInstance = io;
}

export function getSocketServer(): SocketIOServer | null {
  return ioInstance;
}

export interface ProcessMutationResult {
  duplicate: boolean;
  mutationId: string;
  revision: number;
  status: 'acknowledged' | 'merged' | 'conflict';
  autoMerged: boolean;
  conflicts: Array<{
    conflictId: string;
    fieldPath: string;
    localValue: unknown;
    remoteValue: unknown;
    serverRevision: number;
  }>;
  state: WorkspaceState;
}

export async function processStateMutation(
  userId: string,
  rawMutation: StateMutation
): Promise<ProcessMutationResult> {
  const mutation: StateMutation = {
    ...rawMutation,
    payload: sanitizeStateForSync(rawMutation.payload),
  };

  // 1. Idempotency: check if mutationId was already processed
  const existing = await StateMutationModel.findOne({ mutationId: mutation.mutationId });
  if (existing) {
    const workspace = await WorkspaceModel.findOne({
      _id: existing.workspaceId,
      ownerId: userId,
    });
    if (!workspace) {
      throw new HttpError(403, 'Unauthorized workspace access');
    }
    return {
      duplicate: true,
      mutationId: existing.mutationId,
      revision: workspace.revision,
      status: existing.status,
      autoMerged: existing.status === 'merged',
      conflicts: [],
      state: workspace.state,
    };
  }

  // 2. Optimistic concurrency retry loop (max 3 attempts on racing writes)
  for (let attempt = 0; attempt < 3; attempt++) {
    const workspace = await WorkspaceModel.findOne({
      _id: mutation.workspaceId,
      ownerId: userId,
    });
    if (!workspace) {
      throw new HttpError(404, 'Workspace not found or access denied');
    }

    const currentRevision = workspace.revision;
    const recentMutations = await StateMutationModel.find({
      workspaceId: workspace._id,
      resultingRevision: { $gt: mutation.baseRevision },
    })
      .sort({ resultingRevision: 1 })
      .limit(100);

    const deviceIds = [...new Set(recentMutations.map((m) => m.deviceId))];
    const devices = await DeviceModel.find({ userId, deviceId: { $in: deviceIds } });
    const deviceNameMap = new Map(devices.map((d) => [d.deviceId, d.deviceName]));

    const recentEdits: RecentFieldEdit[] = [];
    for (const rm of recentMutations) {
      for (const fc of rm.fieldChanges || []) {
        recentEdits.push({
          revision: rm.resultingRevision,
          fieldPath: fc.path,
          deviceId: rm.deviceId,
          deviceName: deviceNameMap.get(rm.deviceId) || rm.deviceId,
          newValue: fc.newValue,
        });
      }
    }

    const evaluation = evaluateAndApplyMutation({
      workspaceId: workspace._id.toString(),
      currentState: workspace.state,
      currentRevision,
      incomingMutation: mutation,
      recentEditsSinceBase: recentEdits,
    });

    const hasConflicts = evaluation.conflicts.length > 0;
    const didMutateState = evaluation.appliedPaths.length > 0 || !hasConflicts;
    const nextRevision = didMutateState ? currentRevision + 1 : currentRevision;

    if (didMutateState) {
      const updated = await WorkspaceModel.findOneAndUpdate(
        { _id: workspace._id, ownerId: userId, revision: currentRevision },
        {
          $set: {
            state: evaluation.nextState,
            revision: nextRevision,
            lastSyncedAt: new Date(),
            lastDeviceId: mutation.deviceId,
          },
        },
        { new: true }
      );
      if (!updated) {
        // Another concurrent request won the revision; retry loop
        continue;
      }
    }

    const status: 'acknowledged' | 'merged' | 'conflict' = hasConflicts
      ? 'conflict'
      : evaluation.autoMerged
        ? 'merged'
        : 'acknowledged';

    try {
      await StateMutationModel.create({
        mutationId: mutation.mutationId,
        workspaceId: workspace._id,
        ownerId: userId,
        deviceId: mutation.deviceId,
        sessionId: mutation.sessionId,
        baseRevision: mutation.baseRevision,
        resultingRevision: nextRevision,
        opType: mutation.opType,
        targetPath: mutation.targetPath,
        payload: mutation.payload,
        fieldChanges: mutation.fieldChanges,
        status,
        schemaVersion: mutation.schemaVersion,
        clientTimestamp: mutation.timestamp,
      });
    } catch (err: unknown) {
      // Handle race where duplicate mutationId inserted simultaneously
      if (typeof err === 'object' && err !== null && 'code' in err && (err as { code: number }).code === 11000) {
        const latestWs = await WorkspaceModel.findById(workspace._id);
        return {
          duplicate: true,
          mutationId: mutation.mutationId,
          revision: latestWs?.revision ?? nextRevision,
          status,
          autoMerged: evaluation.autoMerged,
          conflicts: [],
          state: latestWs?.state ?? evaluation.nextState,
        };
      }
      throw err;
    }

    const localDevice = await DeviceModel.findOne({ userId, deviceId: mutation.deviceId });
    const createdConflicts: ProcessMutationResult['conflicts'] = [];

    if (hasConflicts) {
      for (const c of evaluation.conflicts) {
        const conflictId = `conf-${crypto.randomUUID()}`;
        await SyncConflictModel.create({
          conflictId,
          workspaceId: workspace._id,
          ownerId: userId,
          mutationId: mutation.mutationId,
          fieldPath: c.fieldPath,
          widgetId: c.widgetId,
          localValue: c.localValue,
          remoteValue: c.remoteValue,
          baseRevision: c.baseRevision,
          serverRevision: c.serverRevision,
          localDeviceId: c.localDeviceId,
          localDeviceName: localDevice?.deviceName || c.localDeviceId,
          remoteDeviceId: c.remoteDeviceId,
          remoteDeviceName: c.remoteDeviceName || c.remoteDeviceId,
          status: 'unresolved',
        });
        createdConflicts.push({
          conflictId,
          fieldPath: c.fieldPath,
          localValue: c.localValue,
          remoteValue: c.remoteValue,
          serverRevision: c.serverRevision,
        });
      }
    }

    // Periodic snapshot every 5 revisions or on workflow/structural changes
    if (
      didMutateState &&
      (nextRevision % 5 === 0 ||
        mutation.opType === 'ADD_WIDGET' ||
        mutation.opType === 'REMOVE_WIDGET' ||
        mutation.opType === 'UPDATE_WORKFLOW')
    ) {
      await WorkspaceSnapshotModel.create({
        workspaceId: workspace._id,
        ownerId: userId,
        revision: nextRevision,
        schemaVersion: mutation.schemaVersion,
        label:
          mutation.opType === 'UPDATE_WORKFLOW'
            ? 'Workflow Stage Checkpoint'
            : `Revision ${nextRevision} Snapshot`,
        deviceId: mutation.deviceId,
        state: evaluation.nextState,
      });
    }

    await DeviceModel.findOneAndUpdate(
      { userId, deviceId: mutation.deviceId },
      {
        $set: {
          lastActiveAt: new Date(),
          lastAcknowledgedRevision: nextRevision,
          currentWorkspaceId: workspace._id.toString(),
          syncStatus: hasConflicts ? 'conflict' : 'synced',
          online: true,
        },
      }
    );

    await ActivityLogModel.create({
      ownerId: userId,
      workspaceId: workspace._id,
      deviceId: mutation.deviceId,
      eventType: hasConflicts ? 'CONFLICT_DETECTED' : 'MUTATION_SYNCED',
      summary: hasConflicts
        ? `Conflict detected on ${createdConflicts.map((c) => c.fieldPath).join(', ')} at rev ${nextRevision}`
        : `Synced ${mutation.opType} (rev ${nextRevision})`,
      metadata: { mutationId: mutation.mutationId, revision: nextRevision, status },
    });

    if (ioInstance) {
      const room = `workspace:${workspace._id.toString()}`;
      if (didMutateState) {
        ioInstance.to(room).emit('state:updated', {
          workspaceId: workspace._id.toString(),
          revision: nextRevision,
          state: evaluation.nextState,
          sourceDeviceId: mutation.deviceId,
          mutationId: mutation.mutationId,
          autoMerged: evaluation.autoMerged,
        });
      }
      if (hasConflicts) {
        ioInstance.to(room).emit('conflict:detected', {
          workspaceId: workspace._id.toString(),
          conflicts: createdConflicts,
        });
      }
    }

    return {
      duplicate: false,
      mutationId: mutation.mutationId,
      revision: nextRevision,
      status,
      autoMerged: evaluation.autoMerged,
      conflicts: createdConflicts,
      state: evaluation.nextState,
    };
  }

  throw new HttpError(409, 'Concurrent modification conflict; please retry');
}
