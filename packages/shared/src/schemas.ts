import { z } from 'zod';

export const AssistantStateSchema = z.enum([
  'idle',
  'listening',
  'greeting',
  'thinking',
  'speaking',
  'interrupted',
  'tool_running',
  'error'
]);
export type AssistantState = z.infer<typeof AssistantStateSchema>;

export const BrainIdSchema = z.enum(['gemini-live', 'openai-tool', 'local-core']);
export type BrainId = z.infer<typeof BrainIdSchema>;

export const AgentRoleIdSchema = z.enum([
  'ui-architect',
  'frontend-systems',
  'ai-voice',
  'backend-rea',
  'qa-security'
]);
export type AgentRoleId = z.infer<typeof AgentRoleIdSchema>;

export const PanelIdSchema = z.enum([
  'core-telemetry',
  'rea-workbench',
  'knowledge-base',
  'telemetry-stream',
  'system-drawer',
  'template-slot'
]);
export type PanelId = z.infer<typeof PanelIdSchema>;

export const BrainHealthSchema = z.object({
  hasGeminiKey: z.boolean(),
  hasOpenAiKey: z.boolean(),
  hasAuthSecret: z.boolean(),
  hasSandboxPath: z.boolean(),
  activeMode: z.enum(['live', 'hybrid', 'mock-replay']),
  primaryBrain: BrainIdSchema,
  secondaryTool: BrainIdSchema,
  reaMode: z.enum(['mock', 'cli']),
  mcpServers: z.object({
    rea: z.boolean(),
    ponytail: z.boolean(),
    rtk: z.boolean()
  }),
  timestamp: z.string()
});
export type BrainHealth = z.infer<typeof BrainHealthSchema>;

export const GeminiTokenResponseSchema = z.object({
  mode: z.enum(['live', 'mock']),
  token: z.string(),
  expiresAt: z.string(),
  model: z.string(),
  note: z.string()
});
export type GeminiTokenResponse = z.infer<typeof GeminiTokenResponseSchema>;

export const ChatGptToolRequestSchema = z.object({
  prompt: z.string().trim().min(1).max(4000),
  purpose: z
    .enum(['reasoning', 'code-review', 'second-opinion', 'rea-summary'])
    .default('second-opinion')
});
export type ChatGptToolRequest = z.infer<typeof ChatGptToolRequestSchema>;

export const ChatGptToolResponseSchema = z.object({
  id: z.string(),
  mode: z.enum(['live', 'mock']),
  model: z.string(),
  purpose: ChatGptToolRequestSchema.shape.purpose,
  reply: z.string(),
  durationMs: z.number().nonnegative(),
  timestamp: z.string()
});
export type ChatGptToolResponse = z.infer<typeof ChatGptToolResponseSchema>;

export const SystemMemoryResponseSchema = z.object({
  path: z.string(),
  content: z.string(),
  updatedAt: z.string()
});
export type SystemMemoryResponse = z.infer<typeof SystemMemoryResponseSchema>;

export const TemplateSlotIdSchema = z.enum([
  'hud.top-telemetry',
  'hud.left-rail',
  'hud.right-inspector',
  'hud.bottom-dock'
]);
export type TemplateSlotId = z.infer<typeof TemplateSlotIdSchema>;

export const AssistantCommandRequestSchema = z.object({
  text: z.string().trim().min(1).max(2000),
  isWakePhrase: z.boolean().optional(),
  activePanel: PanelIdSchema.optional()
});
export type AssistantCommandRequest = z.infer<typeof AssistantCommandRequestSchema>;

export const AssistantActionSchema = z.object({
  type: z.enum([
    'open_panel',
    'set_calm_mode',
    'set_muted',
    'trigger_rea_help',
    'run_rea_scan',
    'clear_chat',
    'none'
  ]),
  panelId: PanelIdSchema.optional(),
  targetPath: z.string().optional(),
  value: z.boolean().optional()
});
export type AssistantAction = z.infer<typeof AssistantActionSchema>;

export const AssistantCommandResponseSchema = z.object({
  id: z.string(),
  reply: z.string(),
  intent: z.enum([
    'greeting',
    'telemetry',
    'rea',
    'accessibility',
    'audio',
    'panel',
    'time',
    'math',
    'notes',
    'help',
    'general'
  ]),
  speak: z.boolean(),
  action: AssistantActionSchema,
  timestamp: z.string()
});
export type AssistantCommandResponse = z.infer<typeof AssistantCommandResponseSchema>;

export const ReaTargetKindSchema = z.enum(['javascript-app', 'electron-asar', 'binary-metadata']);
export type ReaTargetKind = z.infer<typeof ReaTargetKindSchema>;

export const ReaAnalyzeRequestSchema = z.object({
  targetPath: z
    .string()
    .trim()
    .min(1)
    .max(512)
    .refine(val => !val.includes('\0'), 'Null bytes are not allowed'),
  kind: ReaTargetKindSchema.default('javascript-app')
});
export type ReaAnalyzeRequest = z.infer<typeof ReaAnalyzeRequestSchema>;

export const ReaEvidenceItemSchema = z.object({
  id: z.string(),
  category: z.enum(['module', 'route', 'ipc', 'native-addon', 'entrypoint', 'warning']),
  label: z.string(),
  source: z.string(),
  confidence: z.enum(['high', 'medium', 'low'])
});
export type ReaEvidenceItem = z.infer<typeof ReaEvidenceItemSchema>;

export const ReaAnalysisResultSchema = z.object({
  jobId: z.string(),
  mode: z.enum(['mock', 'cli']),
  targetLabel: z.string(),
  kind: ReaTargetKindSchema,
  summary: z.string(),
  evidence: z.array(ReaEvidenceItemSchema),
  limitations: z.array(z.string()),
  unknowns: z.array(z.string()),
  analyzedAt: z.string(),
  durationMs: z.number().nonnegative()
});
export type ReaAnalysisResult = z.infer<typeof ReaAnalysisResultSchema>;

export const ReaCapabilitiesSchema = z.object({
  mode: z.enum(['mock', 'cli']),
  repository: z.string(),
  setupCommand: z.string(),
  supportedKinds: z.array(ReaTargetKindSchema),
  allowedRootCount: z.number().int().nonnegative(),
  note: z.string()
});
export type ReaCapabilities = z.infer<typeof ReaCapabilitiesSchema>;

export const AuthLoginRequestSchema = z.object({
  passkey: z.string().min(1).max(256)
});
export type AuthLoginRequest = z.infer<typeof AuthLoginRequestSchema>;

export const AuthSessionSchema = z.object({
  authenticated: z.boolean(),
  authRequired: z.boolean(),
  user: z
    .object({
      id: z.string(),
      callsign: z.string(),
      role: z.enum(['commander', 'guest'])
    })
    .nullable()
});
export type AuthSession = z.infer<typeof AuthSessionSchema>;

export const ApiErrorSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    requestId: z.string().optional()
  })
});
export type ApiError = z.infer<typeof ApiErrorSchema>;

export const HealthResponseSchema = z.object({
  status: z.enum(['ok', 'degraded']),
  service: z.string(),
  version: z.string(),
  reaMode: z.enum(['mock', 'cli']),
  uptimeSeconds: z.number().nonnegative(),
  timestamp: z.string()
});
export type HealthResponse = z.infer<typeof HealthResponseSchema>;

export const WAKE_PHRASES = ['hi jarvis', 'hey jarvis', 'hello jarvis', 'jarvis'] as const;

export function matchesWakePhrase(transcript: string, customPhrase?: string): boolean {
  const normalized = transcript
    .toLowerCase()
    .replaceAll(/[^\w\s]/g, '')
    .trim();
  if (!normalized) return false;
  if (customPhrase) {
    const cleanCustom = customPhrase
      .toLowerCase()
      .replaceAll(/[^\w\s]/g, '')
      .trim();
    if (cleanCustom && normalized.includes(cleanCustom)) return true;
  }
  return WAKE_PHRASES.some(phrase => normalized.includes(phrase));
}
