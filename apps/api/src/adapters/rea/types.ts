import type { ReaAnalysisResult, ReaAnalyzeRequest, ReaCapabilities } from '@jarvis/shared';

export class ReaSandboxError extends Error {
  constructor(
    public readonly code:
      'PATH_TRAVERSAL' | 'PATH_OUTSIDE_ALLOWLIST' | 'NO_ALLOWED_ROOTS' | 'TARGET_NOT_FOUND',
    message: string
  ) {
    super(message);
    this.name = 'ReaSandboxError';
  }
}

export interface ReaAdapter {
  getCapabilities(): ReaCapabilities;
  analyze(request: ReaAnalyzeRequest): Promise<ReaAnalysisResult>;
}
