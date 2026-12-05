import mongoose, { Schema, Document } from 'mongoose';
import { WorkspaceState } from '@statesync/shared';

export interface IWorkspaceSnapshot extends Document {
  workspaceId: mongoose.Types.ObjectId;
  ownerId: mongoose.Types.ObjectId;
  revision: number;
  schemaVersion: number;
  label: string;
  deviceId: string;
  state: WorkspaceState;
  createdAt: Date;
}

const WorkspaceSnapshotSchema = new Schema<IWorkspaceSnapshot>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    revision: { type: Number, required: true },
    schemaVersion: { type: Number, required: true, default: 1 },
    label: { type: String, default: 'Automatic Snapshot' },
    deviceId: { type: String, required: true },
    state: { type: Schema.Types.Mixed, required: true },
  },
  { timestamps: true }
);

WorkspaceSnapshotSchema.index({ workspaceId: 1, revision: -1 });

export const WorkspaceSnapshotModel = mongoose.model<IWorkspaceSnapshot>(
  'WorkspaceSnapshot',
  WorkspaceSnapshotSchema
);
