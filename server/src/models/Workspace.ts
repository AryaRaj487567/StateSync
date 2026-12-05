import mongoose, { Schema, Document } from 'mongoose';
import { WorkspaceState } from '@statesync/shared';

export interface IWorkspace extends Document {
  ownerId: mongoose.Types.ObjectId;
  name: string;
  description: string;
  revision: number;
  schemaVersion: number;
  state: WorkspaceState;
  lastSyncedAt: Date;
  lastDeviceId?: string;
  createdAt: Date;
  updatedAt: Date;
}

const WorkspaceSchema = new Schema<IWorkspace>(
  {
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    revision: { type: Number, required: true, default: 1 },
    schemaVersion: { type: Number, required: true, default: 1 },
    state: { type: Schema.Types.Mixed, required: true },
    lastSyncedAt: { type: Date, default: Date.now },
    lastDeviceId: { type: String },
  },
  { timestamps: true }
);

WorkspaceSchema.index({ ownerId: 1, updatedAt: -1 });

export const WorkspaceModel = mongoose.model<IWorkspace>('Workspace', WorkspaceSchema);
