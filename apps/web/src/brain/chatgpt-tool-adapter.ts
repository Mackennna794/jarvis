import type {
  AssistantState,
  ChatGptToolRequest,
  ChatGptToolResponse
} from '@jarvis/shared';
import { apiClient } from '../services/api-client.js';

/**
 * Secondary Tool Brain adapter (OpenAI / ChatGPT).
 * Runs strictly server-side via POST /api/brain/chatgpt so two competing
 * voice personas never speak over each other.
 */
export class ChatGptToolAdapter {
  async runTool(
    request: ChatGptToolRequest,
    onStateChange?: (state: AssistantState) => void
  ): Promise<ChatGptToolResponse> {
    onStateChange?.('tool_running');
    try {
      return await apiClient.runChatGptTool(request);
    } finally {
      onStateChange?.('thinking');
    }
  }
}
