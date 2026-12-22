import { type FormEvent, useCallback, useEffect, useState } from 'react';
import { BookOpen, Plus, Trash2 } from 'lucide-react';
import { apiClient, type KnowledgeListResponse } from '../../services/api-client.js';

export function KnowledgePanel() {
  const [data, setData] = useState<KnowledgeListResponse>({ entries: [], notes: [] });
  const [memoryDoc, setMemoryDoc] = useState<string>('');
  const [showMemory, setShowMemory] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [status, setStatus] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const [res, mem] = await Promise.all([
        apiClient.getKnowledge(),
        apiClient.getSystemMemory()
      ]);
      setData(res);
      setMemoryDoc(mem.content);
    } catch {
      setStatus('Could not load knowledge store from API.');
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const handleFeed = async (event: FormEvent) => {
    event.preventDefault();
    if (!title.trim() || !content.trim()) {
      setStatus('Enter both a title and content to feed J.A.R.V.I.S.');
      return;
    }
    setSaving(true);
    setStatus(null);
    try {
      await apiClient.feedKnowledge(title.trim(), content.trim());
      setTitle('');
      setContent('');
      setStatus('Fed into J.A.R.V.I.S. memory.');
      await refresh();
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Failed to save entry.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await apiClient.deleteKnowledge(id);
      await refresh();
    } catch {
      setStatus('Unable to delete entry.');
    }
  };

  return (
    <section
      aria-label="J.A.R.V.I.S. Knowledge Base"
      className="holo-panel flex max-h-[440px] w-full flex-col gap-3 overflow-y-auto p-4 text-xs"
    >
      <div className="flex items-center justify-between border-b border-[var(--color-border)] pb-2">
        <h2 className="font-display flex items-center gap-2 text-sm font-semibold tracking-[0.12em] text-[#00E5FF] uppercase">
          <BookOpen size={15} aria-hidden="true" />
          Memory &amp; Context ({data.entries.length})
        </h2>
        <button
          type="button"
          onClick={() => setShowMemory(v => !v)}
          className="rounded-[4px] border border-[var(--color-border)] px-2 py-0.5 text-[10px] text-[#FFB020] uppercase hover:bg-[var(--color-accent-muted)]"
        >
          {showMemory ? 'Hide MEMORY.md' : 'View MEMORY.md'}
        </button>
      </div>

      {showMemory && (
        <pre className="max-h-40 overflow-auto rounded-[4px] border border-[var(--color-border)] bg-[#030711] p-2 text-[10px] whitespace-pre-wrap text-[#94C5DB]">
          {memoryDoc}
        </pre>
      )}

      <form onSubmit={handleFeed} className="space-y-2">
        <div>
          <label
            htmlFor="kb-title"
            className="mb-1 block text-[11px] tracking-[0.1em] text-[#94C5DB] uppercase"
          >
            Feed Title
          </label>
          <input
            id="kb-title"
            type="text"
            value={title}
            onChange={e => setTitle(e.target.value)}
            placeholder="e.g. Project Goals or Personal Schedule"
            className="min-h-[40px] w-full rounded-[4px] border border-[var(--color-border)] bg-[#030711]/90 px-3 text-xs text-[#E6F7FF]"
          />
        </div>
        <div>
          <label
            htmlFor="kb-content"
            className="mb-1 block text-[11px] tracking-[0.1em] text-[#94C5DB] uppercase"
          >
            Data / Context to Feed
          </label>
          <textarea
            id="kb-content"
            rows={3}
            value={content}
            onChange={e => setContent(e.target.value)}
            placeholder="Paste facts, docs, code specs, or notes for J.A.R.V.I.S. & Gemini..."
            className="w-full rounded-[4px] border border-[var(--color-border)] bg-[#030711]/90 p-2 text-xs text-[#E6F7FF]"
          />
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-[4px] border border-[var(--color-border-strong)] bg-[#0C1F35] px-3 text-xs font-medium tracking-wider text-[#00E5FF] uppercase hover:bg-[var(--color-accent-muted)] disabled:opacity-60"
        >
          <Plus size={14} aria-hidden="true" />
          {saving ? 'Feeding...' : 'Feed Data to J.A.R.V.I.S.'}
        </button>
        {status && (
          <p role="status" className="text-[11px] text-[#FFB020]">
            {status}
          </p>
        )}
      </form>

      <ul className="space-y-1.5 border-t border-[var(--color-border)] pt-2">
        {data.entries.map(entry => (
          <li
            key={entry.id}
            className="flex items-start justify-between gap-2 rounded-[4px] border border-[var(--color-border)] bg-[#030711]/70 p-2"
          >
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold text-[#E6F7FF]">
                {entry.title}{' '}
                <span className="ml-1 text-[10px] font-normal text-[#6EA2BC] uppercase">
                  [{entry.source}]
                </span>
              </p>
              <p className="truncate text-[11px] text-[#94C5DB]">{entry.preview}</p>
            </div>
            {entry.source === 'custom' && (
              <button
                type="button"
                onClick={() => void handleDelete(entry.id)}
                aria-label={`Delete ${entry.title}`}
                className="inline-flex min-h-[32px] min-w-[32px] items-center justify-center rounded text-[#94C5DB] hover:text-[#FF5C77]"
              >
                <Trash2 size={13} aria-hidden="true" />
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
