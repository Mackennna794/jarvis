import { randomBytes } from 'node:crypto';
import { z } from 'zod';

const ServerEnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  API_PORT: z.coerce.number().int().min(1).max(65535).default(8787),
  ALLOWED_ORIGINS: z
    .string()
    .default('http://localhost:5173')
    .transform(v =>
      v
        .split(',')
        .map(s => s.trim())
        .filter(Boolean)
    ),
  AUTH_SECRET: z.string().min(32).optional(),
  SESSION_SECRET: z.string().min(32).optional(),
  SESSION_TTL_SECONDS: z.coerce.number().int().min(300).max(604800).default(86400),
  JARVIS_ACCESS_PASSKEY: z.string().optional(),
  AUTH_REQUIRED: z
    .enum(['true', 'false'])
    .default('false')
    .transform(v => v === 'true'),
  REA_MODE: z.enum(['mock', 'cli']).default('mock'),
  REVERSE_ENG_SANDBOX_PATH: z.string().optional(),
  REA_ALLOWED_ROOTS: z
    .string()
    .default('')
    .transform(v =>
      v
        .split(',')
        .map(s => s.trim())
        .filter(Boolean)
    ),
  REA_TIMEOUT_MS: z.coerce.number().int().min(1000).max(120000).default(30000),
  REA_MAX_BUFFER_BYTES: z.coerce.number().int().min(65536).max(20971520).default(5242880),
  GEMINI_API_KEY: z.string().optional(),
  OPENAI_API_KEY: z.string().optional(),
  LLM_PROVIDER: z.enum(['persona', 'gemini', 'openai', 'anthropic', 'ollama']).default('persona'),
  LLM_API_KEY: z.string().optional(),
  LLM_MODEL: z.string().optional()
});

export interface ServerConfig {
  nodeEnv: 'development' | 'test' | 'production';
  apiPort: number;
  allowedOrigins: string[];
  sessionSecret: string;
  hasAuthSecret: boolean;
  sessionTtlSeconds: number;
  accessPasskey: string | undefined;
  authRequired: boolean;
  reaMode: 'mock' | 'cli';
  reaAllowedRoots: string[];
  reaTimeoutMs: number;
  reaMaxBufferBytes: number;
  geminiApiKey: string | undefined;
  openaiApiKey: string | undefined;
  llmProvider: 'persona' | 'gemini' | 'openai' | 'anthropic' | 'ollama';
  llmApiKey: string | undefined;
  llmModel: string | undefined;
}

export function loadServerConfig(env: NodeJS.ProcessEnv = process.env): ServerConfig {
  // Normalize empty-string optional secrets so Zod min(32) never trips on blank `.env` placeholders
  const blankKeys = new Set([
    'AUTH_SECRET',
    'SESSION_SECRET',
    'GEMINI_API_KEY',
    'OPENAI_API_KEY',
    'LLM_API_KEY',
    'REVERSE_ENG_SANDBOX_PATH',
    'LLM_MODEL'
  ]);
  const normalized: NodeJS.ProcessEnv = Object.fromEntries(
    Object.entries(env).filter(
      ([k, v]) => !(blankKeys.has(k) && v !== undefined && v.trim() === '')
    )
  );

  const parsed = ServerEnvSchema.parse(normalized);
  const explicitAuthSecret = parsed.AUTH_SECRET ?? parsed.SESSION_SECRET;

  if (parsed.NODE_ENV === 'production') {
    if (!explicitAuthSecret) {
      throw new Error('AUTH_SECRET (or SESSION_SECRET, >= 32 chars) is mandatory in production.');
    }
    if (!parsed.JARVIS_ACCESS_PASSKEY || parsed.JARVIS_ACCESS_PASSKEY.length < 12) {
      throw new Error('JARVIS_ACCESS_PASSKEY (>= 12 chars) is mandatory in production.');
    }
  }

  const geminiApiKey =
    parsed.GEMINI_API_KEY ?? (parsed.LLM_PROVIDER === 'gemini' ? parsed.LLM_API_KEY : undefined);
  const openaiApiKey =
    parsed.OPENAI_API_KEY ?? (parsed.LLM_PROVIDER === 'openai' ? parsed.LLM_API_KEY : undefined);

  const sandboxFromSingle = parsed.REVERSE_ENG_SANDBOX_PATH
    ? [parsed.REVERSE_ENG_SANDBOX_PATH.trim()]
    : [];
  const mergedRoots = Array.from(new Set([...sandboxFromSingle, ...parsed.REA_ALLOWED_ROOTS]));

  return {
    nodeEnv: parsed.NODE_ENV,
    apiPort: parsed.API_PORT,
    allowedOrigins: parsed.ALLOWED_ORIGINS,
    sessionSecret: explicitAuthSecret ?? randomBytes(32).toString('hex'),
    hasAuthSecret: Boolean(explicitAuthSecret),
    sessionTtlSeconds: parsed.SESSION_TTL_SECONDS,
    accessPasskey: parsed.JARVIS_ACCESS_PASSKEY || undefined,
    authRequired: parsed.NODE_ENV === 'production' ? true : parsed.AUTH_REQUIRED,
    reaMode: parsed.REA_MODE,
    reaAllowedRoots: mergedRoots,
    reaTimeoutMs: parsed.REA_TIMEOUT_MS,
    reaMaxBufferBytes: parsed.REA_MAX_BUFFER_BYTES,
    geminiApiKey: geminiApiKey || undefined,
    openaiApiKey: openaiApiKey || undefined,
    llmProvider: geminiApiKey ? 'gemini' : parsed.LLM_PROVIDER,
    llmApiKey: geminiApiKey ?? openaiApiKey ?? parsed.LLM_API_KEY ?? undefined,
    llmModel: parsed.LLM_MODEL || undefined
  };
}
