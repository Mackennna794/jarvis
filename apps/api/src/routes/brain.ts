import { createHmac, randomUUID } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Hono } from 'hono';
import {
  ChatGptToolRequestSchema,
  type BrainHealth,
  type ChatGptToolResponse,
  type GeminiTokenResponse,
  type SystemMemoryResponse
} from '@jarvis/shared';
import type { ServerConfig } from '../config/env.js';
import type { MiddlewareHandler } from 'hono';

function buildMcpReadiness(): BrainHealth['mcpServers'] {
  const repoRoot = existsSync(resolve(process.cwd(), '.mcp.json'))
    ? process.cwd()
    : resolve(process.cwd(), '../..');
  return {
    rea: existsSync(resolve(repoRoot, '.mcp.json')),
    ponytail: existsSync(resolve(repoRoot, '.skills/ponytail/SKILL.md')),
    rtk: existsSync(resolve(repoRoot, '.skills/rtk/README.md'))
  };
}

export function createBrainHealthRouter(config: ServerConfig): Hono {
  const app = new Hono();

  app.get('/health', c => {
    const hasGeminiKey = Boolean(config.geminiApiKey);
    const hasOpenAiKey = Boolean(config.openaiApiKey);
    const activeMode: BrainHealth['activeMode'] =
      hasGeminiKey && hasOpenAiKey
        ? 'live'
        : hasGeminiKey || hasOpenAiKey
          ? 'hybrid'
          : 'mock-replay';

    const payload: BrainHealth = {
      hasGeminiKey,
      hasOpenAiKey,
      hasAuthSecret: config.hasAuthSecret,
      hasSandboxPath: config.reaAllowedRoots.length > 0,
      activeMode,
      primaryBrain: hasGeminiKey ? 'gemini-live' : 'local-core',
      secondaryTool: hasOpenAiKey ? 'openai-tool' : 'local-core',
      reaMode: config.reaMode,
      mcpServers: buildMcpReadiness(),
      timestamp: new Date().toISOString()
    };
    return c.json(payload);
  });

  return app;
}

export function createBrainProtectedRouter(
  config: ServerConfig,
  authGuard: MiddlewareHandler
): Hono {
  const app = new Hono();

  app.post('/chatgpt', authGuard, async c => {
    const start = Date.now();
    let body: unknown;
    try {
      body = await c.req.json();
    } catch {
      return c.json({ error: { code: 'INVALID_JSON', message: 'Malformed JSON body.' } }, 400);
    }

    const parsed = ChatGptToolRequestSchema.safeParse(body);
    if (!parsed.success) {
      return c.json(
        {
          error: {
            code: 'VALIDATION_ERROR',
            message: parsed.error.issues[0]?.message ?? 'Invalid ChatGPT tool request.'
          }
        },
        400
      );
    }

    const { prompt, purpose } = parsed.data;
    const model = 'gpt-4o-mini';

    if (config.openaiApiKey) {
      try {
        const res = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${config.openaiApiKey}`
          },
          body: JSON.stringify({
            model,
            messages: [
              {
                role: 'system',
                content: `You are J.A.R.V.I.S.'s silent secondary reasoning tool (${purpose}). Provide concise, accurate technical analysis. Do NOT adopt a competing greeting persona.`
              },
              { role: 'user', content: prompt }
            ]
          })
        });
        if (res.ok) {
          const data = (await res.json()) as {
            choices?: Array<{ message?: { content?: string } }>;
          };
          const reply = data.choices?.[0]?.message?.content?.trim();
          if (reply) {
            const payload: ChatGptToolResponse = {
              id: `gpt-${randomUUID().slice(0, 8)}`,
              mode: 'live',
              model,
              purpose,
              reply,
              durationMs: Date.now() - start,
              timestamp: new Date().toISOString()
            };
            return c.json(payload);
          }
        }
      } catch {
        // Gracefully fall through to mock-replay mode
      }
    }

    const payload: ChatGptToolResponse = {
      id: `gpt-mock-${randomUUID().slice(0, 8)}`,
      mode: 'mock',
      model: `${model}-replay`,
      purpose,
      reply: `[Mock-Replay ${purpose}] Secondary reasoning tool received: "${prompt.slice(0, 120)}". Set OPENAI_API_KEY in jarvis/.env to activate live OpenAI tool calls.`,
      durationMs: Math.max(8, Date.now() - start),
      timestamp: new Date().toISOString()
    };
    return c.json(payload);
  });

  return app;
}

export function createGeminiLiveRouter(config: ServerConfig, authGuard: MiddlewareHandler): Hono {
  const app = new Hono();

  app.post('/gemini-token', authGuard, async c => {
    const model = config.llmModel ?? 'gemini-2.5-flash';
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();

    // Live ephemeral token minting via Gemini auth_tokens endpoint (keeps GEMINI_API_KEY strictly server-side)
    if (config.geminiApiKey) {
      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1alpha/auth_tokens?key=${encodeURIComponent(config.geminiApiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              uses: 1,
              expireTime: expiresAt,
              newSessionExpireTime: new Date(Date.now() + 60 * 1000).toISOString()
            })
          }
        );
        if (res.ok) {
          const data = (await res.json()) as { name?: string };
          if (data.name) {
            const payload: GeminiTokenResponse = {
              mode: 'live',
              token: data.name,
              expiresAt,
              model,
              note: 'Short-lived ephemeral Gemini Live token minted server-side.'
            };
            return c.json(payload);
          }
        }
      } catch {
        // Gracefully fall back to mock ephemeral session token
      }
    }

    // Mock/replay ephemeral token (HMAC-signed with server secret, never exposes any provider API key)
    const nonce = randomUUID();
    const sig = createHmac('sha256', config.sessionSecret)
      .update(`${nonce}:${expiresAt}`)
      .digest('base64url')
      .slice(0, 24);
    const payload: GeminiTokenResponse = {
      mode: 'mock',
      token: `ephem_mock_${nonce.slice(0, 8)}_${sig}`,
      expiresAt,
      model,
      note: config.geminiApiKey
        ? 'Gemini ephemeral endpoint unavailable; running in mock-replay mode.'
        : 'Mock-replay token issued. Add GEMINI_API_KEY to jarvis/.env for live Gemini Live audio/vision tokens.'
    };
    return c.json(payload);
  });

  return app;
}

export function createSystemRouter(): Hono {
  const app = new Hono();

  app.get('/memory', c => {
    const candidates = [
      resolve(process.cwd(), 'MEMORY.md'),
      resolve(process.cwd(), '../../MEMORY.md')
    ];
    const file = candidates.find(p => existsSync(p));
    const content = file ? readFileSync(file, 'utf8') : '# MEMORY.md not found';
    const payload: SystemMemoryResponse = {
      path: 'jarvis/MEMORY.md',
      content,
      updatedAt: new Date().toISOString()
    };
    return c.json(payload);
  });

  return app;
}
