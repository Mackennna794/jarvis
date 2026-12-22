import { randomUUID } from 'node:crypto';
import { basename } from 'node:path';
import type { ReaAnalysisResult, ReaAnalyzeRequest, ReaCapabilities } from '@jarvis/shared';
import type { ReaAdapter } from './types.js';

export const REA_REPO_URL = 'https://github.com/morluto/rea';
export const REA_SETUP_CMD = 'npx rea-agents@latest setup --client antigravity';

export class MockReaAdapter implements ReaAdapter {
  constructor(private readonly allowedRootCount: number) {}

  getCapabilities(): ReaCapabilities {
    return {
      mode: 'mock',
      repository: REA_REPO_URL,
      setupCommand: REA_SETUP_CMD,
      supportedKinds: ['javascript-app', 'electron-asar', 'binary-metadata'],
      allowedRootCount: this.allowedRootCount,
      note: 'Deterministic mock mode active. Install Node.js, run setup, and set REA_MODE=cli + REA_ALLOWED_ROOTS to analyze real authorized targets.'
    };
  }

  async analyze(request: ReaAnalyzeRequest): Promise<ReaAnalysisResult> {
    const start = Date.now();
    const label = basename(request.targetPath) || 'sample-app';

    return {
      jobId: `rea-mock-${randomUUID().slice(0, 8)}`,
      mode: 'mock',
      targetLabel: label,
      kind: request.kind,
      summary: `Simulated ${request.kind} inspection for "${label}". Evidence schema mirrors morluto/rea structured JSON output.`,
      evidence: [
        {
          id: 'ev-1',
          category: 'entrypoint',
          label: 'dist/main.js -> window lifecycle bootstrap',
          source: `${label}/package.json#main`,
          confidence: 'high'
        },
        {
          id: 'ev-2',
          category: 'ipc',
          label: 'ipcMain.handle("telemetry:snapshot")',
          source: `${label}/src/main/ipc.ts:42`,
          confidence: 'high'
        },
        {
          id: 'ev-3',
          category: 'route',
          label: 'POST /api/sync (bearer token guard)',
          source: `${label}/src/renderer/api.ts:18`,
          confidence: 'medium'
        },
        {
          id: 'ev-4',
          category: 'module',
          label: 'crypto/vault-adapter (AES-256-GCM envelope)',
          source: `${label}/src/core/vault.ts:11`,
          confidence: 'high'
        },
        {
          id: 'ev-5',
          category: 'warning',
          label: 'Dynamic require() detected — static edge incomplete',
          source: `${label}/src/plugins/loader.ts:77`,
          confidence: 'low'
        }
      ],
      limitations: [
        'Running in mock mode: no local filesystem or binary was accessed.',
        'Native binary decompilation requires optional local Ghidra / JADX / Hopper / IDA providers.'
      ],
      unknowns: [
        'Runtime plugin manifest loaded dynamically over IPC.',
        'Live external network endpoints are intentionally unprobed.'
      ],
      analyzedAt: new Date().toISOString(),
      durationMs: Math.max(12, Date.now() - start)
    };
  }
}
