import { Hono } from 'hono';
import { streamSSE } from 'hono/streaming';
import { z } from 'zod';
import { AssistantCommandRequestSchema } from '@jarvis/shared';
import { PersonaAdapter } from '../adapters/llm/persona-adapter.js';
import type { JarvisLlmAdapter } from '../adapters/llm/types.js';

const FeedKnowledgeSchema = z.object({
  title: z.string().trim().min(1).max(120),
  content: z.string().trim().min(1).max(16000)
});

export function createAssistantRouter(llm: JarvisLlmAdapter): Hono {
  const app = new Hono();

  app.get('/knowledge', c => {
    if (llm instanceof PersonaAdapter) {
      return c.json({
        entries: llm.getKnowledgeStore().listEntries(),
        notes: llm.getKnowledgeStore().getNotes()
      });
    }
    return c.json({ entries: [], notes: [] });
  });

  app.post('/knowledge', async c => {
    if (!(llm instanceof PersonaAdapter)) {
      return c.json(
        { error: { code: 'UNSUPPORTED', message: 'Knowledge store unavailable.' } },
        501
      );
    }
    let body: unknown;
    try {
      body = await c.req.json();
    } catch {
      return c.json({ error: { code: 'INVALID_JSON', message: 'Malformed JSON body.' } }, 400);
    }
    const parsed = FeedKnowledgeSchema.safeParse(body);
    if (!parsed.success) {
      return c.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Title and content are required.' } },
        400
      );
    }
    const entry = llm.getKnowledgeStore().addEntry(parsed.data.title, parsed.data.content);
    return c.json({ entry }, 201);
  });

  app.delete('/knowledge/:id', c => {
    if (!(llm instanceof PersonaAdapter)) {
      return c.json(
        { error: { code: 'UNSUPPORTED', message: 'Knowledge store unavailable.' } },
        501
      );
    }
    const ok = llm.getKnowledgeStore().deleteEntry(c.req.param('id'));
    if (!ok) {
      return c.json({ error: { code: 'NOT_FOUND', message: 'Custom entry not found.' } }, 404);
    }
    return c.json({ ok: true });
  });

  app.post('/command', async c => {
    let body: unknown;
    try {
      body = await c.req.json();
    } catch {
      return c.json({ error: { code: 'INVALID_JSON', message: 'Malformed JSON body.' } }, 400);
    }

    const parsed = AssistantCommandRequestSchema.safeParse(body);
    if (!parsed.success) {
      return c.json(
        {
          error: {
            code: 'VALIDATION_ERROR',
            message: parsed.error.issues[0]?.message ?? 'Invalid command payload.'
          }
        },
        400
      );
    }

    const response = await llm.respond(parsed.data);
    return c.json(response);
  });

  app.post('/stream', async c => {
    let body: unknown;
    try {
      body = await c.req.json();
    } catch {
      return c.json({ error: { code: 'INVALID_JSON', message: 'Malformed JSON body.' } }, 400);
    }

    const parsed = AssistantCommandRequestSchema.safeParse(body);
    if (!parsed.success) {
      return c.json(
        {
          error: {
            code: 'VALIDATION_ERROR',
            message: parsed.error.issues[0]?.message ?? 'Invalid command payload.'
          }
        },
        400
      );
    }

    const result = await llm.respond(parsed.data);
    const words = result.reply.split(' ');

    return streamSSE(c, async stream => {
      for (const word of words) {
        await stream.writeSSE({
          event: 'token',
          data: JSON.stringify({ text: `${word} ` })
        });
        await stream.sleep(25);
      }
      await stream.writeSSE({
        event: 'done',
        data: JSON.stringify(result)
      });
    });
  });

  return app;
}
