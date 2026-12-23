# Architecture Decision Records (ADR) — Project J.A.R.V.I.S.

---

## ADR-001: Vite 8 + React 19 + R3F 9 SPA instead of Next.js SSR

- **Date**: 2026-12-22 | **Status**: Accepted
- **Context**: J.A.R.V.I.S. is a WebGL-heavy, real-time audio/3D holographic workbench backed by a local sandboxed reverse-engineering CLI (`rea-agents`). SEO/SSR is not the core workload; ultra-fast HMR, minimal bundle overhead, clean API separation, and zero SSR hydration clashes with Three.js/Web Speech API are paramount.
- **Decision**: Use **Vite 8 + React 19 + React Three Fiber 9** for `apps/web` paired with a dedicated **Hono v5** server (`apps/api`) in an npm workspaces monorepo sharing Zod v4 contracts (`packages/shared`).
- **Trade-offs**: No built-in Next.js Server Components; mitigated by strict code splitting, Vite proxy in dev, and edge-ready Hono APIs.

---

## ADR-002: Two-Typeface Orbital Obsidian Aesthetic (`Oxanium` + `IBM Plex Mono`)

- **Date**: 2026-12-22 | **Status**: Accepted
- **Context**: `frontend-design` forbids generic AI fonts (Inter, Roboto, Arial, Space Grotesk) and cliché purple-on-white themes. `ui-ux-design` caps UI at 2 typefaces and mandates WCAG 2.1 AA contrast (`≥ 4.5:1`).
- **Decision**: Commit to `#030711` obsidian void, `#00E5FF` Arc cyan, `#FFB020` Stark amber, with **`Oxanium`** (display ≥ 20px) and **`IBM Plex Mono`** (UI/body/telemetry). Flicker is kept ≤ 4% variance on a slow `7s` cycle and disabled under `prefers-reduced-motion: reduce`.
- **Trade-offs**: Heavy monospace usage requires careful line-height (`1.5–1.7`) and fluid `clamp()` sizing to stay crisp on `320px` screens.

---

## ADR-003: `httpOnly; SameSite=Lax` HMAC-Signed Cookie Auth Scaffold

- **Date**: 2026-12-22 | **Status**: Accepted
- **Context**: `ui-ux-design/references/app-development.md` explicitly prohibits storing auth tokens in `localStorage`/`sessionStorage` due to XSS exfiltration risk.
- **Decision**: Implement a zero-external-DB HMAC-SHA256 signed session cookie middleware (`HttpOnly`, `SameSite=Lax`, `Secure` in prod) paired with Origin-check CSRF defense. Keep the middleware interface clean for drop-in upgrade to `better-auth` (`v1.7.x`) in Phase 5.
- **Trade-offs**: Requires `credentials: 'include'` and explicit CORS allowlist in cross-origin setups.

---

## ADR-004: Sandboxed `ReaAdapter` Pattern (`mock` + `cli`) for `morluto/rea`

- **Date**: 2026-12-22 | **Status**: Accepted
- **Context**: `morluto/rea` (`rea-agents`) requires Node.js on the host and accesses local binaries/JS bundles. Running arbitrary user-supplied paths via shell commands would create a critical command-injection / arbitrary-file-read vulnerability (OWASP A01/A03).
- **Decision**: Abstract REA behind `ReaAdapter` with two LSP-compatible implementations: `MockReaAdapter` (deterministic default) and `CliReaAdapter` (uses `node:child_process.execFile` with zero shell, strict timeout, max buffer, and `fs.realpath()` allowlist check against `REA_ALLOWED_ROOTS`).
- **Trade-offs**: Users must explicitly declare `REA_ALLOWED_ROOTS` before running live analysis via HTTP.

---

## ADR-005: Transient Ref Bus (`audio-level.ts`) for 60fps 3D Audio Reactivity

- **Date**: 2026-12-22 | **Status**: Accepted
- **Context**: Writing microphone FFT/RMS values into Zustand or React state 60 times per second causes severe React reconciliation jitter and drops WebGL frame rates.
- **Decision**: Store live audio amplitude and frequency bands in a plain mutable module object (`audio-level.ts`) mutated by `VoiceEngine` and read inside R3F `useFrame` and waveform `requestAnimationFrame`. Keep only discrete state transitions (`idle`, `listening`, `greeting`, `thinking`, `speaking`) in Zustand.
- **Trade-offs**: Components do not react declaratively to per-frame amplitude; intentional for frame stability.

---

## ADR-006: `TemplateSlot` Drop-In Registry for Extracted UI Templates

- **Date**: 2026-12-22 | **Status**: Accepted
- **Context**: The user plans to import extracted website UI templates directly into J.A.R.V.I.S. without refactoring the 3D scene or HUD shell.
- **Decision**: Provide `apps/web/src/components/templates/TemplateSlot.tsx` + `registry.ts` wrapping each slot in its own `ErrorBoundary` and CSS token boundary.
- **Trade-offs**: Templates should use CSS variables or Tailwind utilities rather than global un-scoped resets to avoid colliding with HUD styles.

---

## ADR-007: Tailwind CSS v4 CSS-First Configuration (`@theme`)

- **Date**: 2026-12-22 | **Status**: Accepted
- **Context**: Tailwind CSS `v4.3.x` replaces `tailwind.config.js` with CSS-first `@theme` tokens and the Rust Oxide engine.
- **Decision**: Define all design tokens directly in `apps/web/src/index.css` via `@import "tailwindcss";` and `@theme { ... }` alongside raw CSS custom properties for non-Tailwind consumers and 3D shader/canvas reads.

---

## ADR-008: Sub-Level UI Hierarchy & Dual Live Brain Gateway

- **Date**: 2026-12-23 | **Status**: Accepted
- **Context**: Running two voice-speaking AI providers directly in the browser risks API key exposure and competing audio output. Users need progressive depth from a calm 3D core to deep diagnostics.
- **Decision**: Split `#main-hud` into **Level 0** (Surface 3D Core + voice/clap dock), **Level 1** (Spatial drawers: `Brain`, `REA`, `Memory`, `Stream`, `Sublevel`), and **Level 2** (`System` drawer with masked env booleans, MCP status, and 5-role routing toggles). Route **Gemini Live** through server-side ephemeral token minting (`POST /api/live/gemini-token`) and **ChatGPT/OpenAI** strictly server-side (`POST /api/brain/chatgpt`) as a silent secondary tool via `BrainRouter` (`apps/web/src/brain/`), with automatic mock-replay fallback when keys are absent.
