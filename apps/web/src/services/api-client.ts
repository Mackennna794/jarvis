import type {
  AssistantCommandRequest,
  AssistantCommandResponse,
  AuthSession,
  BrainHealth,
  ChatGptToolRequest,
  ChatGptToolResponse,
  GeminiTokenResponse,
  HealthResponse,
  ReaAnalysisResult,
  ReaAnalyzeRequest,
  ReaCapabilities,
  SystemMemoryResponse
} from '@jarvis/shared';
import { webEnv } from '../config/env.js';

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${webEnv.VITE_API_BASE_URL}${path}`, {
    ...init,
    credentials: 'include', // httpOnly session cookie — NEVER localStorage tokens
    headers: {
      'Content-Type': 'application/json',
      ...init?.headers
    }
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const data = (await res.json()) as { error?: { message?: string } };
      if (data.error?.message) message = data.error.message;
    } catch {
      // ignore non-JSON body
    }
    throw new Error(message);
  }

  return (await res.json()) as T;
}

export interface KnowledgeListResponse {
  entries: Array<{
    id: string;
    title: string;
    source: 'project-doc' | 'custom';
    updatedAt: string;
    chars: number;
    preview: string;
  }>;
  notes: string[];
}

export const apiClient = {
  health: () => requestJson<HealthResponse>('/health'),
  getSession: () => requestJson<AuthSession>('/auth/session'),
  login: (passkey: string) =>
    requestJson<AuthSession>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ passkey })
    }),
  logout: () => requestJson<{ ok: boolean }>('/auth/logout', { method: 'POST' }),
  sendCommand: (payload: AssistantCommandRequest) =>
    requestJson<AssistantCommandResponse>('/assistant/command', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),
  getKnowledge: () => requestJson<KnowledgeListResponse>('/assistant/knowledge'),
  feedKnowledge: (title: string, content: string) =>
    requestJson<{ entry: { id: string; title: string } }>('/assistant/knowledge', {
      method: 'POST',
      body: JSON.stringify({ title, content })
    }),
  deleteKnowledge: (id: string) =>
    requestJson<{ ok: boolean }>(`/assistant/knowledge/${encodeURIComponent(id)}`, {
      method: 'DELETE'
    }),
  getReaCapabilities: () => requestJson<ReaCapabilities>('/rea/capabilities'),
  analyzeWithRea: (payload: ReaAnalyzeRequest) =>
    requestJson<ReaAnalysisResult>('/rea/analyze', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),
  getBrainHealth: () => requestJson<BrainHealth>('/brain/health'),
  mintGeminiToken: () =>
    requestJson<GeminiTokenResponse>('/live/gemini-token', { method: 'POST' }),
  runChatGptTool: (payload: ChatGptToolRequest) =>
    requestJson<ChatGptToolResponse>('/brain/chatgpt', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),
  getSystemMemory: () => requestJson<SystemMemoryResponse>('/system/memory')
};
