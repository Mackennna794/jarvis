import { randomUUID } from 'node:crypto';
import os from 'node:os';
import type { AssistantCommandRequest, AssistantCommandResponse } from '@jarvis/shared';
import { KnowledgeStore } from '../knowledge/knowledge-store.js';
import type { JarvisLlmAdapter } from './types.js';

/** Safe recursive-descent arithmetic evaluator (ZERO eval / new Function). */
function evaluateMath(expr: string): number | null {
  const cleaned = expr.replaceAll(/\s+/g, '');
  if (!cleaned || !/^[0-9+\-*/().%^]+$/.test(cleaned)) return null;

  let pos = 0;

  const parseExpression = (): number => {
    let left = parseTerm();
    while (pos < cleaned.length && (cleaned[pos] === '+' || cleaned[pos] === '-')) {
      const op = cleaned[pos++];
      const right = parseTerm();
      left = op === '+' ? left + right : left - right;
    }
    return left;
  };

  const parseTerm = (): number => {
    let left = parsePower();
    while (
      pos < cleaned.length &&
      (cleaned[pos] === '*' || cleaned[pos] === '/' || cleaned[pos] === '%')
    ) {
      const op = cleaned[pos++];
      const right = parsePower();
      if ((op === '/' || op === '%') && right === 0) throw new Error('Division by zero');
      left = op === '*' ? left * right : op === '/' ? left / right : left % right;
    }
    return left;
  };

  const parsePower = (): number => {
    const base = parseFactor();
    if (pos < cleaned.length && cleaned[pos] === '^') {
      pos++;
      return Math.pow(base, parsePower());
    }
    return base;
  };

  const parseFactor = (): number => {
    if (cleaned[pos] === '-') {
      pos++;
      return -parseFactor();
    }
    if (cleaned[pos] === '+') {
      pos++;
      return parseFactor();
    }
    if (cleaned[pos] === '(') {
      pos++;
      const value = parseExpression();
      if (cleaned[pos] !== ')') throw new Error('Unmatched parenthesis');
      pos++;
      return value;
    }
    const start = pos;
    while (pos < cleaned.length && /[0-9.]/.test(cleaned[pos] ?? '')) pos++;
    if (start === pos) throw new Error('Unexpected token');
    const num = Number(cleaned.slice(start, pos));
    if (!Number.isFinite(num)) throw new Error('Invalid number');
    return num;
  };

  try {
    const result = parseExpression();
    if (pos !== cleaned.length || !Number.isFinite(result)) return null;
    return Math.round(result * 1_000_000) / 1_000_000;
  } catch {
    return null;
  }
}

export interface PersonaAdapterOptions {
  llmProvider?: 'persona' | 'gemini' | 'openai' | 'anthropic' | 'ollama';
  llmApiKey?: string | undefined;
  llmModel?: string | undefined;
  reaMode?: 'mock' | 'cli';
  knowledgeStore?: KnowledgeStore;
}

const JOKES = [
  'Why do programmers prefer dark mode, sir? Because light attracts bugs—and we already have enough telemetry.',
  'I told the firewall a joke about UDP, sir. I am not certain it got it.',
  'My neural net ran a simulation of Monday morning, sir. I immediately recommended coffee and Calm Mode.'
];

export class PersonaAdapter implements JarvisLlmAdapter {
  private readonly store: KnowledgeStore;
  private jokeIdx = 0;

  constructor(private readonly options: PersonaAdapterOptions = {}) {
    this.store = options.knowledgeStore ?? new KnowledgeStore();
  }

  getKnowledgeStore(): KnowledgeStore {
    return this.store;
  }

  async respond(request: AssistantCommandRequest): Promise<AssistantCommandResponse> {
    const text = request.text.trim();
    const lower = text.toLowerCase();
    const now = new Date();
    const timestamp = now.toISOString();
    const id = `msg-${randomUUID().slice(0, 8)}`;

    const make = (
      reply: string,
      intent: AssistantCommandResponse['intent'],
      action: AssistantCommandResponse['action'] = { type: 'none' },
      speak = true
    ): AssistantCommandResponse => ({
      id,
      reply,
      intent,
      speak,
      action,
      timestamp
    });

    // 1. Pure greetings & wake phrase (never hijack "remember test jarvis" etc.)
    if (
      request.isWakePhrase ||
      /^(hi|hello|hey|yo|good\s+(morning|afternoon|evening))[\s,.!]*$/i.test(text) ||
      /^(?:hi|hey|hello)?\s*j\.?a\.?r\.?v\.?i\.?s\.?[\s,.!]*$/i.test(text)
    ) {
      return make('Hi sir. All systems are online and standing by.', 'greeting');
    }

    // 2. Clear chat
    if (/^(clear|reset)\s+(chat|log|history|comms|conversation)$/i.test(text)) {
      return make('Comms log cleared, sir.', 'panel', { type: 'clear_chat' });
    }

    // 3. Help / Capabilities
    if (/^(help|commands|\?)|what can you do|who are you/i.test(lower)) {
      const kbCount = this.store.listEntries().length;
      const brain =
        this.options.llmApiKey && this.options.llmProvider === 'gemini'
          ? `Gemini live (${this.options.llmModel ?? 'gemini-2.5-flash'})`
          : this.options.llmApiKey && this.options.llmProvider === 'openai'
            ? `OpenAI live (${this.options.llmModel ?? 'gpt-4o-mini'})`
            : 'Local engine (paste LLM_API_KEY in .env to enable live Gemini)';
      return make(
        `Brain: ${brain} | Knowledge loaded: ${kbCount} docs. Try: "time", "diagnostics", "calculate 256*12", "remember <note>", "list notes", "search data <topic>", "scan ./samples/demo-app", "open rea", "open templates", "calm mode", "mute", or "joke".`,
        'help'
      );
    }

    // 4. Time & Date
    if (/\b(time|clock)\b/i.test(lower) && !/\b(timeout|runtime|uptime)\b/i.test(lower)) {
      return make(
        `It is currently ${now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}, sir.`,
        'time'
      );
    }
    if (/\b(date|today|what day)\b/i.test(lower)) {
      return make(
        `Today is ${now.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}, sir.`,
        'time'
      );
    }

    // 5. Real System Diagnostics
    if (
      /\b(telemetry|status|diagnostics|diagnostic|health|system info|specs|memory|ram|cpu)\b/i.test(
        lower
      )
    ) {
      const totalGb = (os.totalmem() / 1024 ** 3).toFixed(1);
      const freeGb = (os.freemem() / 1024 ** 3).toFixed(1);
      const uptimeMin = Math.floor(process.uptime() / 60);
      const cpus = os.cpus().length;
      const kbCount = this.store.listEntries().length;
      return make(
        `Arc Core nominal, sir. Host: ${os.platform()} ${os.arch()} (${cpus} cores), RAM ${freeGb}/${totalGb} GB free, API uptime ${uptimeMin}m, Node ${process.version}, Knowledge docs: ${kbCount}, REA mode: ${this.options.reaMode ?? 'mock'}.`,
        'telemetry',
        { type: 'open_panel', panelId: 'core-telemetry' }
      );
    }

    // 6. Persistent Notes / Tasks
    const addNoteMatch = text.match(
      /^(?:remember|note|add note|save note|task|remind me(?: to)?)\s+[:-]?\s*(.+)$/i
    );
    if (addNoteMatch && addNoteMatch[1]) {
      const noteText = addNoteMatch[1].trim().slice(0, 200);
      const total = this.store.addNote(noteText);
      return make(
        `Noted and persisted, sir: "${noteText}". You now have ${total} saved note${total === 1 ? '' : 's'}.`,
        'notes'
      );
    }
    if (/\b(clear|delete|wipe)\s+(notes|tasks|reminders)\b/i.test(lower)) {
      const count = this.store.clearNotes();
      return make(`Cleared ${count} saved note${count === 1 ? '' : 's'}, sir.`, 'notes');
    }
    if (/\b(list|show|read|my)\s+(notes|tasks|reminders)\b/i.test(lower) || lower === 'notes') {
      const notes = this.store.getNotes();
      if (notes.length === 0) {
        return make(
          'Your notes log is empty, sir. Say "remember <something>" to save one.',
          'notes'
        );
      }
      return make(
        `Saved notes, sir: ${notes.map((n, i) => `${i + 1}. ${n}`).join(' | ')}`,
        'notes'
      );
    }

    // 7. Search loaded Knowledge Base directly
    const searchMatch = text.match(
      /^(?:search data|search knowledge|lookup|find in docs)\s+(.+)$/i
    );
    if (searchMatch && searchMatch[1]) {
      const hits = this.store.searchRelevant(searchMatch[1], 2);
      if (hits.length === 0) {
        return make(`No matching entries found for "${searchMatch[1]}", sir.`, 'general');
      }
      const summary = hits
        .map(h => `[${h.title}] ${h.content.slice(0, 140).replaceAll(/\s+/g, ' ')}...`)
        .join(' — ');
      return make(`From your data, sir: ${summary}`, 'general');
    }

    // 8. Safe Math Calculator
    const mathMatch =
      text.match(
        /^(?:calc|calculate|compute|solve|eval|what(?:'s| is))\s+([0-9+\-*/().%^\s]+)\??$/i
      ) ?? (/^[0-9\s()+\-*/.%^]+$/.test(text) && /[+\-*/%^]/.test(text) ? [text, text] : null);
    if (mathMatch && mathMatch[1]) {
      const value = evaluateMath(mathMatch[1]);
      if (value !== null) {
        return make(`${mathMatch[1].trim()} equals ${value.toLocaleString('en-US')}, sir.`, 'math');
      }
    }

    // 9. Direct REA scan trigger
    const scanMatch = text.match(/^(?:scan|analyze|analyse|inspect|reverse)\s+([^\s]+)$/i);
    if (scanMatch && mathOrVerbNotReserved(scanMatch[1])) {
      const targetPath = scanMatch[1];
      return make(`Initiating sandboxed REA inspection on "${targetPath}", sir.`, 'rea', {
        type: 'run_rea_scan',
        panelId: 'rea-workbench',
        targetPath
      });
    }
    if (/run\s+(rea|scan|inspection)|scan\s+demo/i.test(lower)) {
      return make(
        'Opening REA Workbench and running a sandboxed inspection on ./samples/demo-app, sir.',
        'rea',
        { type: 'run_rea_scan', panelId: 'rea-workbench', targetPath: './samples/demo-app' }
      );
    }
    if (/reverse|rea|decompile|asar|binary|workbench/i.test(lower)) {
      return make(
        'Opening the Reverse-Engineering Workbench, sir. Say "scan ./samples/demo-app" or pick an authorized target.',
        'rea',
        { type: 'open_panel', panelId: 'rea-workbench' }
      );
    }

    // 10. Calm mode / Motion / Audio Mute
    if (/calm|reduce motion|stop flicker|still mode|kinetic/i.test(lower)) {
      const disable = /disable|off|normal|kinetic|restore/i.test(lower);
      return make(
        disable
          ? 'Restoring full holographic motion and CRT telemetry, sir.'
          : 'Engaging Calm Mode, sir. Flicker and kinetic drift have been paused.',
        'accessibility',
        { type: 'set_calm_mode', value: !disable }
      );
    }
    if (/\b(unmute|voice on|speak)\b/i.test(lower)) {
      return make('Voice output restored, sir.', 'audio', { type: 'set_muted', value: false });
    }
    if (/\b(mute|quiet|silence|shut up)\b/i.test(lower)) {
      return make('Muting voice output, sir.', 'audio', { type: 'set_muted', value: true }, false);
    }

    // 11. Panel switching
    if (/template|slot|layout|widget|sublevel/i.test(lower)) {
      return make('Opening the Templates slot, sir.', 'panel', {
        type: 'open_panel',
        panelId: 'template-slot'
      });
    }
    if (
      /\b(core|home|comms|chat)\b/i.test(lower) &&
      /\b(open|show|go|back|switch)\b/i.test(lower)
    ) {
      return make('Switching to Core Comms, sir.', 'panel', {
        type: 'open_panel',
        panelId: 'core-telemetry'
      });
    }

    // 12. Conversational polish
    if (/how are you|you okay|all good/i.test(lower)) {
      return make('Operating at peak efficiency, sir. Ready whenever you are.', 'general');
    }
    if (/thank|thanks|awesome|great|nice|good job/i.test(lower)) {
      return make('Always a pleasure, sir.', 'general');
    }
    if (/\bjoke\b|funny/i.test(lower)) {
      const joke = JOKES[this.jokeIdx % JOKES.length] ?? JOKES[0] ?? 'At your service, sir.';
      this.jokeIdx += 1;
      return make(joke, 'general');
    }

    // 13. Live Gemini / OpenAI AI Brain grounded in user's fed Knowledge Base + Notes
    if (this.options.llmApiKey && this.options.llmProvider === 'gemini') {
      const llmReply = await this.callGemini(text);
      if (llmReply) return make(llmReply, 'general');
      return make(
        'Sir, Gemini did not respond. Please verify your LLM_API_KEY and network connection in .env.',
        'general'
      );
    }
    if (this.options.llmApiKey && this.options.llmProvider === 'openai') {
      const llmReply = await this.callOpenAi(text);
      if (llmReply) return make(llmReply, 'general');
    }

    // Fallback: search loaded project knowledge before showing hint
    const hits = this.store.searchRelevant(text, 1);
    if (hits[0]) {
      return make(
        `From ${hits[0].title}, sir: ${hits[0].content.slice(0, 180).replaceAll(/\s+/g, ' ')}... (Add LLM_API_KEY in .env for full Gemini reasoning.)`,
        'general'
      );
    }

    return make(
      `Understood, sir. I am ready with local tools (time, math, diagnostics, persistent notes, clap wake, REA scans) and waiting for your Gemini key in .env (LLM_PROVIDER=gemini + LLM_API_KEY=...) for open-ended AI answers.`,
      'general'
    );
  }

  private buildSystemPrompt(query: string): string {
    const relevant = this.store.searchRelevant(query, 3);
    const notes = this.store.getNotes();
    const kbBlock = relevant.map(e => `### ${e.title}\n${e.content.slice(0, 1200)}`).join('\n\n');
    const notesBlock = notes.length > 0 ? `\n\nSaved User Notes:\n- ${notes.join('\n- ')}` : '';
    return [
      "You are J.A.R.V.I.S., Tony Stark's sharp, calm, loyal, and concise AI assistant.",
      'Always address the user naturally as "sir". Keep responses under 3 sentences unless the user asks for detail.',
      kbBlock ? `\nRelevant Workspace Knowledge:\n${kbBlock}` : '',
      notesBlock
    ]
      .filter(Boolean)
      .join('\n');
  }

  private async callGemini(prompt: string): Promise<string | null> {
    const model = this.options.llmModel ?? 'gemini-2.5-flash';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(this.options.llmApiKey ?? '')}`;
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: this.buildSystemPrompt(prompt) }]
          },
          contents: [{ role: 'user', parts: [{ text: prompt }] }]
        })
      });
      if (!res.ok) return null;
      const data = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      return data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ?? null;
    } catch {
      return null;
    }
  }

  private async callOpenAi(prompt: string): Promise<string | null> {
    const model = this.options.llmModel ?? 'gpt-4o-mini';
    try {
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.options.llmApiKey ?? ''}`
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: 'system', content: this.buildSystemPrompt(prompt) },
            { role: 'user', content: prompt }
          ]
        })
      });
      if (!res.ok) return null;
      const data = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      return data.choices?.[0]?.message?.content?.trim() ?? null;
    } catch {
      return null;
    }
  }
}

function mathOrVerbNotReserved(val: string | undefined): val is string {
  return Boolean(val && !/^(rea|app|mode|panel|workbench|data|knowledge)$/i.test(val));
}
