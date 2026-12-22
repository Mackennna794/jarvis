import { z } from 'zod';

const WebEnvSchema = z.object({
  VITE_API_BASE_URL: z.string().default('/api'),
  VITE_WAKE_PHRASE: z.string().default('hi jarvis'),
  VITE_AUTH_REQUIRED: z
    .enum(['true', 'false'])
    .default('false')
    .transform(v => v === 'true')
});

export const webEnv = WebEnvSchema.parse({
  VITE_API_BASE_URL: import.meta.env.VITE_API_BASE_URL,
  VITE_WAKE_PHRASE: import.meta.env.VITE_WAKE_PHRASE,
  VITE_AUTH_REQUIRED: import.meta.env.VITE_AUTH_REQUIRED
});
