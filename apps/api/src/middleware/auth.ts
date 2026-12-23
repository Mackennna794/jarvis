import { createHmac, timingSafeEqual } from 'node:crypto';
import type { Context, MiddlewareHandler } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import type { ServerConfig } from '../config/env.js';

export const SESSION_COOKIE_NAME = 'jarvis_session';

export interface SessionPayload {
  sub: string;
  callsign: string;
  role: 'commander' | 'guest';
  exp: number;
}

function sign(data: string, secret: string): string {
  return createHmac('sha256', secret).update(data).digest('base64url');
}

export function createSessionToken(payload: SessionPayload, secret: string): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = sign(encoded, secret);
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string, secret: string): SessionPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return null;

  const expectedSig = sign(encoded, secret);
  const a = Buffer.from(providedSig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SessionPayload;
    if (typeof parsed.exp !== 'number' || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    if (typeof parsed.sub !== 'string' || typeof parsed.callsign !== 'string') {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function constantTimeEquals(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

export function issueSessionCookie(
  c: Context,
  config: ServerConfig,
  payload: SessionPayload
): void {
  const token = createSessionToken(payload, config.sessionSecret);
  setCookie(c, SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: config.nodeEnv === 'production',
    sameSite: 'Lax',
    path: '/',
    maxAge: config.sessionTtlSeconds
  });
}

export function clearSessionCookie(c: Context): void {
  deleteCookie(c, SESSION_COOKIE_NAME, { path: '/' });
}

export function readSession(c: Context, config: ServerConfig): SessionPayload | null {
  const token = getCookie(c, SESSION_COOKIE_NAME);
  if (!token) return null;
  return verifySessionToken(token, config.sessionSecret);
}

export function requireAuth(config: ServerConfig): MiddlewareHandler {
  return async (c, next) => {
    const session = readSession(c, config);
    if (session) {
      c.set('session', session);
      await next();
      return;
    }

    if (!config.authRequired) {
      c.set('session', {
        sub: 'local-guest',
        callsign: 'Sir (Demo)',
        role: 'guest',
        exp: Math.floor(Date.now() / 1000) + 3600
      });
      await next();
      return;
    }

    return c.json(
      {
        error: {
          code: 'UNAUTHORIZED',
          message: 'Authentication required. Please unlock J.A.R.V.I.S. first.',
          requestId: c.get('requestId')
        }
      },
      401
    );
  };
}
