import crypto from 'node:crypto';
import { NextFunction, Request, Response } from 'express';
import { env } from '../config/env.js';
import { UnauthorizedError, ForbiddenError } from '../utils/errors.js';

export const ADMIN_COOKIE_NAME = 'lore_admin_session';
const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

interface SessionPayload {
  sub: string;
  username: string;
  exp: number;
}

function signPayload(payloadB64: string): string {
  return crypto
    .createHmac('sha256', env.SESSION_SECRET)
    .update(payloadB64)
    .digest('base64url');
}

export function createAdminSessionToken(adminId: string, username: string): string {
  const payload: SessionPayload = {
    sub: adminId,
    username,
    exp: Date.now() + SESSION_TTL_MS,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = signPayload(payloadB64);
  return `${payloadB64}.${sig}`;
}

export function verifyAdminSessionToken(token: string): SessionPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, providedSig] = parts;
  const expectedSig = signPayload(payloadB64);

  const providedBuf = Buffer.from(providedSig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (providedBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(providedBuf, expectedBuf)) return null;

  try {
    const payload = JSON.parse(
      Buffer.from(payloadB64, 'base64url').toString('utf8')
    ) as SessionPayload;
    if (!payload.sub || !payload.username || Date.now() > payload.exp) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export interface AuthenticatedRequest extends Request {
  admin?: {
    id: string;
    username: string;
  };
}

export function requireAdminAuth(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): void {
  const token = req.cookies?.[ADMIN_COOKIE_NAME];
  if (!token || typeof token !== 'string') {
    next(new UnauthorizedError('Administrator authentication required.'));
    return;
  }

  const session = verifyAdminSessionToken(token);
  if (!session) {
    next(new UnauthorizedError('Session expired or invalid. Please sign in again.'));
    return;
  }

  req.admin = { id: session.sub, username: session.username };
  next();
}

/**
 * Simple Origin check for mutating admin requests using cookie auth.
 */
export function verifyAdminOrigin(req: Request, _res: Response, next: NextFunction): void {
  if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') {
    next();
    return;
  }

  const origin = req.headers.origin;
  if (!origin) {
    // Allow non-browser clients (e.g. curl/supertest) without Origin header
    next();
    return;
  }

  const allowedOrigins = env.CORS_ORIGIN.split(',').map((o) => o.trim());
  if (!allowedOrigins.includes(origin)) {
    next(new ForbiddenError('Origin not allowed for administrative mutation.'));
    return;
  }

  next();
}
