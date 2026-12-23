import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { serve } from '@hono/node-server';
import { createApp } from './app.js';
import { loadServerConfig } from './config/env.js';

/** Minimal zero-dependency .env loader (Ponytail rule). Does not override existing env vars. */
function loadDotEnv(): void {
  const candidates = [resolve(process.cwd(), '.env'), resolve(process.cwd(), '../../.env')];
  for (const file of candidates) {
    if (!existsSync(file)) continue;
    const content = readFileSync(file, 'utf8');
    for (const rawLine of content.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#')) continue;
      const eqIdx = line.indexOf('=');
      if (eqIdx <= 0) continue;
      const key = line.slice(0, eqIdx).trim();
      let val = line.slice(eqIdx + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      if (process.env[key] === undefined) {
        process.env[key] = val;
      }
    }
    break;
  }
}

loadDotEnv();
const config = loadServerConfig();
const app = createApp(config);

serve(
  {
    fetch: app.fetch,
    port: config.apiPort
  },
  info => {
    console.warn(
      JSON.stringify({
        level: 'info',
        msg: 'jarvis_api_started',
        port: info.port,
        env: config.nodeEnv,
        reaMode: config.reaMode,
        llmProvider: config.llmProvider,
        authRequired: config.authRequired
      })
    );
  }
);
