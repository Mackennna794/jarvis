import type {
  AssistantCommandResponse,
  AssistantState,
  BrainId,
  ChatGptToolRequest,
  ChatGptToolResponse,
  GeminiTokenResponse
} from '@jarvis/shared';
import { apiClient } from '../services/api-client.js';
import { ChatGptToolAdapter } from './chatgpt-tool-adapter.js';
import { GeminiLiveAdapter } from './gemini-live-adapter.js';

export interface ToolTelemetryEvent {
  id: string;
  tool: string;
  status: 'ok' | 'mock' | 'error';
  latencyMs: number;
  summary: string;
  timestamp: string;
}

export class BrainRouter {
  readonly gemini = new GeminiLiveAdapter();
  readonly chatgpt = new ChatGptToolAdapter();

  constructor(
    private readonly onStateChange: (state: AssistantState) => void,
    private readonly onTelemetry: (event: ToolTelemetryEvent) => void
  ) {}

  async send(
    brain: BrainId,
    text: string,
    activePanel?: AssistantCommandResponse['action']['panelId']
  ): Promise<{ reply: string; speak: boolean; command?: AssistantCommandResponse }> {
    const start = performance.now();

    if (brain === 'openai-tool') {
      const toolRes = await this.invokeChatGptTool({ prompt: text, purpose: 'second-opinion' });
      return { reply: toolRes.reply, speak: true };
    }

    this.onStateChange('thinking');
    try {
      const command = await apiClient.sendCommand({ text, activePanel });
      this.onTelemetry({
        id: `tel-${Date.now()}`,
        tool: brain === 'gemini-live' ? 'gemini-live/command' : 'local-core/command',
        status: 'ok',
        latencyMs: Math.round(performance.now() - start),
        summary: `intent=${command.intent}`,
        timestamp: new Date().toISOString()
      });
      return { reply: command.reply, speak: command.speak, command };
    } catch (err) {
      this.onTelemetry({
        id: `tel-${Date.now()}`,
        tool: 'brain-router/command',
        status: 'error',
        latencyMs: Math.round(performance.now() - start),
        summary: err instanceof Error ? err.message : 'request failed',
        timestamp: new Date().toISOString()
      });
      throw err;
    }
  }

  async mintGeminiSession(): Promise<GeminiTokenResponse> {
    const start = performance.now();
    const res = await this.gemini.requestEphemeralSession(this.onStateChange);
    this.onTelemetry({
      id: `tel-${Date.now()}`,
      tool: 'live/gemini-token',
      status: res.mode === 'live' ? 'ok' : 'mock',
      latencyMs: Math.round(performance.now() - start),
      summary: `model=${res.model} (${res.mode})`,
      timestamp: new Date().toISOString()
    });
    return res;
  }

  async invokeChatGptTool(req: ChatGptToolRequest): Promise<ChatGptToolResponse> {
    const start = performance.now();
    const res = await this.chatgpt.runTool(req, this.onStateChange);
    this.onTelemetry({
      id: `tel-${Date.now()}`,
      tool: `brain/chatgpt:${req.purpose}`,
      status: res.mode === 'live' ? 'ok' : 'mock',
      latencyMs: Math.round(performance.now() - start),
      summary: `${res.model} (${res.mode})`,
      timestamp: res.timestamp
    });
    return res;
  }

  interrupt(): void {
    this.gemini.interrupt(this.onStateChange);
    this.onTelemetry({
      id: `tel-${Date.now()}`,
      tool: 'voice/interrupt',
      status: 'ok',
      latencyMs: 1,
      summary: 'Active speech interrupted by user',
      timestamp: new Date().toISOString()
    });
  }
}
