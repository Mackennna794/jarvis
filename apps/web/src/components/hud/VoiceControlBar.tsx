import { type FormEvent, type RefObject, useState } from 'react';
import { Hand, Mic, MicOff, Send, Sparkles, Volume2, VolumeX } from 'lucide-react';
import type { AssistantState } from '@jarvis/shared';
import { WaveformVisualizer } from './WaveformVisualizer.js';

interface VoiceControlBarProps {
  inputRef?: RefObject<HTMLInputElement | null>;
  assistantState: AssistantState;
  listening: boolean;
  clapActive: boolean;
  clapPulse: number;
  muted: boolean;
  calmMode: boolean;
  transcript: string;
  latestReply: string | null;
  onToggleListening: () => void;
  onToggleClap: () => void;
  onToggleMute: () => void;
  onWakeSimulate: () => void;
  onSubmitCommand: (text: string) => void;
}

const QUICK_COMMANDS = [
  { label: 'Diagnostics', cmd: 'diagnostics' },
  { label: 'Time', cmd: 'what time is it' },
  { label: '256 * 12', cmd: 'calculate 256 * 12' },
  { label: 'Scan demo-app', cmd: 'scan ./samples/demo-app' },
  { label: 'Notes', cmd: 'list notes' },
  { label: 'Sublevel UI', cmd: 'open templates' },
  { label: 'Help', cmd: 'help' }
];

export function VoiceControlBar({
  inputRef,
  assistantState,
  listening,
  clapActive,
  clapPulse,
  muted,
  calmMode,
  transcript,
  latestReply,
  onToggleListening,
  onToggleClap,
  onToggleMute,
  onWakeSimulate,
  onSubmitCommand
}: VoiceControlBarProps) {
  const [input, setInput] = useState('');

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;
    onSubmitCommand(trimmed);
    setInput('');
  };

  return (
    <section
      aria-label="Voice, clap wake, and command dock"
      className="holo-panel flex w-full flex-col gap-3 p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onToggleListening}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-[4px] bg-[#00E5FF] px-4 py-2 text-xs font-semibold tracking-wider text-[#021018] uppercase transition hover:bg-[#5CF0FF]"
            aria-pressed={listening}
          >
            {listening ? (
              <MicOff size={16} aria-hidden="true" />
            ) : (
              <Mic size={16} aria-hidden="true" />
            )}
            {listening ? 'Stop Listening' : 'Activate Voice'}
          </button>

          <button
            type="button"
            onClick={onToggleClap}
            aria-pressed={clapActive}
            className={`inline-flex min-h-[44px] items-center gap-2 rounded-[4px] border px-3 py-2 text-xs tracking-wider uppercase transition ${
              clapActive
                ? 'border-[#FFB020] bg-[#FFB020]/20 text-[#FFB020]'
                : 'border-[var(--color-border-strong)] bg-transparent text-[#E6F7FF] hover:bg-[var(--color-accent-muted)]'
            }`}
          >
            <Hand size={15} aria-hidden="true" />
            {clapActive ? `Clap On (${clapPulse}/2)` : 'Clap Wake'}
          </button>

          <button
            type="button"
            onClick={onWakeSimulate}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-[4px] border border-[var(--color-border-strong)] bg-transparent px-3 py-2 text-xs tracking-wider text-[#E6F7FF] uppercase transition hover:bg-[var(--color-accent-muted)]"
          >
            <Sparkles size={15} aria-hidden="true" className="text-[#FFB020]" />
            Say &ldquo;Hi J.A.R.V.I.S.&rdquo;
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[4px] border border-[var(--color-border)] bg-transparent text-[#94C5DB] transition hover:border-[var(--color-border-strong)] hover:text-[#E6F7FF]"
            aria-label={
              muted ? 'Unmute J.A.R.V.I.S. voice output' : 'Mute J.A.R.V.I.S. voice output'
            }
            aria-pressed={muted}
          >
            {muted ? (
              <VolumeX size={16} aria-hidden="true" />
            ) : (
              <Volume2 size={16} aria-hidden="true" />
            )}
          </button>
        </div>

        <WaveformVisualizer
          active={listening || clapActive || assistantState === 'thinking'}
          calmMode={calmMode}
        />
      </div>

      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Quick commands">
        {QUICK_COMMANDS.map(item => (
          <button
            key={item.label}
            type="button"
            onClick={() => onSubmitCommand(item.cmd)}
            className="min-h-[36px] rounded-[4px] border border-[var(--color-border)] bg-[#030711]/70 px-2.5 py-1 text-[11px] text-[#94C5DB] transition hover:border-[#00E5FF]/60 hover:text-[#E6F7FF]"
          >
            {item.label}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <div className="flex-1">
          <label
            htmlFor="jarvis-command-input"
            className="mb-1 block text-[11px] tracking-[0.12em] text-[#94C5DB] uppercase"
          >
            Command Input{' '}
            <span className="text-[#6EA2BC]">(Ctrl+K · Double-Clap Wake Supported)</span>
          </label>
          <input
            ref={inputRef}
            id="jarvis-command-input"
            type="text"
            value={input}
            onChange={e => setInput(e.target.value)}
            placeholder='Try "diagnostics", "remember buy coffee", "search data PRD", or "scan ./samples/demo-app"'
            className="min-h-[44px] w-full rounded-[4px] border border-[var(--color-border)] bg-[#030711]/90 px-3 py-2 text-xs text-[#E6F7FF] placeholder:text-[#6EA2BC]"
          />
        </div>
        <button
          type="submit"
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[4px] border border-[var(--color-border-strong)] bg-[#0C1F35] px-4 py-2 text-xs font-medium tracking-wider text-[#00E5FF] uppercase transition hover:bg-[var(--color-accent-muted)]"
        >
          <Send size={14} aria-hidden="true" />
          Send
        </button>
      </form>

      <div
        className="flex flex-col gap-1 border-t border-[var(--color-border)] pt-2 text-[11px]"
        aria-live="polite"
      >
        <p className="text-[#94C5DB]">
          <span className="font-semibold text-[#00E5FF] uppercase">[{assistantState}]</span>{' '}
          {clapActive
            ? 'Double-clap twice sharply to wake J.A.R.V.I.S.'
            : transcript
              ? `Heard: "${transcript}"`
              : 'Ready for voice, clap wake, or text command.'}
        </p>
        {latestReply && (
          <p className="text-[#E6F7FF]">
            <span className="text-[#FFB020] uppercase">J.A.R.V.I.S.:</span> {latestReply}
          </p>
        )}
      </div>
    </section>
  );
}
