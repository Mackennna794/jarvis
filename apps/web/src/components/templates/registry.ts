import type { ComponentType } from 'react';
import type { TemplateSlotId } from '@jarvis/shared';
import { SublevelStudioTemplate } from './SublevelStudioTemplate.js';

export interface TemplateComponentProps {
  slotId: TemplateSlotId;
}

/**
 * Drop-in registry for extracted UI website templates.
 * Exact @designcodeio/threeui SublevelStudioLandingPage registered below.
 */
export const templateRegistry: Partial<Record<TemplateSlotId, ComponentType<TemplateComponentProps>>> =
  {
    'hud.right-inspector': SublevelStudioTemplate
  };
