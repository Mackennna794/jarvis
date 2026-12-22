import { describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { loadServerConfig } from '../config/env.js';

describe('POST /api/assistant/command', () => {
  it('greets with "Hi sir" on wake phrase', async () => {
    const config = loadServerConfig({ NODE_ENV: 'test', AUTH_REQUIRED: 'false' });
    const app = createApp(config);

    const res = await app.request('/api/assistant/command', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: 'Hi J.A.R.V.I.S.' })
    });

    expect(res.status).toBe(200);
    const body = (await res.json()) as { reply: string; intent: string };
    expect(body.intent).toBe('greeting');
    expect(body.reply).toContain('Hi sir');
  });

  it('blocks unauthenticated requests when AUTH_REQUIRED is true', async () => {
    const config = loadServerConfig({ NODE_ENV: 'test', AUTH_REQUIRED: 'true' });
    const app = createApp(config);

    const res = await app.request('/api/assistant/command', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: 'status' })
    });

    expect(res.status).toBe(401);
  });

  it('blocks disallowed CSRF Origin headers', async () => {
    const config = loadServerConfig({
      NODE_ENV: 'test',
      ALLOWED_ORIGINS: 'http://localhost:5173'
    });
    const app = createApp(config);

    const res = await app.request('/api/assistant/command', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://evil.example'
      },
      body: JSON.stringify({ text: 'status' })
    });

    expect(res.status).toBe(403);
  });

  it('handles math safely, real diagnostics, notes CRUD, and REA scan actions', async () => {
    const config = loadServerConfig({ NODE_ENV: 'test', AUTH_REQUIRED: 'false' });
    const app = createApp(config);
    const send = (text: string) =>
      app.request('/api/assistant/command', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text })
      });

    const mathRes = (await (await send('calculate (256 * 12) + 8')).json()) as {
      intent: string;
      reply: string;
    };
    expect(mathRes.intent).toBe('math');
    expect(mathRes.reply).toContain('3,080');

    const diagRes = (await (await send('diagnostics')).json()) as {
      intent: string;
      reply: string;
    };
    expect(diagRes.intent).toBe('telemetry');
    expect(diagRes.reply).toContain('RAM');

    await send('remember deploy v1');
    const listRes = (await (await send('list notes')).json()) as { reply: string };
    expect(listRes.reply).toContain('deploy v1');
    const clearRes = (await (await send('clear notes')).json()) as { reply: string };
    expect(clearRes.reply).toContain('Cleared 1');

    const scanRes = (await (await send('scan ./samples/demo-app')).json()) as {
      action: { type: string; targetPath?: string };
    };
    expect(scanRes.action.type).toBe('run_rea_scan');
    expect(scanRes.action.targetPath).toBe('./samples/demo-app');
  });
});
