import { Activity, ShieldCheck, Cpu, Radio } from 'lucide-react';
import type { ReaCapabilities } from '@jarvis/shared';

interface TelemetryRailProps {
  calmMode: boolean;
  listening: boolean;
  reaCapabilities: ReaCapabilities | null;
}

const STREAM_LINES = [
  'ARC.CORE // FLUX NOMINAL 99.4%',
  'SHADER.GLSL // FRESNEL + SCANLINE LOCKED',
  'VOICE.BUS // 60FPS ZERO-GC REF ACTIVE',
  'SANDBOX.REA // REALPATH ALLOWLIST ENFORCED',
  'AUTH.COOKIE // HTTPONLY SAMESITE=LAX',
  'A11Y.GUARD // WCAG 2.1 AA CONTRAST OK'
];

export function TelemetryRail({ calmMode, listening, reaCapabilities }: TelemetryRailProps) {
  return (
    <aside
      aria-label="System telemetry"
      className="holo-panel flex w-full flex-col gap-3 p-4 lg:max-w-[270px]"
    >
      <div className="flex items-center justify-between border-b border-[var(--color-border)] pb-2">
        <span className="font-display flex items-center gap-2 text-xs font-semibold tracking-[0.14em] text-[#00E5FF] uppercase">
          <Activity size={14} aria-hidden="true" />
          Telemetry
        </span>
        <span className="text-[11px] text-[#2DE39E]">● ONLINE</span>
      </div>

      <dl className="grid grid-cols-1 gap-2.5 text-xs">
        <div className="flex items-center justify-between gap-2">
          <dt className="flex items-center gap-1.5 text-[#94C5DB]">
            <Radio size={13} aria-hidden="true" />
            Voice Bus
          </dt>
          <dd className={listening ? 'text-[#2DE39E]' : 'text-[#E6F7FF]'}>
            {listening ? 'LISTENING' : 'STANDBY'}
          </dd>
        </div>

        <div className="flex items-center justify-between gap-2">
          <dt className="flex items-center gap-1.5 text-[#94C5DB]">
            <Cpu size={13} aria-hidden="true" />
            Motion Mode
          </dt>
          <dd className={calmMode ? 'text-[#FFB020]' : 'text-[#00E5FF]'}>
            {calmMode ? 'CALM (REDUCED)' : 'KINETIC'}
          </dd>
        </div>

        <div className="flex items-center justify-between gap-2">
          <dt className="flex items-center gap-1.5 text-[#94C5DB]">
            <ShieldCheck size={13} aria-hidden="true" />
            REA Engine
          </dt>
          <dd className="text-[#E6F7FF] uppercase">{reaCapabilities?.mode ?? 'MOCK'}</dd>
        </div>
      </dl>

      {/* Scrolling Antigravity telemetry feed (pauses on hover, stops in Calm Mode) */}
      <div
        className="relative h-24 overflow-hidden border-t border-[var(--color-border)] pt-2"
        aria-hidden="true"
      >
        <ul
          className={`space-y-1.5 text-[11px] text-[#6EA2BC] ${calmMode ? '' : 'animate-telemetry-scroll'}`}
        >
          {[...STREAM_LINES, ...STREAM_LINES].map((line, index) => (
            <li key={`${index}-${line}`} className="truncate">
              {line}
            </li>
          ))}
        </ul>
      </div>
    </aside>
  );
}
