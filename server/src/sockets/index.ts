import { Server as HttpServer } from 'http';
import { Server as SocketIOServer, Socket } from 'socket.io';
import { StateMutationSchema } from '@statesync/shared';
import { env } from '../config/env.js';
import { AuthPayload, verifyJwtToken } from '../middleware/auth.js';
import { AuthSessionModel } from '../models/AuthSession.js';
import { WorkspaceModel } from '../models/Workspace.js';
import { DeviceModel } from '../models/Device.js';
import { processStateMutation, setSocketServer } from '../services/syncService.js';

interface AuthedSocket extends Socket {
  auth?: AuthPayload;
}

function parseCookies(cookieHeader?: string): Record<string, string> {
  if (!cookieHeader) return {};
  const result: Record<string, string> = {};
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx !== -1) {
      const k = part.slice(0, idx).trim();
      const v = decodeURIComponent(part.slice(idx + 1).trim());
      result[k] = v;
    }
  }
  return result;
}

export function initSocketServer(httpServer: HttpServer): SocketIOServer {
  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: env.clientOrigin.split(',').map((s) => s.trim()),
      credentials: true,
    },
  });

  setSocketServer(io);

  io.use(async (socket: AuthedSocket, next) => {
    try {
      const cookies = parseCookies(socket.handshake.headers.cookie);
      const token =
        (socket.handshake.auth?.token as string | undefined) || cookies[env.cookieName];
      if (!token) {
        return next(new Error('Authentication required'));
      }
      const payload = verifyJwtToken(token);
      const session = await AuthSessionModel.findOne({
        sessionId: payload.sessionId,
        userId: payload.userId,
        revoked: false,
        expiresAt: { $gt: new Date() },
      });
      if (!session) {
        return next(new Error('Session invalid or revoked'));
      }
      socket.auth = payload;
      next();
    } catch {
      next(new Error('Invalid socket token'));
    }
  });

  io.on('connection', async (socket: AuthedSocket) => {
    const auth = socket.auth!;
    await DeviceModel.updateOne(
      { userId: auth.userId, deviceId: auth.deviceId },
      { $set: { online: true, lastActiveAt: new Date() } }
    );

    socket.on('workspace:subscribe', async (workspaceId: string, ack?: (res: unknown) => void) => {
      const workspace = await WorkspaceModel.findOne({
        _id: workspaceId,
        ownerId: auth.userId,
      });
      if (!workspace) {
        ack?.({ ok: false, error: 'Workspace not found or unauthorized' });
        return;
      }
      const room = `workspace:${workspaceId}`;
      await socket.join(room);
      io.to(room).emit('device:presence', {
        deviceId: auth.deviceId,
        online: true,
        workspaceId,
      });
      ack?.({ ok: true, revision: workspace.revision });
    });

    socket.on('mutation:submit', async (rawMutation: unknown, ack?: (res: unknown) => void) => {
      try {
        const parsed = StateMutationSchema.parse(rawMutation);
        const result = await processStateMutation(auth.userId, parsed);
        ack?.({ ok: true, ...result });
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Mutation failed';
        ack?.({ ok: false, error: message });
      }
    });

    socket.on('device:heartbeat', async (data: { workspaceId?: string; revision?: number }) => {
      await DeviceModel.updateOne(
        { userId: auth.userId, deviceId: auth.deviceId },
        {
          $set: {
            online: true,
            lastActiveAt: new Date(),
            ...(data?.workspaceId ? { currentWorkspaceId: data.workspaceId } : {}),
            ...(data?.revision !== undefined ? { lastAcknowledgedRevision: data.revision } : {}),
          },
        }
      );
    });

    socket.on('disconnect', async () => {
      await DeviceModel.updateOne(
        { userId: auth.userId, deviceId: auth.deviceId },
        { $set: { online: false, lastActiveAt: new Date() } }
      );
      io.emit('device:presence', {
        deviceId: auth.deviceId,
        online: false,
      });
    });
  });

  return io;
}
