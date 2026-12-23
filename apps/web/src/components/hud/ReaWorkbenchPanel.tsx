import { type FormEvent, useState } from 'react';
import { AlertTriangle, Binary, CheckCircle2, Loader2, ShieldAlert } from 'lucide-react';
import type { ReaAnalysisResult, ReaCapabilities, ReaTargetKind } from '@jarvis/shared';

interface ReaWorkbenchPanelProps {
  capabilities: ReaCapabilities | null;
  result: ReaAnalysisResult | null;
  loading: boolean;
  onAnalyze: (targetPath: string, kind: ReaTargetKind) => void;
}

export function ReaWorkbenchPanel({
  capabilities,
  result,
  loading,
  onAnalyze
}: ReaWorkbenchPanelProps) {
  const [targetPath, setTargetPath] = useState('./samples/demo-app');
  const [kind, setKind] = useState<ReaTargetKind>('javascript-app');
  const [fieldError, setFieldError] = useState<string | null>(null);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const cleaned = targetPath.trim();
    if (!cleaned) {
      setFieldError('Enter an authorized target path inside REA_ALLOWED_ROOTS.');
      return;
    }
    setFieldError(null);
    onAnalyze(cleaned, kind);
  };

  return (
    <section
      aria-label="Reverse engineering workbench"
      className="holo-panel flex w-full flex-col gap-3 p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border)] pb-2">
        <h2 className="font-display flex items-center gap-2 text-sm font-semibold tracking-[0.12em] text-[#00E5FF] uppercase">
          <Binary size={16} aria-hidden="true" />
          REA Workbench
        </h2>
        <span className="rounded-[2px] border border-[var(--color-border)] px-2 py-0.5 text-[11px] text-[#FFB020] uppercase">
          {capabilities?.mode ?? 'mock'} mode
        </span>
      </div>

      <p className="text-[11px] leading-relaxed text-[#94C5DB]">
        Adapter for{' '}
        <a
          href="https://github.com/morluto/rea"
          target="_blank"
          rel="noreferrer"
          className="text-[#00E5FF] underline underline-offset-2 hover:text-[#5CF0FF]"
        >
          morluto/rea
        </a>
        . Setup on host:{' '}
        <code className="rounded bg-[#030711] px-1.5 py-0.5 text-[#E6F7FF]">
          npx rea-agents@latest setup --client antigravity
        </code>
      </p>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <label
            htmlFor="rea-target-path"
            className="mb-1 block text-[11px] tracking-[0.1em] text-[#94C5DB] uppercase"
          >
            Authorized Target Path
          </label>
          <input
            id="rea-target-path"
            type="text"
            value={targetPath}
            onChange={e => setTargetPath(e.target.value)}
            aria-invalid={Boolean(fieldError)}
            aria-describedby={fieldError ? 'rea-target-error' : undefined}
            className="min-h-[44px] w-full rounded-[4px] border border-[var(--color-border)] bg-[#030711]/90 px-3 text-xs text-[#E6F7FF]"
          />
          {fieldError && (
            <p
              id="rea-target-error"
              role="alert"
              className="mt-1 flex items-center gap-1 text-[11px] text-[#FF5C77]"
            >
              <AlertTriangle size={12} aria-hidden="true" />
              {fieldError}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="rea-target-kind"
            className="mb-1 block text-[11px] tracking-[0.1em] text-[#94C5DB] uppercase"
          >
            Target Type
          </label>
          <select
            id="rea-target-kind"
            value={kind}
            onChange={e => setKind(e.target.value as ReaTargetKind)}
            className="min-h-[44px] w-full rounded-[4px] border border-[var(--color-border)] bg-[#030711]/90 px-2 text-xs text-[#E6F7FF]"
          >
            <option value="javascript-app">JavaScript App</option>
            <option value="electron-asar">Electron ASAR</option>
            <option value="binary-metadata">Binary Metadata</option>
          </select>
        </div>

        <button
          type="submit"
          disabled={loading}
          aria-busy={loading}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[4px] border border-[var(--color-border-strong)] bg-[#0C1F35] px-4 py-2 text-xs font-medium tracking-wider text-[#00E5FF] uppercase transition hover:bg-[var(--color-accent-muted)] disabled:opacity-60 sm:col-span-3"
        >
          {loading ? (
            <>
              <Loader2 size={14} className="animate-spin" aria-hidden="true" />
              Inspecting...
            </>
          ) : (
            'Run Sandboxed Inspection'
          )}
        </button>
      </form>

      {result && (
        <div className="space-y-3 border-t border-[var(--color-border)] pt-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-[#2DE39E]">
              <CheckCircle2 size={14} aria-hidden="true" />
              {result.targetLabel} ({result.durationMs}ms)
            </span>
            <span className="text-[11px] text-[#6EA2BC]">{result.jobId}</span>
          </div>

          <p className="text-[#E6F7FF]">{result.summary}</p>

          <ul className="space-y-1.5">
            {result.evidence.map(item => (
              <li
                key={item.id}
                className="flex flex-col gap-0.5 rounded-[4px] border border-[var(--color-border)] bg-[#030711]/70 p-2 sm:flex-row sm:items-center sm:justify-between"
              >
                <span className="text-[#E6F7FF]">
                  <strong className="mr-2 text-[#00E5FF] uppercase">[{item.category}]</strong>
                  {item.label}
                </span>
                <span className="text-[11px] text-[#94C5DB]">
                  {item.source} · {item.confidence}
                </span>
              </li>
            ))}
          </ul>

          {result.limitations.length > 0 && (
            <div className="rounded-[4px] border border-[#FFB020]/30 bg-[#FFB020]/10 p-2 text-[11px] text-[#FFB020]">
              <p className="mb-1 flex items-center gap-1.5 font-semibold uppercase">
                <ShieldAlert size={13} aria-hidden="true" />
                Limitations
              </p>
              <ul className="list-disc pl-4 text-[#E6F7FF]">
                {result.limitations.map(lim => (
                  <li key={lim}>{lim}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
