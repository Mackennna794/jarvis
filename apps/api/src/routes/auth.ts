import { Hono } from 'hono';
import { AuthLoginRequestSchema, type AuthSession } from '@jarvis/shared';
import type { ServerConfig } from '../config/env.js';
import {
  clearSessionCookie,
  constantTimeEquals,
  issueSessionCookie,
  readSession
} from '../middleware/auth.js';

export function createAuthRouter(config: ServerConfig): Hono {
  const app = new Hono();

  app.get('/session', c => {
    const existing = readSession(c, config);
    const response: AuthSession = existing
      ? {
          authenticated: true,
          authRequired: config.authRequired,
          user: {
            id: existing.sub,
            callsign: existing.callsign,
            role: existing.role
          }
        }
      : {
          authenticated: !config.authRequired,
          authRequired: config.authRequired,
          user: config.authRequired
            ? null
            : { id: 'local-guest', callsign: 'Sir (Demo)', role: 'guest' }
        };
    return c.json(response);
  });

  app.post('/login', async c => {
    let body: unknown;
    try {
      body = await c.req.json();
    } catch {
      return c.json({ error: { code: 'INVALID_JSON', message: 'Malformed JSON body.' } }, 400);
    }

    const parsed = AuthLoginRequestSchema.safeParse(body);
    if (!parsed.success) {
      return c.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Passkey is required.' } },
        400
      );
    }

    if (!config.accessPasskey) {
      if (config.nodeEnv === 'production') {
        return c.json(
          { error: { code: 'AUTH_NOT_CONFIGURED', message: 'Server passkey is not configured.' } },
          503
        );
      }
      // Dev-only demo unlock when JARVIS_ACCESS_PASSKEY is intentionally blank
      issueSessionCookie(c, config, {
        sub: 'commander-dev',
        callsign: 'Sir',
        role: 'commander',
        exp: Math.floor(Date.now() / 1000) + config.sessionTtlSeconds
      });
      return c.json({
        authenticated: true,
        authRequired: config.authRequired,
        user: { id: 'commander-dev', callsign: 'Sir', role: 'commander' }
      } satisfies AuthSession);
    }

    if (!constantTimeEquals(parsed.data.passkey, config.accessPasskey)) {
      return c.json({ error: { code: 'INVALID_CREDENTIALS', message: 'Access denied.' } }, 401);
    }

    issueSessionCookie(c, config, {
      sub: 'commander-primary',
      callsign: 'Sir',
      role: 'commander',
      exp: Math.floor(Date.now() / 1000) + config.sessionTtlSeconds
    });

    return c.json({
      authenticated: true,
      authRequired: config.authRequired,
      user: { id: 'commander-primary', callsign: 'Sir', role: 'commander' }
    } satisfies AuthSession);
  });

  app.post('/logout', c => {
    clearSessionCookie(c);
    return c.json({ ok: true });
  });

  return app;
}
