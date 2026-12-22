import { execFile } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { basename } from 'node:path';
import { promisify } from 'node:util';
import type { ReaAnalysisResult, ReaAnalyzeRequest, ReaCapabilities } from '@jarvis/shared';
import { REA_REPO_URL, REA_SETUP_CMD } from './mock-adapter.js';
import { validateSandboxedTargetPath } from './sandbox.js';
import type { ReaAdapter } from './types.js';

const execFileAsync = promisify(execFile);

export interface CliReaAdapterOptions {
  allowedRoots: string[];
  timeoutMs: number;
  maxBufferBytes: number;
}

export class CliReaAdapter implements ReaAdapter {
  constructor(private readonly options: CliReaAdapterOptions) {}

  getCapabilities(): ReaCapabilities {
    return {
      mode: 'cli',
      repository: REA_REPO_URL,
      setupCommand: REA_SETUP_CMD,
      supportedKinds: ['javascript-app', 'electron-asar'],
      allowedRootCount: this.options.allowedRoots.length,
      note: 'Sandboxed live CLI mode enabled via execFile (no shell). Paths must resolve inside REA_ALLOWED_ROOTS.'
    };
  }

  async analyze(request: ReaAnalyzeRequest): Promise<ReaAnalysisResult> {
    const start = Date.now();
    // Enforce allowlist & symlink escape protection before invoking any process
    const safePath = validateSandboxedTargetPath(request.targetPath, this.options.allowedRoots);
    const label = basename(safePath);

    const binOverride = process.env['REA_BIN_PATH'];
    const command = binOverride ? process.execPath : 'npx';
    const args = binOverride
      ? [binOverride, 'analyze-javascript-application', safePath, '--json']
      : ['-y', 'rea-agents@latest', 'analyze-javascript-application', safePath, '--json'];

    if (!binOverride && process.platform === 'win32') {
      throw new Error(
        'On Windows, set REA_BIN_PATH to the installed rea-agents JS entry script so execFile runs safely without shell:true.'
      );
    }

    const { stdout } = await execFileAsync(command, args, {
      shell: false,
      timeout: this.options.timeoutMs,
      maxBuffer: this.options.maxBufferBytes,
      windowsHide: true
    });

    const raw = JSON.parse(stdout) as Record<string, unknown>;
    const limitations = Array.isArray(raw['limitations'])
      ? raw['limitations'].filter((v): v is string => typeof v === 'string')
      : [];
    const unknowns = Array.isArray(raw['unknowns'])
      ? raw['unknowns'].filter((v): v is string => typeof v === 'string')
      : [];

    return {
      jobId: `rea-cli-${randomUUID().slice(0, 8)}`,
      mode: 'cli',
      targetLabel: label,
      kind: request.kind,
      summary: `Completed live static analysis via morluto/rea on "${label}".`,
      evidence: [
        {
          id: 'ev-summary',
          category: 'entrypoint',
          label: `Parsed REA JSON payload (${Object.keys(raw).length} top-level fields)`,
          source: label,
          confidence: 'high'
        }
      ],
      limitations,
      unknowns,
      analyzedAt: new Date().toISOString(),
      durationMs: Date.now() - start
    };
  }
}
