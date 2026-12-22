import { create } from 'zustand';
import type {
  AgentRoleId,
  AssistantState,
  AuthSession,
  BrainHealth,
  BrainId,
  PanelId,
  ReaAnalysisResult,
  ReaCapabilities
} from '@jarvis/shared';
import type { ToolTelemetryEvent } from '../brain/brain-router.js';

export interface ChatMessage {
  id: string;
  role: 'user' | 'jarvis';
  text: string;
  timestamp: string;
}

export const DEFAULT_AGENT_ROLES: Record<AgentRoleId, { label: string; enabled: boolean }> = {
  'ui-architect': { label: '3D & Holographic UI/UX Architect', enabled: true },
  'frontend-systems': { label: 'Frontend Systems Engineer', enabled: true },
  'ai-voice': { label: 'AI & Voice Agent Engineer', enabled: true },
  'backend-rea': { label: 'Backend & Reverse-Engineering Engineer', enabled: true },
  'qa-security': { label: 'QA, Security & DevOps Engineer', enabled: true }
};

interface JarvisStoreState {
  assistantState: AssistantState;
  activePanel: PanelId;
  activeBrain: BrainId;
  brainHealth: BrainHealth | null;
  toolStream: ToolTelemetryEvent[];
  agentRoles: Record<AgentRoleId, { label: string; enabled: boolean }>;
  transcript: string;
  lastError: string | null;
  muted: boolean;
  calmMode: boolean;
  listening: boolean;
  messages: ChatMessage[];
  authSession: AuthSession;
  authModalOpen: boolean;
  reaCapabilities: ReaCapabilities | null;
  reaResult: ReaAnalysisResult | null;
  reaLoading: boolean;
  setAssistantState: (state: AssistantState) => void;
  setActivePanel: (panel: PanelId) => void;
  setActiveBrain: (brain: BrainId) => void;
  setBrainHealth: (health: BrainHealth) => void;
  addToolEvent: (event: ToolTelemetryEvent) => void;
  toggleAgentRole: (role: AgentRoleId) => void;
  setTranscript: (text: string) => void;
  setLastError: (message: string | null) => void;
  toggleMuted: () => void;
  setCalmMode: (calm: boolean) => void;
  setListening: (listening: boolean) => void;
  addMessage: (message: ChatMessage) => void;
  clearMessages: () => void;
  setAuthSession: (session: AuthSession) => void;
  setAuthModalOpen: (open: boolean) => void;
  setReaCapabilities: (capabilities: ReaCapabilities) => void;
  setReaResult: (result: ReaAnalysisResult | null) => void;
  setReaLoading: (loading: boolean) => void;
}

function getSystemReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export const useJarvisStore = create<JarvisStoreState>(set => ({
  assistantState: 'idle',
  activePanel: 'core-telemetry',
  activeBrain: 'gemini-live',
  brainHealth: null,
  toolStream: [],
  agentRoles: DEFAULT_AGENT_ROLES,
  transcript: '',
  lastError: null,
  muted: false,
  calmMode: getSystemReducedMotion(),
  listening: false,
  messages: [
    {
      id: 'boot-1',
      role: 'jarvis',
      text: 'Online and standing by, sir. Say "Hi J.A.R.V.I.S.", double-clap, or use the Sub-Level dock.',
      timestamp: new Date().toISOString()
    }
  ],
  authSession: {
    authenticated: true,
    authRequired: false,
    user: { id: 'local-guest', callsign: 'Sir (Demo)', role: 'guest' }
  },
  authModalOpen: false,
  reaCapabilities: null,
  reaResult: null,
  reaLoading: false,
  setAssistantState: assistantState => set({ assistantState }),
  setActivePanel: activePanel => set({ activePanel }),
  setActiveBrain: activeBrain => set({ activeBrain }),
  setBrainHealth: brainHealth => set({ brainHealth }),
  addToolEvent: event => set(s => ({ toolStream: [event, ...s.toolStream].slice(0, 30) })),
  toggleAgentRole: role =>
    set(s => ({
      agentRoles: {
        ...s.agentRoles,
        [role]: { ...s.agentRoles[role], enabled: !s.agentRoles[role].enabled }
      }
    })),
  setTranscript: transcript => set({ transcript }),
  setLastError: lastError => set({ lastError }),
  toggleMuted: () => set(s => ({ muted: !s.muted })),
  setCalmMode: calmMode => set({ calmMode }),
  setListening: listening => set({ listening }),
  addMessage: message => set(s => ({ messages: [...s.messages.slice(-24), message] })),
  clearMessages: () =>
    set({
      messages: [
        {
          id: `boot-${Date.now()}`,
          role: 'jarvis',
          text: 'Comms cleared and standing by, sir. Say "Hi J.A.R.V.I.S." or pick a quick command.',
          timestamp: new Date().toISOString()
        }
      ]
    }),
  setAuthSession: authSession => set({ authSession }),
  setAuthModalOpen: authModalOpen => set({ authModalOpen }),
  setReaCapabilities: reaCapabilities => set({ reaCapabilities }),
  setReaResult: reaResult => set({ reaResult }),
  setReaLoading: reaLoading => set({ reaLoading })
}));
