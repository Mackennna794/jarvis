import { describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { loadServerConfig } from '../config/env.js';

describe('GET /api/health', () => {
  it('returns healthy status and security headers without leaking internals', async () => {
    const config = loadServerConfig({ NODE_ENV: 'test', REA_MODE: 'mock' });
    const app = createApp(config);

    const res = await app.request('/api/health');
    expect(res.status).toBe(200);
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');
    expect(res.headers.get('x-frame-options')).toBe('DENY');

    const body = (await res.json()) as { status: string; reaMode: string; service: string };
    expect(body.status).toBe('ok');
    expect(body.service).toBe('jarvis-api');
    expect(body.reaMode).toBe('mock');
  });
});
