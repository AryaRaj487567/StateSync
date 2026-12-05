import mongoose, { Schema, Document } from 'mongoose';

export interface IDevice extends Document {
  deviceId: string;
  userId: mongoose.Types.ObjectId;
  deviceName: string;
  browser: string;
  os: string;
  online: boolean;
  lastActiveAt: Date;
  lastAcknowledgedRevision: number;
  currentWorkspaceId?: string;
  syncStatus: 'synced' | 'syncing' | 'offline' | 'conflict';
  viewportPrefs?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

const DeviceSchema = new Schema<IDevice>(
  {
    deviceId: { type: String, required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    deviceName: { type: String, required: true, default: 'Unknown Device' },
    browser: { type: String, default: 'Browser' },
    os: { type: String, default: 'Unknown OS' },
    online: { type: Boolean, default: true },
    lastActiveAt: { type: Date, default: Date.now },
    lastAcknowledgedRevision: { type: Number, default: 0 },
    currentWorkspaceId: { type: String },
    syncStatus: { type: String, enum: ['synced', 'syncing', 'offline', 'conflict'], default: 'synced' },
    viewportPrefs: { type: Schema.Types.Mixed },
  },
  { timestamps: true }
);

DeviceSchema.index({ userId: 1, deviceId: 1 }, { unique: true });

export const DeviceModel = mongoose.model<IDevice>('Device', DeviceSchema);
