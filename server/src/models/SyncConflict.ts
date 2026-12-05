import mongoose, { Schema, Document } from 'mongoose';

export interface ISyncConflict extends Document {
  conflictId: string;
  workspaceId: mongoose.Types.ObjectId;
  ownerId: mongoose.Types.ObjectId;
  mutationId: string;
  fieldPath: string;
  widgetId?: string;
  localValue: unknown;
  remoteValue: unknown;
  baseRevision: number;
  serverRevision: number;
  localDeviceId: string;
  localDeviceName?: string;
  remoteDeviceId: string;
  remoteDeviceName?: string;
  status: 'unresolved' | 'resolved_local' | 'resolved_remote' | 'resolved_merged';
  resolvedValue?: unknown;
  resolvedAt?: Date;
  createdAt: Date;
}

const SyncConflictSchema = new Schema<ISyncConflict>(
  {
    conflictId: { type: String, required: true, unique: true, index: true },
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    mutationId: { type: String, required: true },
    fieldPath: { type: String, required: true },
    widgetId: { type: String },
    localValue: { type: Schema.Types.Mixed },
    remoteValue: { type: Schema.Types.Mixed },
    baseRevision: { type: Number, required: true },
    serverRevision: { type: Number, required: true },
    localDeviceId: { type: String, required: true },
    localDeviceName: { type: String },
    remoteDeviceId: { type: String, required: true },
    remoteDeviceName: { type: String },
    status: {
      type: String,
      enum: ['unresolved', 'resolved_local', 'resolved_remote', 'resolved_merged'],
      default: 'unresolved',
      index: true,
    },
    resolvedValue: { type: Schema.Types.Mixed },
    resolvedAt: { type: Date },
  },
  { timestamps: true }
);

SyncConflictSchema.index({ workspaceId: 1, status: 1, createdAt: -1 });

export const SyncConflictModel = mongoose.model<ISyncConflict>('SyncConflict', SyncConflictSchema);
