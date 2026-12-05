import mongoose, { Schema, Document } from 'mongoose';

export interface IActivityLog extends Document {
  ownerId: mongoose.Types.ObjectId;
  workspaceId?: mongoose.Types.ObjectId;
  deviceId?: string;
  eventType: string;
  summary: string;
  metadata?: Record<string, unknown>;
  createdAt: Date;
}

const ActivityLogSchema = new Schema<IActivityLog>(
  {
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', index: true },
    deviceId: { type: String },
    eventType: { type: String, required: true },
    summary: { type: String, required: true },
    metadata: { type: Schema.Types.Mixed },
  },
  { timestamps: true }
);

ActivityLogSchema.index({ ownerId: 1, createdAt: -1 });

export const ActivityLogModel = mongoose.model<IActivityLog>('ActivityLog', ActivityLogSchema);
