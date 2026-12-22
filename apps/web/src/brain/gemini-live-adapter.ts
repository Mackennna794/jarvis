import type { AssistantState, GeminiTokenResponse } from '@jarvis/shared';
import { apiClient } from '../services/api-client.js';

/**
 * Primary Live Brain adapter (Gemini Live).
 * Never touches GEMINI_API_KEY in client code — requests short-lived ephemeral
 * tokens from the authenticated backend broker POST /api/live/gemini-token.
 */
export class GeminiLiveAdapter {
  private activeSession: GeminiTokenResponse | null = null;

  async requestEphemeralSession(
    onStateChange?: (state: AssistantState) => void
  ): Promise<GeminiTokenResponse> {
    onStateChange?.('thinking');
    const session = await apiClient.mintGeminiToken();
    this.activeSession = session;
    onStateChange?.('listening');
    return session;
  }

  getActiveSession(): GeminiTokenResponse | null {
    return this.activeSession;
  }

  interrupt(onStateChange?: (state: AssistantState) => void): void {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    onStateChange?.('interrupted');
  }
}
