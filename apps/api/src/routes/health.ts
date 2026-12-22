import { Hono } from 'hono';
import type { HealthResponse } from '@jarvis/shared';
import type { ServerConfig } from '../config/env.js';

const bootTime = Date.now();

export function createHealthRouter(config: ServerConfig): Hono {
  const app = new Hono();

  app.get('/', c => {
    const payload: HealthResponse = {
      status: 'ok',
      service: 'jarvis-api',
      version: '0.1.0',
      reaMode: config.reaMode,
      uptimeSeconds: Math.floor((Date.now() - bootTime) / 1000),
      timestamp: new Date().toISOString()
    };
    return c.json(payload);
  });

  return app;
}
