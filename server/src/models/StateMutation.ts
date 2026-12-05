import mongoose, { Schema, Document } from 'mongoose';
import { FieldChange, MutationOpType } from '@statesync/shared';

export interface IStateMutation extends Document {
  mutationId: string;
  workspaceId: mongoose.Types.ObjectId;
  ownerId: mongoose.Types.ObjectId;
  deviceId: string;
  sessionId: string;
  baseRevision: number;
  resultingRevision: number;
  opType: MutationOpType;
  targetPath: string;
  payload: unknown;
  fieldChanges: FieldChange[];
  status: 'acknowledged' | 'merged' | 'conflict';
  schemaVersion: number;
  clientTimestamp: number;
  createdAt: Date;
}

const StateMutationSchema = new Schema<IStateMutation>(
  {
    mutationId: { type: String, required: true, unique: true, index: true },
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    deviceId: { type: String, required: true },
    sessionId: { type: String, required: true },
    baseRevision: { type: Number, required: true },
    resultingRevision: { type: Number, required: true },
    opType: { type: String, required: true },
    targetPath: { type: String, required: true },
    payload: { type: Schema.Types.Mixed },
    fieldChanges: { type: Schema.Types.Mixed, default: [] },
    status: { type: String, enum: ['acknowledged', 'merged', 'conflict'], default: 'acknowledged' },
    schemaVersion: { type: Number, default: 1 },
    clientTimestamp: { type: Number, required: true },
  },
  { timestamps: true }
);

StateMutationSchema.index({ workspaceId: 1, resultingRevision: -1 });

export const StateMutationModel = mongoose.model<IStateMutation>('StateMutation', StateMutationSchema);
