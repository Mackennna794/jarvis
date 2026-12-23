# Phased Execution Roadmap — Project J.A.R.V.I.S.

## Overview

```mermaid
flowchart LR
    P1["Phase 1: Scaffold & Docs"] --> P2["Phase 2: 3D Hologram Shell"]
    P2 --> P3["Phase 3: Voice & Agent Core"]
    P3 --> P4["Phase 4: REA Integration"]
    P4 --> P5["Phase 5: Auth, CI/CD & Hardening"]
```

---

## Phase 1: Scaffold, Audits & Core Documentation (CURRENT — COMPLETE)

**Goal:** Establish a clean, governed, runnable full-stack workspace with verified references and ingested skills.

- [x] Create `jarvis/` monorepo structure (`packages/shared`, `apps/api`, `apps/web`).
- [x] Audit local environment, runtimes, plugins, MCP configs, and skills (`ponytail`, `rtk`).
- [x] Ingest `frontend-design` and `ui-ux-design` skill packages into `jarvis/.skills/`.
- [x] Author all 9 core governance docs (`PRD.md`, `ARCHITECTURE.md`, `RULES.md`, `PHASES.md`, `DESIGN.md`, `AGENTS.md`, `MEMORY.md`, `DECISIONS.md`, `WORKFLOWS.md`).
- [x] Create `docs/REFERENCES.md` and `docs/AUDIT_MATRIX.md`.
- [x] Configure `.mcp.json` for `morluto/rea` (`rea-agents`).
- [ ] **Local Host Prerequisite:** Install Node.js LTS (`>= 22.13`) and Git, then run `npm install && npm run verify`.

---

## Phase 2: 3D Hologram Shell & Design System

**Goal:** Deliver the signature Tony Stark / Antigravity 3D visual experience and template drop-in architecture.

- [x] CSS design tokens (`apps/web/src/index.css`) with Tailwind v4 `@theme`, `Oxanium` + `IBM Plex Mono`, subtle scanlines/CRT flicker, and `prefers-reduced-motion` gates.
- [x] R3F 9 scene: `ArcCore` (custom GLSL Fresnel/scanline/voice-reactive shader), `HologramRings`, `ParticleField`, `SpatialPanels`, `EffectComposer` (Bloom + ChromaticAberration).
- [x] Graceful `ErrorBoundary` + `WebGLFallback` 2D SVG holographic core.
- [x] Typed `TemplateSlot` + `registry.ts` for drop-in extracted UI website templates.
- [ ] Drop in user's extracted UI templates into `apps/web/src/components/templates/`.
- [ ] Tune shader uniforms, bloom intensity, and lighting on real GPU hardware at 60fps across `320px`–`2560px`.
- [ ] Run Lighthouse & `@axe-core/playwright` visual/a11y audit.

---

## Phase 3: Voice & J.A.R.V.I.S. Agent Core

**Goal:** Seamless real-time voice loop (`"Hi J.A.R.V.I.S."` → `"Hi sir"`) backed by streaming AI orchestration.

- [x] `VoiceEngine` wrapping Web Speech API STT + TTS + Web Audio `AnalyserNode`.
- [x] Zero-re-render 60fps audio RMS bus (`audio-level.ts`) driving 3D core and waveform visualizer.
- [x] `JarvisLlmAdapter` interface + `PersonaAdapter` with intent routing and SSE streaming (`/api/assistant/stream`).
- [ ] Wire live LLM provider (Gemini / OpenAI / Anthropic / local Ollama) behind `JarvisLlmAdapter`.
- [ ] Optional: add ElevenLabs / neural British TTS voice adapter for ultra-authentic J.A.R.V.I.S. voice synthesis.
- [ ] Optional: add WASM/WebWorker local wake-word engine (e.g., Porcupine/OpenWakeWord) for browsers without continuous Web Speech API.

---

## Phase 4: Reverse-Engineering Integration (`morluto/rea`)

**Goal:** Turn J.A.R.V.I.S. into a full spatial reverse-engineering cockpit.

- [x] `ReaAdapter` interface, `sandbox.ts` allowlist & symlink escape guard, `MockReaAdapter`, and safe `CliReaAdapter` (`execFile`, zero shell).
- [x] `ReaWorkbenchPanel` HUD displaying modules, routes, IPC channels, limitations, and unknowns.
- [x] `.mcp.json` registration contract for `rea-agents`.
- [ ] Run `npx rea-agents@latest setup --client antigravity` on host machine (outside analyzed repos).
- [ ] Set `REA_MODE=cli` and configure `REA_ALLOWED_ROOTS` pointing strictly to authorized sample directories.
- [ ] Connect optional native analyzers (Ghidra / JADX / Hopper / IDA) for binary & APK workflows.
- [ ] Render interactive 3D module/IPC dependency graph inside `SpatialPanels`.

---

## Phase 5: Auth, CI/CD & Production Hardening

**Goal:** Harden security, observability, performance, and deployment pipelines.

- [x] `httpOnly` `SameSite=Lax` signed session cookie middleware, CSRF origin check, OWASP headers, rate limiter, structured logger, `/api/health`.
- [x] GitHub Actions CI workflow (`.github/workflows/ci.yml`): lint, format, typecheck, test, build, dependency audit.
- [ ] Upgrade auth backend to `better-auth` (passkeys/MFA/OAuth) or Clerk/OIDC provider for multi-user deployment.
- [ ] Swap in-memory rate limiter & session store to Redis/Upstash for multi-instance horizontal scaling.
- [ ] Add Playwright E2E + `@axe-core/playwright` accessibility gate in CI.
- [ ] Configure containerization (multi-stage non-root Dockerfile), Sentry error tracking, and production hosting (Vercel/Cloudflare + Fly.io/Render).
