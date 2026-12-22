import { type FormEvent, useEffect, useRef, useState } from 'react';
import { Lock, X } from 'lucide-react';

interface AuthGateModalProps {
  open: boolean;
  onClose: () => void;
  onLogin: (passkey: string) => Promise<void>;
}

export function AuthGateModal({ open, onClose, onLogin }: AuthGateModalProps) {
  const [passkey, setPasskey] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!passkey.trim()) {
      setError('Passkey is required.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await onLogin(passkey);
      setPasskey('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-dialog-title"
      aria-describedby="auth-dialog-desc"
    >
      <div className="holo-panel w-full max-w-md p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2
            id="auth-dialog-title"
            className="font-display flex items-center gap-2 text-base font-semibold tracking-wider text-[#00E5FF] uppercase"
          >
            <Lock size={16} aria-hidden="true" />
            Security Clearance
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close security dialog"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[4px] text-[#94C5DB] hover:bg-[var(--color-accent-muted)] hover:text-[#E6F7FF]"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <p id="auth-dialog-desc" className="mb-4 text-xs text-[#94C5DB]">
          Session tokens are stored exclusively in an <code>httpOnly</code>,{' '}
          <code>SameSite=Lax</code> cookie. Never in browser storage.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="jarvis-passkey"
              className="mb-1 block text-[11px] tracking-[0.12em] text-[#94C5DB] uppercase"
            >
              Access Passkey
            </label>
            <input
              ref={inputRef}
              id="jarvis-passkey"
              type="password"
              autoComplete="current-password"
              value={passkey}
              onChange={e => setPasskey(e.target.value)}
              className="min-h-[44px] w-full rounded-[4px] border border-[var(--color-border)] bg-[#030711] px-3 text-xs text-[#E6F7FF]"
            />
          </div>

          {error && (
            <p role="alert" className="text-xs text-[#FF5C77]">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="min-h-[44px] w-full rounded-[4px] bg-[#00E5FF] px-4 text-xs font-semibold tracking-wider text-[#021018] uppercase hover:bg-[#5CF0FF] disabled:opacity-60"
          >
            {submitting ? 'Verifying...' : 'Unlock J.A.R.V.I.S.'}
          </button>
        </form>
      </div>
    </div>
  );
}
