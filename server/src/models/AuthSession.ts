import mongoose, { Schema, Document } from 'mongoose';

export interface IAuthSession extends Document {
  sessionId: string;
  userId: mongoose.Types.ObjectId;
  deviceId: string;
  revoked: boolean;
  expiresAt: Date;
  lastSeenAt: Date;
  createdAt: Date;
}

const AuthSessionSchema = new Schema<IAuthSession>(
  {
    sessionId: { type: String, required: true, unique: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    deviceId: { type: String, required: true, index: true },
    revoked: { type: Boolean, default: false, index: true },
    expiresAt: { type: Date, required: true, index: true },
    lastSeenAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export const AuthSessionModel = mongoose.model<IAuthSession>('AuthSession', AuthSessionSchema);
