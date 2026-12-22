import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { PersonaAdapter } from './adapters/llm/persona-adapter.js';
import type { JarvisLlmAdapter } from './adapters/llm/types.js';
import { CliReaAdapter } from './adapters/rea/cli-adapter.js';
import { MockReaAdapter } from './adapters/rea/mock-adapter.js';
import type { ReaAdapter } from './adapters/rea/types.js';
import type { ServerConfig } from './config/env.js';
import { requireAuth, type SessionPayload } from './middleware/auth.js';
import { handleApiError } from './middleware/error.js';
import {
  csrfOriginGuard,
  rateLimitMiddleware,
  securityHeadersMiddleware
} from './middleware/security.js';
import { createAssistantRouter } from './routes/assistant.js';
import { createAuthRouter } from './routes/auth.js';
import {
  createBrainHealthRouter,
  createBrainProtectedRouter,
  createGeminiLiveRouter,
  createSystemRouter
} from './routes/brain.js';
import { createHealthRouter } from './routes/health.js';
import { createReaRouter } from './routes/rea.js';

declare module 'hono' {
  interface ContextVariableMap {
    requestId: string;
    session: SessionPayload;
  }
}

export interface AppDependencies {
  reaAdapter?: ReaAdapter;
  llmAdapter?: JarvisLlmAdapter;
}

export function createApp(config: ServerConfig, deps: AppDependencies = {}): Hono {
  const app = new Hono();

  const reaAdapter: ReaAdapter =
    deps.reaAdapter ??
    (config.reaMode === 'cli'
      ? new CliReaAdapter({
          allowedRoots: config.reaAllowedRoots,
          timeoutMs: config.reaTimeoutMs,
          maxBufferBytes: config.reaMaxBufferBytes
        })
      : new MockReaAdapter(config.reaAllowedRoots.length));

  const llmAdapter: JarvisLlmAdapter =
    deps.llmAdapter ??
    new PersonaAdapter({
      llmProvider: config.llmProvider,
      llmApiKey: config.llmApiKey,
      llmModel: config.llmModel,
      reaMode: config.reaMode
    });

  app.onError(handleApiError);
  app.use('*', securityHeadersMiddleware());
  app.use(
    '*',
    cors({
      origin: origin => (config.allowedOrigins.includes(origin) ? origin : ''),
      credentials: true,
      allowMethods: ['GET', 'POST', 'OPTIONS'],
      allowHeaders: ['Content-Type', 'X-Request-Id']
    })
  );
  app.use('*', csrfOriginGuard(config.allowedOrigins));

  app.route('/api/health', createHealthRouter(config));
  app.use('/api/auth/*', rateLimitMiddleware(20, 60_000));
  app.route('/api/auth', createAuthRouter(config));

  const authGuard = requireAuth(config);

  // Dual Live Brain Gateway (masked health is safe to read; token & ChatGPT tool are auth-gated)
  app.use('/api/brain/*', rateLimitMiddleware(30, 60_000));
  app.route('/api/brain', createBrainHealthRouter(config));
  app.route('/api/brain', createBrainProtectedRouter(config, authGuard));

  app.use('/api/live/*', rateLimitMiddleware(20, 60_000));
  app.route('/api/live', createGeminiLiveRouter(config, authGuard));

  app.use('/api/system/*', rateLimitMiddleware(20, 60_000), authGuard);
  app.route('/api/system', createSystemRouter());

  app.use('/api/assistant/*', rateLimitMiddleware(40, 60_000), authGuard);
  app.route('/api/assistant', createAssistantRouter(llmAdapter));

  app.use('/api/rea/*', rateLimitMiddleware(20, 60_000), authGuard);
  app.route('/api/rea', createReaRouter(reaAdapter));

  app.notFound(c =>
    c.json(
      {
        error: {
          code: 'NOT_FOUND',
          message: `Route ${c.req.method} ${c.req.path} does not exist.`,
          requestId: c.get('requestId')
        }
      },
      404
    )
  );

  return app;
}
