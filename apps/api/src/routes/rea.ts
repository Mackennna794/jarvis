import { Hono } from 'hono';
import { ReaAnalyzeRequestSchema } from '@jarvis/shared';
import { ReaSandboxError, type ReaAdapter } from '../adapters/rea/types.js';

export function createReaRouter(rea: ReaAdapter): Hono {
  const app = new Hono();

  app.get('/capabilities', c => c.json(rea.getCapabilities()));

  app.post('/analyze', async c => {
    let body: unknown;
    try {
      body = await c.req.json();
    } catch {
      return c.json({ error: { code: 'INVALID_JSON', message: 'Malformed JSON body.' } }, 400);
    }

    const parsed = ReaAnalyzeRequestSchema.safeParse(body);
    if (!parsed.success) {
      return c.json(
        {
          error: {
            code: 'VALIDATION_ERROR',
            message: parsed.error.issues[0]?.message ?? 'Invalid analysis request.'
          }
        },
        400
      );
    }

    try {
      const result = await rea.analyze(parsed.data);
      return c.json(result);
    } catch (err) {
      if (err instanceof ReaSandboxError) {
        const status = err.code === 'TARGET_NOT_FOUND' ? 404 : 403;
        return c.json(
          {
            error: {
              code: err.code,
              message: err.message,
              requestId: c.get('requestId')
            }
          },
          status
        );
      }
      throw err;
    }
  });

  return app;
}
