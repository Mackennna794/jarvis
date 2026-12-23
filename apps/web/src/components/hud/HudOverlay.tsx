import { type RefObject, useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import {
  Activity,
  AlertCircle,
  Binary,
  BookOpen,
  Cpu,
  Eye,
  LayoutGrid,
  Lock,
  MessageSquareText,
  Sparkles,
  Square,
  Trash2
} from 'lucide-react';
import type { BrainId, PanelId, ReaTargetKind } from '@jarvis/shared';
import { useJarvisStore } from '../../stores/jarvis-store.js';
import { TemplateSlot } from '../templates/TemplateSlot.js';
import { KnowledgePanel } from './KnowledgePanel.js';
import { ReaWorkbenchPanel } from './ReaWorkbenchPanel.js';
import { SystemDrawerPanel } from './SystemDrawerPanel.js';
import { TelemetryRail } from './TelemetryRail.js';
import { TelemetryStreamPanel } from './TelemetryStreamPanel.js';
import { VoiceControlBar } from './VoiceControlBar.js';

interface HudOverlayProps {
  inputRef?: RefObject<HTMLInputElement | null>;
  clapActive: boolean;
  clapPulse: number;
  onToggleListening: () => void;
  onToggleClap: () => void;
  onWakeSimulate: () => void;
  onInterrupt: () => void;
  onMintGeminiToken: () => void;
  onAskChatGptTool: () => void;
  onRefreshBrainHealth: () => void;
  onSubmitCommand: (text: string) => void;
  onAnalyzeRea: (targetPath: string, kind: ReaTargetKind) => void;
}

const NAV_TABS: Array<{ id: PanelId; label: string; icon: typeof Binary }> = [
  { id: 'core-telemetry', label: 'Brain', icon: MessageSquareText },
  { id: 'rea-workbench', label: 'REA', icon: Binary },
  { id: 'knowledge-base', label: 'Memory', icon: BookOpen },
  { id: 'telemetry-stream', label: 'Stream', icon: Activity },
  { id: 'system-drawer', label: 'System', icon: Cpu },
  { id: 'template-slot', label: 'Sublevel', icon: LayoutGrid }
];

const BRAIN_OPTIONS: Array<{ id: BrainId; label: string }> = [
  { id: 'gemini-live', label: 'Gemini Live' },
  { id: 'local-core', label: 'Local Core' },
  { id: 'openai-tool', label: 'ChatGPT Tool' }
];

export function HudOverlay({
  inputRef,
  clapActive,
  clapPulse,
  onToggleListening,
  onToggleClap,
  onWakeSimulate,
  onInterrupt,
  onMintGeminiToken,
  onAskChatGptTool,
  onRefreshBrainHealth,
  onSubmitCommand,
  onAnalyzeRea
}: HudOverlayProps) {
  const listEndRef = useRef<HTMLDivElement>(null);

  const assistantState = useJarvisStore(s => s.assistantState);
  const activePanel = useJarvisStore(s => s.activePanel);
  const activeBrain = useJarvisStore(s => s.activeBrain);
  const brainHealth = useJarvisStore(s => s.brainHealth);
  const toolStream = useJarvisStore(s => s.toolStream);
  const agentRoles = useJarvisStore(s => s.agentRoles);
  const transcript = useJarvisStore(s => s.transcript);
  const lastError = useJarvisStore(s => s.lastError);
  const muted = useJarvisStore(s => s.muted);
  const calmMode = useJarvisStore(s => s.calmMode);
  const listening = useJarvisStore(s => s.listening);
  const messages = useJarvisStore(s => s.messages);
  const authSession = useJarvisStore(s => s.authSession);
  const reaCapabilities = useJarvisStore(s => s.reaCapabilities);
  const reaResult = useJarvisStore(s => s.reaResult);
  const reaLoading = useJarvisStore(s => s.reaLoading);

  const setActivePanel = useJarvisStore(s => s.setActivePanel);
  const setActiveBrain = useJarvisStore(s => s.setActiveBrain);
  const toggleAgentRole = useJarvisStore(s => s.toggleAgentRole);
  const toggleMuted = useJarvisStore(s => s.toggleMuted);
  const setCalmMode = useJarvisStore(s => s.setCalmMode);
  const setAuthModalOpen = useJarvisStore(s => s.setAuthModalOpen);
  const clearMessages = useJarvisStore(s => s.clearMessages);

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: calmMode ? 'auto' : 'smooth', block: 'end' });
  }, [messages.length, calmMode]);

  const latestJarvisReply = [...messages].reverse().find(m => m.role === 'jarvis')?.text ?? null;

  const isFullTemplate = activePanel === 'template-slot';

  return (
    <div className="pointer-events-none relative z-20 flex min-h-screen w-full flex-col justify-between p-3 sm:p-5">
      {/* Level 0 Surface Header + Level 1/2 Drawer Navigation */}
      <motion.header
        role="banner"
        initial={calmMode ? false : { opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        className="pointer-events-auto flex flex-wrap items-center justify-between gap-3"
      >
        <div className="holo-panel flex items-center gap-3 px-4 py-2">
          <span
            className="h-2.5 w-2.5 rounded-full bg-[#00E5FF] shadow-[0_0_12px_#00E5FF]"
            aria-hidden="true"
          />
          <div>
            <h1 className="font-display text-lg font-bold tracking-[0.18em] text-[#E6F7FF] sm:text-xl">
              J.A.R.V.I.S.
            </h1>
            <p className="text-[11px] tracking-[0.08em] text-[#94C5DB] uppercase">
              Sub-Level Core · [{assistantState}] · {brainHealth?.activeMode ?? 'mock-replay'}
            </p>
          </div>
        </div>

        <nav
          aria-label="Sub-Level workspace drawers"
          className="holo-panel flex flex-wrap items-center gap-1 p-1"
        >
          {NAV_TABS.map(tab => {
            const Icon = tab.icon;
            const selected = activePanel === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActivePanel(tab.id)}
                aria-pressed={selected}
                className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-[4px] px-2.5 text-xs uppercase transition ${
                  selected
                    ? 'bg-[var(--color-accent-muted)] text-[#00E5FF] ring-1 ring-[#00E5FF]/60'
                    : 'text-[#94C5DB] hover:text-[#E6F7FF]'
                }`}
              >
                <Icon size={14} aria-hidden="true" />
                {tab.label}
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setCalmMode(!calmMode)}
            aria-pressed={calmMode}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[4px] px-2.5 text-xs text-[#94C5DB] uppercase transition hover:text-[#FFB020]"
          >
            <Eye size={14} aria-hidden="true" />
            {calmMode ? 'Calm On' : 'Calm'}
          </button>

          <button
            type="button"
            onClick={() => setAuthModalOpen(true)}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[4px] px-2.5 text-xs text-[#94C5DB] uppercase transition hover:text-[#00E5FF]"
          >
            <Lock size={14} aria-hidden="true" />
            {authSession.user?.callsign ?? 'Unlock'}
          </button>
        </nav>
      </motion.header>

      {isFullTemplate ? (
        <main id="main-hud" role="main" className="pointer-events-auto my-4 flex-1">
          <TemplateSlot slotId="hud.right-inspector" />
        </main>
      ) : (
        <main
          id="main-hud"
          role="main"
          className="pointer-events-none my-4 grid flex-1 grid-cols-1 items-center gap-4 lg:grid-cols-[270px_1fr_minmax(320px,430px)]"
        >
          <div className="pointer-events-auto order-2 flex flex-col gap-3 lg:order-1">
            <TelemetryRail
              calmMode={calmMode}
              listening={listening || clapActive}
              reaCapabilities={reaCapabilities}
            />
            <TemplateSlot slotId="hud.left-rail" />
          </div>

          <div className="order-1 min-h-[180px] lg:order-2 lg:min-h-[340px]" aria-hidden="true" />

          <div className="pointer-events-auto order-3 flex flex-col gap-3">
            {lastError && (
              <div
                role="alert"
                className="holo-panel flex items-start gap-2 border-[#FF5C77]/50 p-3 text-xs text-[#FF5C77]"
              >
                <AlertCircle size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
                <span>{lastError}</span>
              </div>
            )}

            {activePanel === 'rea-workbench' && (
              <ReaWorkbenchPanel
                capabilities={reaCapabilities}
                result={reaResult}
                loading={reaLoading}
                onAnalyze={onAnalyzeRea}
              />
            )}

            {activePanel === 'knowledge-base' && <KnowledgePanel />}

            {activePanel === 'telemetry-stream' && <TelemetryStreamPanel events={toolStream} />}

            {activePanel === 'system-drawer' && (
              <SystemDrawerPanel
                health={brainHealth}
                agentRoles={agentRoles}
                onToggleRole={toggleAgentRole}
                onRefreshHealth={onRefreshBrainHealth}
              />
            )}

            {activePanel === 'core-telemetry' && (
              <section
                aria-label="Live Brain and transcript"
                className="holo-panel flex max-h-[390px] flex-col gap-2.5 overflow-y-auto p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border)] pb-2">
                  <h2 className="font-display text-xs font-semibold tracking-[0.14em] text-[#00E5FF] uppercase">
                    Live Brain (Level 1)
                  </h2>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={onInterrupt}
                      className="inline-flex min-h-[30px] items-center gap-1 rounded-[4px] border border-[var(--color-border)] px-2 text-[10px] text-[#FFB020] uppercase hover:bg-[var(--color-accent-muted)]"
                    >
                      <Square size={10} aria-hidden="true" />
                      Interrupt
                    </button>
                    <button
                      type="button"
                      onClick={clearMessages}
                      aria-label="Clear conversation log"
                      className="inline-flex min-h-[30px] items-center gap-1 rounded-[4px] px-2 text-[10px] text-[#94C5DB] hover:bg-[var(--color-accent-muted)] hover:text-[#E6F7FF]"
                    >
                      <Trash2 size={11} aria-hidden="true" />
                      Clear
                    </button>
                  </div>
                </div>

                {/* Active brain selector + Dual-Brain controls */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {BRAIN_OPTIONS.map(opt => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setActiveBrain(opt.id)}
                      aria-pressed={activeBrain === opt.id}
                      className={`min-h-[30px] rounded-[4px] border px-2 text-[10px] uppercase transition ${
                        activeBrain === opt.id
                          ? 'border-[#00E5FF] bg-[var(--color-accent-muted)] text-[#00E5FF]'
                          : 'border-[var(--color-border)] text-[#94C5DB] hover:text-[#E6F7FF]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={onMintGeminiToken}
                    className="min-h-[30px] rounded-[4px] border border-[#2DE39E]/50 px-2 text-[10px] text-[#2DE39E] uppercase hover:bg-[#2DE39E]/10"
                  >
                    Mint Token
                  </button>
                  <button
                    type="button"
                    onClick={onAskChatGptTool}
                    className="inline-flex min-h-[30px] items-center gap-1 rounded-[4px] border border-[#FFB020]/50 px-2 text-[10px] text-[#FFB020] uppercase hover:bg-[#FFB020]/10"
                  >
                    <Sparkles size={10} aria-hidden="true" />
                    2nd Opinion
                  </button>
                </div>

                <ul className="space-y-2 text-xs" aria-live="polite">
                  {messages.slice(-12).map(msg => (
                    <li
                      key={msg.id}
                      className={`rounded-[4px] border p-2.5 leading-relaxed ${
                        msg.role === 'jarvis'
                          ? 'border-[#00E5FF]/30 bg-[#00E5FF]/8 text-[#E6F7FF]'
                          : 'border-[#FFB020]/30 bg-[#FFB020]/8 text-[#E6F7FF]'
                      }`}
                    >
                      <span className="mb-0.5 block text-[10px] tracking-[0.12em] text-[#94C5DB] uppercase">
                        {msg.role === 'jarvis' ? 'J.A.R.V.I.S.' : 'You'}
                      </span>
                      {msg.text}
                    </li>
                  ))}
                </ul>
                <div ref={listEndRef} />
              </section>
            )}
          </div>
        </main>
      )}

      <footer role="contentinfo" className="pointer-events-auto flex flex-col gap-3">
        <TemplateSlot slotId="hud.bottom-dock" />
        <VoiceControlBar
          inputRef={inputRef}
          assistantState={assistantState}
          listening={listening}
          clapActive={clapActive}
          clapPulse={clapPulse}
          muted={muted}
          calmMode={calmMode}
          transcript={transcript}
          latestReply={latestJarvisReply}
          onToggleListening={onToggleListening}
          onToggleClap={onToggleClap}
          onToggleMute={toggleMuted}
          onWakeSimulate={onWakeSimulate}
          onSubmitCommand={onSubmitCommand}
        />
      </footer>
    </div>
  );
}
