import { describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { loadServerConfig } from '../config/env.js';

describe('Dual Live Brain Gateway', () => {
  it('GET /api/brain/health exposes masked booleans only and never raw secrets', async () => {
    const config = loadServerConfig({
      NODE_ENV: 'test',
      GEMINI_API_KEY: 'dummy-test-gemini-value-1234567890',
      OPENAI_API_KEY: 'dummy-test-openai-value-1234567890',
      AUTH_SECRET: 'a'.repeat(32)
    });
    const app = createApp(config);

    const res = await app.request('/api/brain/health');
    expect(res.status).toBe(200);
    const rawText = await res.text();
    expect(rawText).not.toContain('dummy-test-gemini');
    expect(rawText).not.toContain('dummy-test-openai');
    expect(rawText).not.toContain('a'.repeat(32));

    const body = JSON.parse(rawText) as {
      hasGeminiKey: boolean;
      hasOpenAiKey: boolean;
      hasAuthSecret: boolean;
      activeMode: string;
    };
    expect(body.hasGeminiKey).toBe(true);
    expect(body.hasOpenAiKey).toBe(true);
    expect(body.hasAuthSecret).toBe(true);
    expect(body.activeMode).toBe('live');
  });

  it('returns mock-replay mode when keys are missing and enforces auth when enabled', async () => {
    const lockedConfig = loadServerConfig({ NODE_ENV: 'test', AUTH_REQUIRED: 'true' });
    const lockedApp = createApp(lockedConfig);
    expect((await lockedApp.request('/api/live/gemini-token', { method: 'POST' })).status).toBe(
      401
    );
    expect(
      (
        await lockedApp.request('/api/brain/chatgpt', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ prompt: 'review code' })
        })
      ).status
    ).toBe(401);

    const devConfig = loadServerConfig({ NODE_ENV: 'test', AUTH_REQUIRED: 'false' });
    const devApp = createApp(devConfig);

    const tokenRes = await devApp.request('/api/live/gemini-token', { method: 'POST' });
    expect(tokenRes.status).toBe(200);
    const tokenBody = (await tokenRes.json()) as { mode: string; token: string };
    expect(tokenBody.mode).toBe('mock');
    expect(tokenBody.token.startsWith('ephem_mock_')).toBe(true);

    const gptRes = await devApp.request('/api/brain/chatgpt', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: 'audit this shader', purpose: 'second-opinion' })
    });
    expect(gptRes.status).toBe(200);
    const gptBody = (await gptRes.json()) as { mode: string; reply: string };
    expect(gptBody.mode).toBe('mock');
    expect(gptBody.reply).toContain('Mock-Replay');
  });

  it('GET /api/system/memory serves MEMORY.md content', async () => {
    const config = loadServerConfig({ NODE_ENV: 'test', AUTH_REQUIRED: 'false' });
    const app = createApp(config);
    const res = await app.request('/api/system/memory');
    expect(res.status).toBe(200);
    const body = (await res.json()) as { path: string; content: string };
    expect(body.path).toBe('jarvis/MEMORY.md');
    expect(body.content.length).toBeGreaterThan(20);
  });
});
