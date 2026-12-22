import type { ReactNode } from 'react';
import type { TemplateSlotId } from '@jarvis/shared';
import { ErrorBoundary } from '../a11y/ErrorBoundary.js';
import { templateRegistry } from './registry.js';

interface TemplateSlotProps {
  slotId: TemplateSlotId;
  fallback?: ReactNode;
}

export function TemplateSlot({ slotId, fallback = null }: TemplateSlotProps) {
  const Registered = templateRegistry[slotId];

  if (!Registered) {
    return <>{fallback}</>;
  }

  return (
    <ErrorBoundary
      label={`template-slot:${slotId}`}
      fallback={
        <div className="holo-panel p-3 text-xs text-[#FFB020]" role="alert">
          Template slot <code>{slotId}</code> failed to render. Showing safe fallback.
        </div>
      }
    >
      <Registered slotId={slotId} />
    </ErrorBoundary>
  );
}
