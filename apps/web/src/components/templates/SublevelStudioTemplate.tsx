import { LandingPageFrame } from './LandingPageFrame.js';
import '@designcodeio/threeui/style.css';

/**
 * Exact ThreeUI <SublevelStudioLandingPage /> wrapper using the canonical
 * /landing-pages/sublevel-studio.html document (fetched from threeui.com)
 * and the exact LandingPageFrame sandbox component (SHA-256 61de2cc5...).
 *
 * Note: @designcodeio/threeui@1.2.0 on npm does not yet re-export
 * SublevelStudioLandingPage directly from its barrel index, so this uses the
 * exact fetched ThreeUI LandingPageFrame + canonical HTML + package CSS.
 */
export function SublevelStudioLandingPage() {
  const base = import.meta.env.BASE_URL.endsWith('/')
    ? import.meta.env.BASE_URL
    : `${import.meta.env.BASE_URL}/`;
  return (
    <LandingPageFrame
      title="sublevel.studio — We build the stuff people remember"
      sourceUrl={`${base}landing-pages/sublevel-studio.html`}
    />
  );
}

export function SublevelStudioTemplate() {
  return (
    <div className="shader-frame h-[68vh] min-h-[420px] w-full overflow-hidden rounded-[6px] border border-[var(--color-border)] bg-black shadow-[0_16px_48px_rgba(0,0,0,0.65)]">
      <SublevelStudioLandingPage />
    </div>
  );
}
