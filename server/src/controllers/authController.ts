import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Request, Response } from 'express';
import { LoginSchema, RegisterSchema, createDefaultWorkspaceState } from '@statesync/shared';
import { env } from '../config/env.js';
import { UserModel } from '../models/User.js';
import { AuthSessionModel } from '../models/AuthSession.js';
import { DeviceModel } from '../models/Device.js';
import { WorkspaceModel } from '../models/Workspace.js';
import { WorkspaceSnapshotModel } from '../models/WorkspaceSnapshot.js';
import { ActivityLogModel } from '../models/ActivityLog.js';
import { AuthenticatedRequest } from '../middleware/auth.js';
import { HttpError } from '../middleware/errorHandler.js';

function issueSessionAndCookie(
  res: Response,
  user: { _id: { toString(): string }; name: string; email: string; role: 'user' | 'admin' },
  deviceId: string,
  sessionId: string
): string {
  const token = jwt.sign(
    {
      userId: user._id.toString(),
      sessionId,
      deviceId,
      role: user.role,
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn as jwt.SignOptions['expiresIn'] }
  );

  res.cookie(env.cookieName, token, {
    httpOnly: true,
    secure: env.cookieSecure,
    sameSite: env.cookieSecure ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });

  return token;
}

export async function register(req: Request, res: Response): Promise<void> {
  const parsed = RegisterSchema.parse(req.body);
  const existing = await UserModel.findOne({ email: parsed.email.toLowerCase() });
  if (existing) {
    throw new HttpError(409, 'An account with this email already exists');
  }

  const passwordHash = await bcrypt.hash(parsed.password, 10);
  const user = await UserModel.create({
    name: parsed.name,
    email: parsed.email.toLowerCase(),
    passwordHash,
    role: 'user',
  });

  const deviceId = (req.body.deviceId as string) || `dev-${crypto.randomUUID().slice(0, 8)}`;
  const sessionId = `sess-${crypto.randomUUID()}`;

  await AuthSessionModel.create({
    sessionId,
    userId: user._id,
    deviceId,
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  });

  await DeviceModel.create({
    deviceId,
    userId: user._id,
    deviceName: (req.body.deviceName as string) || 'Primary Workstation',
    browser: (req.body.browser as string) || 'Browser',
    os: (req.body.os as string) || 'Desktop',
    online: true,
    lastAcknowledgedRevision: 1,
  });

  const initialState = createDefaultWorkspaceState('default', deviceId, sessionId);
  const workspace = await WorkspaceModel.create({
    ownerId: user._id,
    name: 'Operations Command Center',
    description: 'Default cross-device StateSync workspace',
    revision: 1,
    schemaVersion: 1,
    state: initialState,
    lastDeviceId: deviceId,
  });

  await WorkspaceSnapshotModel.create({
    workspaceId: workspace._id,
    ownerId: user._id,
    revision: 1,
    schemaVersion: 1,
    label: 'Initial Workspace',
    deviceId,
    state: initialState,
  });

  await ActivityLogModel.create({
    ownerId: user._id,
    workspaceId: workspace._id,
    deviceId,
    eventType: 'USER_REGISTERED',
    summary: 'Account and initial workspace created',
  });

  const token = issueSessionAndCookie(res, user, deviceId, sessionId);
  res.status(201).json({
    user: { id: user._id.toString(), name: user.name, email: user.email, role: user.role },
    sessionId,
    deviceId,
    token,
    defaultWorkspaceId: workspace._id.toString(),
  });
}

export async function login(req: Request, res: Response): Promise<void> {
  const parsed = LoginSchema.parse(req.body);
  const user = await UserModel.findOne({ email: parsed.email.toLowerCase() });
  if (!user) {
    throw new HttpError(401, 'Invalid email or password');
  }

  const valid = await bcrypt.compare(parsed.password, user.passwordHash);
  if (!valid) {
    throw new HttpError(401, 'Invalid email or password');
  }

  const deviceId = (req.body.deviceId as string) || `dev-${crypto.randomUUID().slice(0, 8)}`;
  const sessionId = `sess-${crypto.randomUUID()}`;

  await AuthSessionModel.create({
    sessionId,
    userId: user._id,
    deviceId,
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  });

  await DeviceModel.findOneAndUpdate(
    { userId: user._id, deviceId },
    {
      $set: {
        deviceName: parsed.deviceName || 'Web Browser',
        browser: parsed.browser || 'Browser',
        os: parsed.os || 'Unknown OS',
        online: true,
        lastActiveAt: new Date(),
      },
    },
    { upsert: true, new: true }
  );

  await ActivityLogModel.create({
    ownerId: user._id,
    deviceId,
    eventType: 'USER_LOGIN',
    summary: `Signed in from ${parsed.deviceName || deviceId}`,
  });

  const token = issueSessionAndCookie(res, user, deviceId, sessionId);
  res.json({
    user: { id: user._id.toString(), name: user.name, email: user.email, role: user.role },
    sessionId,
    deviceId,
    token,
  });
}

export async function demoLogin(req: Request, res: Response): Promise<void> {
  const demoEmail = 'demo@statesync.dev';
  let user = await UserModel.findOne({ email: demoEmail });
  if (!user) {
    const passwordHash = await bcrypt.hash('StateSyncDemo2026!', 10);
    user = await UserModel.create({
      name: 'Alex Rivera (Demo)',
      email: demoEmail,
      passwordHash,
      role: 'user',
    });
  }

  const deviceId = (req.body?.deviceId as string) || `dev-${crypto.randomUUID().slice(0, 8)}`;
  const sessionId = `sess-${crypto.randomUUID()}`;

  await AuthSessionModel.create({
    sessionId,
    userId: user._id,
    deviceId,
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  });

  await DeviceModel.findOneAndUpdate(
    { userId: user._id, deviceId },
    {
      $set: {
        deviceName: (req.body?.deviceName as string) || 'Demo Workstation',
        browser: (req.body?.browser as string) || 'Chrome',
        os: (req.body?.os as string) || 'Windows',
        online: true,
        lastActiveAt: new Date(),
      },
    },
    { upsert: true, new: true }
  );

  let workspace = await WorkspaceModel.findOne({ ownerId: user._id }).sort({ updatedAt: -1 });
  if (!workspace) {
    const initialState = createDefaultWorkspaceState('default', deviceId, sessionId);
    workspace = await WorkspaceModel.create({
      ownerId: user._id,
      name: 'Operations Command Center',
      description: 'Preconfigured StateSync demonstration workspace',
      revision: 1,
      schemaVersion: 1,
      state: initialState,
      lastDeviceId: deviceId,
    });
    await WorkspaceSnapshotModel.create({
      workspaceId: workspace._id,
      ownerId: user._id,
      revision: 1,
      schemaVersion: 1,
      label: 'Demo Baseline Snapshot',
      deviceId,
      state: initialState,
    });
  }

  const token = issueSessionAndCookie(res, user, deviceId, sessionId);
  res.json({
    user: { id: user._id.toString(), name: user.name, email: user.email, role: user.role },
    sessionId,
    deviceId,
    token,
    defaultWorkspaceId: workspace._id.toString(),
  });
}

export async function logout(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (req.auth) {
    await AuthSessionModel.updateOne(
      { sessionId: req.auth.sessionId },
      { $set: { revoked: true } }
    );
    await DeviceModel.updateOne(
      { userId: req.auth.userId, deviceId: req.auth.deviceId },
      { $set: { online: false, lastActiveAt: new Date() } }
    );
  }
  res.clearCookie(env.cookieName, { path: '/' });
  res.json({ ok: true });
}

export async function me(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user || !req.auth) {
    throw new HttpError(401, 'Not authenticated');
  }
  res.json({
    user: req.user,
    sessionId: req.auth.sessionId,
    deviceId: req.auth.deviceId,
  });
}
