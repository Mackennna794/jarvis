import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { resolve } from 'node:path';

export interface KnowledgeEntry {
  id: string;
  title: string;
  content: string;
  source: 'project-doc' | 'custom';
  updatedAt: string;
}

const BOOTSTRAP_DOCS = ['PRD.md', 'ARCHITECTURE.md', 'MEMORY.md', 'RULES.md', 'DESIGN.md'];

export class KnowledgeStore {
  private readonly dataDir: string;
  private readonly notesFile: string;
  private readonly knowledgeFile: string;
  private notes: string[] = [];
  private entries: KnowledgeEntry[] = [];

  constructor(baseDir = resolve(process.cwd(), 'data')) {
    this.dataDir = baseDir;
    this.notesFile = resolve(baseDir, 'jarvis-notes.json');
    this.knowledgeFile = resolve(baseDir, 'jarvis-knowledge.json');
    this.load();
  }

  private ensureDir(): void {
    if (!existsSync(this.dataDir)) {
      mkdirSync(this.dataDir, { recursive: true });
    }
  }

  private load(): void {
    // 1. Load persisted user notes
    if (existsSync(this.notesFile)) {
      try {
        const raw = JSON.parse(readFileSync(this.notesFile, 'utf8')) as unknown;
        if (Array.isArray(raw)) {
          this.notes = raw.filter((x): x is string => typeof x === 'string');
        }
      } catch {
        this.notes = [];
      }
    }

    // 2. Load custom user-fed knowledge entries
    if (existsSync(this.knowledgeFile)) {
      try {
        const raw = JSON.parse(readFileSync(this.knowledgeFile, 'utf8')) as unknown;
        if (Array.isArray(raw)) {
          this.entries = raw.filter(
            (x): x is KnowledgeEntry =>
              typeof x === 'object' && x !== null && 'id' in x && 'title' in x && 'content' in x
          );
        }
      } catch {
        this.entries = [];
      }
    }

    // 3. Auto-ingest core project governance docs so J.A.R.V.I.S. knows its own system
    const repoRootCandidates = [resolve(process.cwd(), '../..'), process.cwd()];
    const repoRoot = repoRootCandidates.find(dir => existsSync(resolve(dir, 'PRD.md')));
    if (repoRoot) {
      const existingIds = new Set(this.entries.map(e => e.id));
      for (const docName of BOOTSTRAP_DOCS) {
        const fullPath = resolve(repoRoot, docName);
        const docId = `doc-${docName.toLowerCase().replaceAll(/[^a-z0-9]/g, '-')}`;
        if (!existsSync(fullPath) || existingIds.has(docId)) continue;
        try {
          const text = readFileSync(fullPath, 'utf8').slice(0, 3500);
          this.entries.push({
            id: docId,
            title: docName,
            content: text,
            source: 'project-doc',
            updatedAt: new Date().toISOString()
          });
        } catch {
          // ignore unreadable doc
        }
      }
    }
  }

  private saveNotes(): void {
    try {
      this.ensureDir();
      writeFileSync(this.notesFile, JSON.stringify(this.notes, null, 2), 'utf8');
    } catch {
      // non-fatal in read-only environments
    }
  }

  private saveKnowledge(): void {
    try {
      this.ensureDir();
      const customOnly = this.entries.filter(e => e.source === 'custom');
      writeFileSync(this.knowledgeFile, JSON.stringify(customOnly, null, 2), 'utf8');
    } catch {
      // non-fatal in read-only environments
    }
  }

  getNotes(): string[] {
    return [...this.notes];
  }

  addNote(note: string): number {
    this.notes.push(note);
    this.saveNotes();
    return this.notes.length;
  }

  clearNotes(): number {
    const count = this.notes.length;
    this.notes = [];
    this.saveNotes();
    return count;
  }

  listEntries(): Array<Omit<KnowledgeEntry, 'content'> & { chars: number; preview: string }> {
    return this.entries.map(e => ({
      id: e.id,
      title: e.title,
      source: e.source,
      updatedAt: e.updatedAt,
      chars: e.content.length,
      preview: e.content.slice(0, 120).replaceAll(/\s+/g, ' ')
    }));
  }

  addEntry(title: string, content: string): KnowledgeEntry {
    const entry: KnowledgeEntry = {
      id: `kb-${randomUUID().slice(0, 8)}`,
      title: title.trim().slice(0, 120),
      content: content.trim().slice(0, 16000),
      source: 'custom',
      updatedAt: new Date().toISOString()
    };
    this.entries.unshift(entry);
    this.saveKnowledge();
    return entry;
  }

  deleteEntry(id: string): boolean {
    const idx = this.entries.findIndex(e => e.id === id && e.source === 'custom');
    if (idx === -1) return false;
    this.entries.splice(idx, 1);
    this.saveKnowledge();
    return true;
  }

  searchRelevant(query: string, limit = 3): KnowledgeEntry[] {
    const words = query
      .toLowerCase()
      .split(/\W+/)
      .filter(w => w.length >= 3);
    if (words.length === 0) return this.entries.slice(0, 2);

    const scored = this.entries
      .map(entry => {
        const hay = `${entry.title} ${entry.content}`.toLowerCase();
        let score = 0;
        for (const w of words) {
          if (entry.title.toLowerCase().includes(w)) score += 4;
          if (hay.includes(w)) score += 1;
        }
        return { entry, score };
      })
      .filter(x => x.score > 0)
      .sort((a, b) => b.score - a.score);

    return scored.slice(0, limit).map(x => x.entry);
  }
}
