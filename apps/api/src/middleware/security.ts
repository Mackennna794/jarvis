import { randomUUID } from 'node:crypto';
import type { MiddlewareHandler } from 'hono';

export function securityHeadersMiddleware(): MiddlewareHandler {
  return async (c, next) => {
    const requestId = c.req.header('x-request-id') ?? randomUUID();
    c.set('requestId', requestId);
    const start = Date.now();

    await next();

    c.header('X-Request-Id', requestId);
    c.header('X-Content-Type-Options', 'nosniff');
    c.header('X-Frame-Options', 'DENY');
    c.header('Referrer-Policy', 'strict-origin-when-cross-origin');
    c.header('Permissions-Policy', 'microphone=(self), camera=(), geolocation=()');
    c.header(
      'Content-Security-Policy',
      "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'"
    );

    const durationMs = Date.now() - start;
    // Structured JSON request log (never logs bodies, cookies, or secrets)
    console.warn(
      JSON.stringify({
        level: 'info',
        msg: 'http_request',
        requestId,
        method: c.req.method,
        path: c.req.path,
        status: c.res.status,
        durationMs
      })
    );
  };
}

interface Bucket {
  count: number;
  resetAt: number;
}

export function rateLimitMiddleware(maxRequests = 60, windowMs = 60_000): MiddlewareHandler {
  const buckets = new Map<string, Bucket>();

  return async (c, next) => {
    const ip =
      c.req.header('x-forwarded-for')?.split(',')[0]?.trim() ??
      c.req.header('x-real-ip') ??
      'local';
    const key = `${ip}:${c.req.path}`;
    const now = Date.now();
    const existing = buckets.get(key);

    if (!existing || now > existing.resetAt) {
      buckets.set(key, { count: 1, resetAt: now + windowMs });
      await next();
      return;
    }

    if (existing.count >= maxRequests) {
      return c.json(
        {
          error: {
            code: 'RATE_LIMITED',
            message: 'Too many requests. Please wait before retrying.',
            requestId: c.get('requestId')
          }
        },
        429
      );
    }

    existing.count += 1;
    await next();
  };
}

export function csrfOriginGuard(allowedOrigins: string[]): MiddlewareHandler {
  const allowSet = new Set(allowedOrigins);
  const safeMethods = new Set(['GET', 'HEAD', 'OPTIONS']);

  return async (c, next) => {
    if (safeMethods.has(c.req.method)) {
      await next();
      return;
    }

    const origin = c.req.header('origin');
    if (origin && !allowSet.has(origin)) {
      return c.json(
        {
          error: {
            code: 'CSRF_ORIGIN_DENIED',
            message: 'Request origin is not permitted.',
            requestId: c.get('requestId')
          }
        },
        403
      );
    }

    await next();
  };
}
