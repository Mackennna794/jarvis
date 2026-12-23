# Design System Specification — Project J.A.R.V.I.S.

> Generated using `.skills/ui-ux-design/SKILL.md` and `.skills/frontend-design/SKILL.md`.

## 1. Design Direction

> _"Orbital Obsidian Hologram — a razor-sharp, dark laboratory HUD combining Tony Stark's warm-accented Arc cyan optics with Antigravity's kinetic spatial depth, scrolling telemetry rails, and restrained CRT/scanline texture. Primary canvas: `#030711`, Arc accent: `#00E5FF`, Stark tactical accent: `#FFB020`. Zero generic purple gradients, zero Inter/Roboto slop, zero seizure-risk flicker."_

### Core Aesthetic Differentiator

What makes J.A.R.V.I.S. unforgettable: **the living 3D Arc Core shader directly coupled to real-time microphone energy**, surrounded by slanted glassmorphic telemetry rails with hairline cyan ticks, subtle scanline depth, and drop-in spatial template slots.

---

## 2. Design Tokens (Source of Truth: `apps/web/src/index.css`)

### 2.1 Color System (Contrast-Checked for WCAG 2.1 AA)

| Token                    | Value                     | Usage                                   | Contrast vs `#030711` / `#071322` |
| :----------------------- | :------------------------ | :-------------------------------------- | :-------------------------------- |
| `--color-bg-primary`     | `#030711`                 | Deep orbital void canvas                | Base                              |
| `--color-bg-secondary`   | `#071322`                 | Holographic glass panels                | Surface                           |
| `--color-bg-tertiary`    | `#0C1F35`                 | Hover fills, subtle chips               | Elevated                          |
| `--color-surface`        | `rgba(7, 19, 34, 0.72)`   | Translucent HUD backdrop                | Blur surface                      |
| `--color-border`         | `rgba(0, 229, 255, 0.22)` | Hairline holographic borders            | Decorative                        |
| `--color-border-strong`  | `rgba(0, 229, 255, 0.58)` | Active/focus borders                    | ≥ 3:1 UI                          |
| `--color-text-primary`   | `#E6F7FF`                 | Primary body & HUD copy                 | **18.2:1**                        |
| `--color-text-secondary` | `#94C5DB`                 | Subtitles, metadata labels              | **9.5:1**                         |
| `--color-text-muted`     | `#6EA2BC`                 | Captions, placeholders                  | **6.1:1**                         |
| `--color-text-inverse`   | `#021018`                 | Text on bright cyan CTA                 | **12.4:1**                        |
| `--color-accent-primary` | `#00E5FF`                 | Arc Reactor cyan, primary CTA           | **12.8:1**                        |
| `--color-accent-hover`   | `#5CF0FF`                 | Hover / focus glow variant              | **15.1:1**                        |
| `--color-accent-muted`   | `rgba(0, 229, 255, 0.12)` | Soft active tint                        | Tint                              |
| `--color-accent-stark`   | `#FFB020`                 | Stark tactical amber (REA alert / wake) | **10.9:1**                        |
| `--color-success`        | `#2DE39E`                 | Online / verified state                 | **12.1:1**                        |
| `--color-warning`        | `#FFB020`                 | Caution / mock mode notice              | **10.9:1**                        |
| `--color-error`          | `#FF5C77`                 | Error / denied state                    | **6.6:1**                         |
| `--color-info`           | `#56B4FF`                 | Telemetry info                          | **8.7:1**                         |

### 2.2 Typography (Strict 2-Typeface Rule)

| Token            | Family                                                     | Usage                                                 |
| :--------------- | :--------------------------------------------------------- | :---------------------------------------------------- |
| `--font-display` | `'Oxanium', ui-sans-serif, system-ui, sans-serif`          | Headings ≥ 20px, Arc Core brand marks, numeric KPIs   |
| `--font-mono`    | `'IBM Plex Mono', ui-monospace, SFMono-Regular, monospace` | Body copy, telemetry, transcripts, code, REA evidence |

- **Fluid Scale**: `clamp()` sizing from `320px` to `1536px+` (`12px` micro → `14px` UI → `16px` body → `20/24/32/48px` display).
- **Line Heights**: `tight (1.1)` display, `snug (1.3)` HUD headers, `normal (1.5)` body, `relaxed (1.7)` transcripts.
- **Tracking**: `wide (0.06em)` uppercase HUD tags, `wider (0.14em)` sector headers.

### 2.3 Spacing, Radii, Shadows & Motion

- **Spacing**: 4px base unit (`4 / 8 / 12 / 16 / 20 / 24 / 32 / 40 / 48 / 64px`).
- **Radii**: `sm: 2px` (chamfered HUD), `md: 6px` (panels), `lg: 12px` (modals), `full: 9999px` (Arc indicators).
- **Shadows / Glow**: `--shadow-glow-cyan: 0 0 24px rgba(0, 229, 255, 0.25)`, `--shadow-glow-amber: 0 0 20px rgba(255, 176, 32, 0.22)`.
- **Motion Curves**:
  - `--ease-out: cubic-bezier(0.16, 1, 0.3, 1)` (entrances)
  - `--ease-spring: cubic-bezier(0.34, 1.56, 0.64, 1)` (tactile feedback)
  - `--duration-fast: 150ms`, `--duration-normal: 250ms`, `--duration-slow: 450ms`
- **Z-Index Layers**: `canvas (0)` → `scanline (10)` → `hud (20)` → `rail (30)` → `overlay (100)` → `modal (200)` → `skip-link (300)`.

---

## 3. 3D Scene Hierarchy (`apps/web/src/components/scene/`)

```text
<Canvas dpr={[1, 2]} camera={{ position: [0, 0, 6.2], fov: 48 }}>
 ├── Ambient & Directional Key/Rim Lights (cyan + amber fill)
 ├── <ArcCore />            (GLSL Fresnel + scanline + subtle CRT flicker + uAudioLevel pulse)
 ├── <HologramRings />      (3 tilted torus/arc rings with opposing angular velocity)
 ├── <ParticleField />      (2,500 orbital data motes, single Points draw call)
 ├── <SpatialPanels />      (3D floating wireframe/telemetry frames)
 └── <EffectComposer>       (Bloom threshold=0.85 + subtle ChromaticAberration; off in reduced-motion)
```

---

## 4. CRT / Hologram Flicker & Reduced-Motion Policy

- **Default (No Preference)**:
  - Subtle horizontal scanlines (`opacity: 0.08`, 4px pitch, `pointer-events: none`).
  - Gentle hologram brightness shimmer (≤ 4% opacity delta over a slow `7s` cycle — far below the 3 Hz WCAG seizure threshold).
  - Corner bracket ticks and scrolling telemetry rails inspired by Antigravity.
- **Reduced Motion (`prefers-reduced-motion: reduce` OR HUD "Calm Mode" toggle)**:
  - CRT flicker, scanline drift, ring spin, shader time jitter, post-processing aberration, and Framer/Motion entrances all stop cleanly while preserving layout clarity and contrast.

---

## 5. Component Inventory & Usage Rules

| Component            | Variants                                                           | Min Touch Target    | Rules                                                                                                  |
| :------------------- | :----------------------------------------------------------------- | :------------------ | :----------------------------------------------------------------------------------------------------- |
| `VoiceControlBar`    | `idle`, `listening`, `greeting`, `thinking`, `speaking`, `error`   | `44×44px`           | **One** primary cyan CTA (`Activate Voice` / `Listen`); secondary actions use ghost/outlined style.    |
| `HudOverlay`         | `desktop`, `compact (320px+)`                                      | `44×44px`           | Semantic `<header>`, `<nav>`, `<main>`, `<aside>`, `<footer>` landmarks; skip link first in tab order. |
| `WaveformVisualizer` | `active`, `calm`                                                   | n/a (`aria-hidden`) | Pure SVG/Canvas driven by transient `audio-level.ts` ref; paired with ARIA live text status.           |
| `TelemetryRail`      | `scroll`, `static`                                                 | `44×44px`           | Status badges ALWAYS combine icon + text label (never color alone).                                    |
| `ReaWorkbenchPanel`  | `mock`, `cli`, `loading`, `error`                                  | `44×44px`           | Explicit `<label htmlFor>` above inputs; inline validation; copy/export evidence actions.              |
| `AuthGateModal`      | `open`, `closed`                                                   | `44×44px`           | Focus trapped, `Escape` closes, focus returns to trigger button.                                       |
| `TemplateSlot`       | `hero-widget`, `telemetry-card`, `workbench-drawer`, `footer-dock` | Fluid               | Isolates dropped-in extracted UI templates inside an `ErrorBoundary` + token scope.                    |

---

## 6. Extracted UI Template Slots

Drop extracted UI website templates into `apps/web/src/components/templates/` and register them in `registry.ts`:

| Slot ID               | Location in Workspace    | Intended Content                                   |
| :-------------------- | :----------------------- | :------------------------------------------------- |
| `hud.top-telemetry`   | Top telemetry strip      | Custom status tickers, clock, system metrics       |
| `hud.left-rail`       | Left floating rail       | Navigation modules, quick presets, model selectors |
| `hud.right-inspector` | Right floating inspector | REA evidence cards, custom analytics widgets       |
| `hud.bottom-dock`     | Bottom command dock      | Custom voice/prompt bars or action launchers       |

---

## 7. Responsive Strategy

- **Mobile-First** starting at `320px` (zero horizontal overflow).
- Breakpoints: `xs (320px)`, `sm (480px)`, `md (768px)`, `lg (1024px)`, `xl (1280px)`, `2xl (1536px)`.
- Below `lg`: Left/right rails collapse into accessible tab/drawer panels beneath the 3D Arc Core so the core stays visible and interactive.
