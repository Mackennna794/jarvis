import { Cpu, KeyRound, ShieldCheck, Users } from 'lucide-react';
import type { AgentRoleId, BrainHealth } from '@jarvis/shared';

interface SystemDrawerPanelProps {
  health: BrainHealth | null;
  agentRoles: Record<AgentRoleId, { label: string; enabled: boolean }>;
  onToggleRole: (role: AgentRoleId) => void;
  onRefreshHealth: () => void;
}

function BoolPill({ label, value }: { label: string; value: boolean }) {
  return (
    <div className="flex items-center justify-between rounded-[4px] border border-[var(--color-border)] bg-[#030711]/75 px-2.5 py-1.5">
      <span className="text-[#94C5DB]">{label}</span>
      <span className={value ? 'font-semibold text-[#2DE39E]' : 'font-semibold text-[#FFB020]'}>
        {value ? 'TRUE' : 'FALSE'}
      </span>
    </div>
  );
}

export function SystemDrawerPanel({
  health,
  agentRoles,
  onToggleRole,
  onRefreshHealth
}: SystemDrawerPanelProps) {
  return (
    <section
      aria-label="Level 2 deep system drawer"
      className="holo-panel flex max-h-[440px] w-full flex-col gap-3 overflow-y-auto p-4 text-xs"
    >
      <div className="flex items-center justify-between border-b border-[var(--color-border)] pb-2">
        <h2 className="font-display flex items-center gap-2 text-sm font-semibold tracking-[0.12em] text-[#FFB020] uppercase">
          <Cpu size={15} aria-hidden="true" />
          Deep System (Level 2)
        </h2>
        <button
          type="button"
          onClick={onRefreshHealth}
          className="rounded-[4px] border border-[var(--color-border)] px-2 py-1 text-[11px] text-[#00E5FF] hover:bg-[var(--color-accent-muted)]"
        >
          Refresh
        </button>
      </div>

      <div className="space-y-1.5">
        <h3 className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-[#00E5FF] uppercase">
          <KeyRound size={12} aria-hidden="true" />
          Masked Env Readiness (Booleans Only)
        </h3>
        <div className="grid grid-cols-1 gap-1.5">
          <BoolPill label="hasGeminiKey" value={Boolean(health?.hasGeminiKey)} />
          <BoolPill label="hasOpenAiKey" value={Boolean(health?.hasOpenAiKey)} />
          <BoolPill label="hasAuthSecret" value={Boolean(health?.hasAuthSecret)} />
          <BoolPill label="hasSandboxPath" value={Boolean(health?.hasSandboxPath)} />
        </div>
        <p className="text-[11px] text-[#6EA2BC]">
          Active mode:{' '}
          <strong className="text-[#E6F7FF] uppercase">{health?.activeMode ?? 'loading'}</strong>
        </p>
      </div>

      <div className="space-y-1.5 border-t border-[var(--color-border)] pt-2">
        <h3 className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-[#00E5FF] uppercase">
          <ShieldCheck size={12} aria-hidden="true" />
          MCP Servers &amp; Skills
        </h3>
        <div className="grid grid-cols-3 gap-1.5 text-[11px]">
          <BoolPill label="rea" value={Boolean(health?.mcpServers.rea)} />
          <BoolPill label="ponytail" value={Boolean(health?.mcpServers.ponytail)} />
          <BoolPill label="rtk" value={Boolean(health?.mcpServers.rtk)} />
        </div>
      </div>

      <div className="space-y-1.5 border-t border-[var(--color-border)] pt-2">
        <h3 className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-[#00E5FF] uppercase">
          <Users size={12} aria-hidden="true" />
          5-Role Sub-Agent Routing
        </h3>
        <ul className="space-y-1.5">
          {(Object.keys(agentRoles) as AgentRoleId[]).map(roleId => {
            const role = agentRoles[roleId];
            return (
              <li key={roleId}>
                <button
                  type="button"
                  onClick={() => onToggleRole(roleId)}
                  aria-pressed={role.enabled}
                  className="flex min-h-[36px] w-full items-center justify-between rounded-[4px] border border-[var(--color-border)] bg-[#030711]/75 px-2.5 py-1.5 text-left transition hover:border-[#00E5FF]/60"
                >
                  <span className="truncate text-[#E6F7FF]">{role.label}</span>
                  <span
                    className={`ml-2 shrink-0 text-[10px] font-semibold uppercase ${
                      role.enabled ? 'text-[#2DE39E]' : 'text-[#6EA2BC]'
                    }`}
                  >
                    {role.enabled ? 'ON' : 'OFF'}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
