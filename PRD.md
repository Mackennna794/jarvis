# Product Requirements Document (PRD) — Project J.A.R.V.I.S.

| Field                | Value                                                                          |
| :------------------- | :----------------------------------------------------------------------------- |
| **Product**          | J.A.R.V.I.S. — Holographic 3D AI Assistant & Reverse-Engineering Workbench     |
| **Version**          | 1.0.0-alpha                                                                    |
| **Status**           | Approved for Phase 1 Scaffold                                                  |
| **Primary Stack**    | React 19 + Vite 8 + Tailwind CSS v4 + R3F 9 / Three.js r188 + Hono v5 + Zod v4 |
| **REA Integration**  | `https://github.com/morluto/rea` (`rea-agents` MCP/CLI)                        |
| **Design Blueprint** | `.skills/ui-ux-design/` + `.skills/frontend-design/`                           |

---

## 1. Product Vision

**J.A.R.V.I.S.** (Just A Rather Very Intelligent System) is a production-ready, spatial 3D holographic AI assistant and reverse-engineering workbench built for the modern web. Inspired by Tony Stark's laboratory HUD and the kinetic precision of the Antigravity interface—scrolling spatial controls, subtle CRT/scanline hologram flicker, reactive voice/audio waveforms, and live telemetry—it turns voice interaction and software analysis into an unmistakable, tactile workspace.

**Core Experience Promise:**

> User says **"Hi J.A.R.V.I.S."** → Assistant responds **"Hi sir"** within 300ms (perceived instant), locks into real-time listening mode, animates the 3D Arc Core and waveform reactively, and spawns interactive 3D holographic panels containing telemetry, insights, and sandboxed reverse-engineering evidence.

---

## 2. Target Audience & Personas

1. **Solo Builder / Security Researcher ("Sir")** — Needs a fast, keyboard- and voice-accessible spatial cockpit to inspect authorized JS/Electron apps, binaries, and architecture graphs without juggling 12 terminal tabs.
2. **UI/Design Integrator** — Drops extracted website UI templates into typed `TemplateSlot` sockets inside the holographic workspace without touching 3D scene plumbing.
3. **AI Coding Agent Collaborator** — Operates inside the repo following `AGENTS.md`, `RULES.md`, `MEMORY.md`, and `.mcp.json`, using `ponytail` minimalism, `rtk` token compression, and `rea-agents` MCP tools.

---

## 3. Core User Journeys

### Journey A: Voice Wake-Word → Hologram Response

1. User opens J.A.R.V.I.S. (passes optional Auth Gate or enters demo session).
2. The 3D Arc Core renders with smooth staggered reveal; telemetry rail boots cleanly.
3. User clicks **Activate Voice** (required by browser autoplay/mic policy) or presses `V` (keyboard shortcut).
4. User speaks **"Hi J.A.R.V.I.S."** (or uses the quick-trigger button / text command bar).
5. Voice engine detects wake phrase → sets store state to `greeting` → speaks **"Hi sir"** via Web Speech synthesis (or configured TTS backend) → switches to `listening`.
6. Audio energy drives the 3D Arc Core shader uniform (`uAudioLevel`) and 2D HUD waveform at 60fps via transient refs (zero React re-render storm).
7. Spoken command routes to `POST /api/assistant/command` (or SSE `/api/assistant/stream`) and spawns/updates a spatial panel.

### Journey B: Reverse-Engineering Workbench (`morluto/rea`)

1. User switches to or summons the **REA Workbench** holographic panel.
2. User enters a target path inside the configured **allowlist root** (e.g., `./samples/demo-app`) or selects an analysis preset (`javascript-app`, `electron-asar`, `binary-metadata`).
3. Backend validates path traversal, symlink escape, and allowlist boundaries before invoking the `ReaAdapter` (`cli-adapter` running `rea-agents` via `execFile` with no shell, or `mock-adapter` when REA/Node tools are unavailable).
4. Structured JSON evidence (modules, imports, IPC channels, routes, limitations, unknowns) streams back and renders inside interactive holographic cards + 3D spatial node rings.

### Journey C: Extracted UI Template Injection

1. Designer extracts a web UI section/template (e.g., landing telemetry card, graph inspector, command console).
2. Developer drops it into `apps/web/src/components/templates/` and registers it in `registry.ts` against the typed `TemplateSlotId`.
3. J.A.R.V.I.S. renders the template inside the spatial HUD frame automatically inheriting design tokens, error boundaries, and reduced-motion rules.

### Journey D: Reduced-Motion / No-WebGL Accessibility Flow

1. User has `prefers-reduced-motion: reduce` enabled (or clicks **Calm Mode** in the HUD).
2. All CRT flickering, scanline drift, camera auto-rotation, and pulse shaders gracefully settle to static high-contrast clarity.
3. If WebGL context fails or is unavailable, `WebGLFallback` displays an accessible 2D holographic SVG Arc Core with full voice, telemetry, and REA workbench parity.

---

## 4. Functional Requirements

| ID    | Requirement                                                                                                                      | Priority | Phase     |
| :---- | :------------------------------------------------------------------------------------------------------------------------------- | :------- | :-------- |
| FR-01 | Wake-word detection (`"hi jarvis"`) & immediate `"Hi sir"` greeting via Web Speech API with text/button fallback                 | P0       | Phase 3   |
| FR-02 | Real-time microphone audio analyser driving 3D Arc Core & HUD waveform                                                           | P0       | Phase 2–3 |
| FR-03 | R3F 3D scene with custom GLSL hologram shader, kinetic rings, particle field, Bloom/ChromaticAberration, and scroll-linked depth | P0       | Phase 2   |
| FR-04 | Subtle CRT/hologram flickering & scanlines strictly ≤ 3 Hz and fully gated by `prefers-reduced-motion`                           | P0       | Phase 2   |
| FR-05 | Typed `TemplateSlot` registry for seamless drop-in of extracted UI templates                                                     | P0       | Phase 2   |
| FR-06 | Sandboxed `ReaAdapter` interface integrating `morluto/rea` (`rea-agents`) with mock fallback and strict allowlist enforcement    | P0       | Phase 4   |
| FR-07 | Auth scaffolding using `httpOnly`, `SameSite=Lax` cookies, protected API routes, and zero `localStorage` tokens                  | P0       | Phase 5   |
| FR-08 | Server-Sent Events (`/api/assistant/stream`) for streaming AI assistant responses                                                | P1       | Phase 3   |
| FR-09 | Error boundaries, WebGL context loss fallback, structured request logging, and `/api/health` readiness endpoint                  | P0       | Phase 1–5 |
| FR-10 | Project-level `.mcp.json` configuring `rea-agents` and documenting `ponytail` & `rtk` workflow tooling                           | P0       | Phase 1   |

---

## 5. Non-Functional Requirements

- **Performance**: Web Vitals targets — LCP < 2.5s, INP < 200ms, CLS < 0.1, TTFB < 800ms; 3D DPR capped at `[1, 2]`; zero per-frame React state updates (`useFrame` mutates refs only).
- **Accessibility**: WCAG 2.1 AA minimum — 4.5:1 normal text contrast, 3:1 large text/UI contrast, 44×44px minimum touch targets, full keyboard operability, visible focus rings, ARIA live regions for voice status/transcripts, `prefers-reduced-motion` compliance.
- **Security (OWASP Top 10)**: Strict Zod input validation, CSP/security headers, CSRF origin check on state-changing routes, rate limiting, no `dangerouslySetInnerHTML`, no `shell: true` subprocess calls, strict path sandboxing on REA targets, env secret isolation.
- **Maintainability**: Strict TypeScript (`strict: true`, `noUncheckedIndexedAccess: true`), SOLID boundaries, ESLint v10 + Prettier v3, Vitest unit/component tests, GitHub Actions CI.
- **Lawful Use Boundary**: REA integration is strictly for authorized inspection, debugging, interoperability, and security research on software owned by or explicitly authorized for the user.

---

## 6. Sub-Level UI & Dual Live Brain Architecture (`#main-hud`)

- **Level 0 — Surface Core HUD**: Full-screen glowing 3D Arc Core reacting in real time to `idle | listening | greeting | thinking | speaking | interrupted | tool_running | error`, with Voice Wake, Double-Clap Wake (`ClapDetector`), and Calm Mode fallback.
- **Level 1 — Sub-Level Spatial Drawers**: On-demand holographic drawers for `Brain` (Live Brain selector + transcript + 2nd opinion), `REA` (sandboxed Workbench), `Memory` (`MEMORY.md` viewer + Data Feeder), `Stream` (live tool-call latency telemetry), and `Sublevel` (exact ThreeUI `<SublevelStudioLandingPage />` slot).
- **Level 2 — Deep System Drawer**: Masked readiness booleans (`hasGeminiKey`, `hasOpenAiKey`, `hasAuthSecret`, `hasSandboxPath`), MCP server status (`rea`, `ponytail`, `rtk`), and 5-role sub-agent routing toggles.

---

## 7. Out of Scope (v1.0)

- Always-on background OS-level hotword daemon outside the browser tab.
- Arbitrary unauthenticated upload or execution of untrusted native binaries on the server.
- Multi-tenant billing / SaaS organization management.
- Storing raw microphone audio on disk by default (ephemeral in-browser processing only).
