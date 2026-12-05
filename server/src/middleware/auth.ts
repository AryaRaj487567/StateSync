import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { AuthSessionModel } from '../models/AuthSession.js';
import { UserModel } from '../models/User.js';

export interface AuthPayload {
  userId: string;
  sessionId: string;
  deviceId: string;
  role: 'user' | 'admin';
}

export interface AuthenticatedRequest extends Request {
  auth?: AuthPayload;
  user?: {
    id: string;
    name: string;
    email: string;
    role: 'user' | 'admin';
  };
}

export function extractToken(req: Request): string | null {
  const cookieToken = req.cookies?.[env.cookieName];
  if (typeof cookieToken === 'string' && cookieToken.length > 0) {
    return cookieToken;
  }
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return null;
}

export function verifyJwtToken(token: string): AuthPayload {
  return jwt.verify(token, env.jwtSecret) as AuthPayload;
}

export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const token = extractToken(req);
    if (!token) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const payload = verifyJwtToken(token);
    const session = await AuthSessionModel.findOne({
      sessionId: payload.sessionId,
      userId: payload.userId,
      revoked: false,
      expiresAt: { $gt: new Date() },
    });

    if (!session) {
      res.status(401).json({ error: 'Session expired or revoked' });
      return;
    }

    const user = await UserModel.findById(payload.userId).select('name email role');
    if (!user) {
      res.status(401).json({ error: 'User account not found' });
      return;
    }

    session.lastSeenAt = new Date();
    await session.save();

    req.auth = payload;
    req.user = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
    };
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired authentication token' });
  }
}
