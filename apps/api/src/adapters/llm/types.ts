import type { AssistantCommandRequest, AssistantCommandResponse } from '@jarvis/shared';

export interface JarvisLlmAdapter {
  respond(request: AssistantCommandRequest): Promise<AssistantCommandResponse>;
}
