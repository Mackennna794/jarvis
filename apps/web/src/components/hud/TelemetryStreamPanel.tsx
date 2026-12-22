import { Activity, CheckCircle2, Clock, AlertTriangle } from 'lucide-react';
import type { ToolTelemetryEvent } from '../../brain/brain-router.js';

export function TelemetryStreamPanel({ events }: { events: ToolTelemetryEvent[] }) {
  return (
    <section
      aria-label="Live telemetry and tool stream"
      className="holo-panel flex max-h-[380px] w-full flex-col gap-3 overflow-y-auto p-4 text-xs"
    >
      <div className="flex items-center justify-between border-b border-[var(--color-border)] pb-2">
        <h2 className="font-display flex items-center gap-2 text-sm font-semibold tracking-[0.12em] text-[#00E5FF] uppercase">
          <Activity size={15} aria-hidden="true" />
          Tool Stream ({events.length})
        </h2>
        <span className="text-[11px] text-[#94C5DB]">LEVEL 1</span>
      </div>

      {events.length === 0 ? (
        <p className="text-[#94C5DB]">
          No tool calls yet. Run a command, mint a Gemini Live token, invoke ChatGPT, or run REA
          inspection to see live latency telemetry here.
        </p>
      ) : (
        <ul className="space-y-2">
          {events.map(ev => (
            <li
              key={ev.id}
              className="flex flex-col gap-1 rounded-[4px] border border-[var(--color-border)] bg-[#030711]/75 p-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 font-semibold text-[#E6F7FF]">
                  {ev.status === 'ok' ? (
                    <CheckCircle2 size={13} className="text-[#2DE39E]" aria-hidden="true" />
                  ) : ev.status === 'mock' ? (
                    <Clock size={13} className="text-[#FFB020]" aria-hidden="true" />
                  ) : (
                    <AlertTriangle size={13} className="text-[#FF5C77]" aria-hidden="true" />
                  )}
                  {ev.tool}
                </span>
                <span className="text-[11px] text-[#00E5FF]">{ev.latencyMs}ms</span>
              </div>
              <p className="text-[11px] text-[#94C5DB]">
                [{ev.status.toUpperCase()}] {ev.summary}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
