import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth.js';
import { DeviceModel } from '../models/Device.js';
import { AuthSessionModel } from '../models/AuthSession.js';
import { ActivityLogModel } from '../models/ActivityLog.js';
import { HttpError } from '../middleware/errorHandler.js';

export async function registerOrHeartbeatDevice(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const userId = req.user!.id;
  const deviceId = (req.body?.deviceId as string) || req.auth!.deviceId;

  const device = await DeviceModel.findOneAndUpdate(
    { userId, deviceId },
    {
      $set: {
        deviceName: (req.body?.deviceName as string) || 'Web Browser',
        browser: (req.body?.browser as string) || 'Browser',
        os: (req.body?.os as string) || 'Unknown OS',
        online: req.body?.online !== undefined ? Boolean(req.body.online) : true,
        lastActiveAt: new Date(),
        ...(req.body?.currentWorkspaceId ? { currentWorkspaceId: String(req.body.currentWorkspaceId) } : {}),
        ...(req.body?.lastAcknowledgedRevision !== undefined
          ? { lastAcknowledgedRevision: Number(req.body.lastAcknowledgedRevision) }
          : {}),
        ...(req.body?.syncStatus ? { syncStatus: req.body.syncStatus } : {}),
        ...(req.body?.viewportPrefs ? { viewportPrefs: req.body.viewportPrefs } : {}),
      },
    },
    { upsert: true, new: true }
  );

  res.json({ device });
}

export async function listDevices(req: AuthenticatedRequest, res: Response): Promise<void> {
  const userId = req.user!.id;
  const [devices, sessions, activity] = await Promise.all([
    DeviceModel.find({ userId }).sort({ lastActiveAt: -1 }),
    AuthSessionModel.find({ userId, revoked: false, expiresAt: { $gt: new Date() } }).sort({
      lastSeenAt: -1,
    }),
    ActivityLogModel.find({ ownerId: userId }).sort({ createdAt: -1 }).limit(30),
  ]);

  res.json({
    currentDeviceId: req.auth!.deviceId,
    currentSessionId: req.auth!.sessionId,
    devices,
    activeSessions: sessions.map((s) => ({
      sessionId: s.sessionId,
      deviceId: s.deviceId,
      lastSeenAt: s.lastSeenAt,
      createdAt: s.createdAt,
      isCurrent: s.sessionId === req.auth!.sessionId,
    })),
    activity,
  });
}

export async function revokeSession(req: AuthenticatedRequest, res: Response): Promise<void> {
  const userId = req.user!.id;
  const { sessionId } = req.params;

  const session = await AuthSessionModel.findOneAndUpdate(
    { sessionId, userId },
    { $set: { revoked: true } },
    { new: true }
  );
  if (!session) {
    throw new HttpError(404, 'Session not found');
  }

  await DeviceModel.updateOne(
    { userId, deviceId: session.deviceId },
    { $set: { online: false, syncStatus: 'offline' } }
  );

  await ActivityLogModel.create({
    ownerId: userId,
    deviceId: session.deviceId,
    eventType: 'SESSION_REVOKED',
    summary: `Revoked session on device ${session.deviceId}`,
  });

  res.json({ ok: true, revokedSessionId: sessionId });
}
