# Architecture Specification — Project J.A.R.V.I.S.

## 1. High-Level System Architecture

```mermaid
flowchart LR
    User["User (Voice / Keyboard / Pointer)"]
    subgraph Web["apps/web (React 19 + Vite 8 + R3F 9)"]
        Voice["VoiceEngine (Web Speech + Web Audio)"]
        AudioRef["audio-level.ts (60fps ref bus)"]
        Store["useJarvisStore (Zustand v5)"]
        R3F["JarvisCanvas (ArcCore, Rings, Shaders)"]
        HUD["HudOverlay (A11y, Telemetry, REA Panel)"]
        Slots["TemplateSlot Registry"]
        Client["api-client.ts (credentials: include)"]
    end

    subgraph Shared["packages/shared"]
        Schemas["Zod v4 Contracts & Types"]
    end

    subgraph API["apps/api (Hono v5)"]
        Sec["Security Headers / CORS / Rate Limit / Logger"]
        Auth["Auth Middleware (httpOnly Cookie / Session)"]
        Assist["/api/assistant (command + SSE stream)"]
        ReaRoute["/api/rea (capabilities + analyze)"]
        LLM["JarvisLlmAdapter (Persona + Intent Router)"]
        REA["ReaAdapter (CLI Sandbox / Mock)"]
    end

    subgraph External["Local Authorized Tooling & MCP"]
        ReaCLI["rea-agents (github.com/morluto/rea)"]
        Providers["Ghidra / JADX / Hopper / IDA (Optional)"]
    end

    User --> Voice
    User --> HUD
    Voice --> AudioRef
    Voice --> Store
    AudioRef --> R3F
    Store --> R3F
    Store --> HUD
    Slots --> HUD
    HUD --> Client
    Client -->|"HTTP / SSE + Cookie"| Sec
    Sec --> Auth
    Auth --> Assist
    Auth --> ReaRoute
    Assist --> LLM
    ReaRoute --> REA
    REA -->|"execFile (no shell, allowlisted path)"| ReaCLI
    ReaCLI --> Providers
    Schemas -.-> Web
    Schemas -.-> API
```

---

## 2. Monorepo Structure (npm Workspaces)

```text
jarvis/
├── packages/shared/   # Single source of truth: Zod v4 schemas, DTOs, constants
├── apps/api/          # Hono v5 API server, auth middleware, LLM & REA adapters
├── apps/web/          # React 19 + Vite 8 + Tailwind v4 + R3F 9 spatial frontend
├── docs/              # REFERENCES.md (verified versions/URLs), AUDIT_MATRIX.md
├── .skills/           # frontend-design, ui-ux-design, ponytail, rtk
├── .github/workflows/ # CI quality gates (lint, typecheck, test, build, audit)
└── .mcp.json          # Project-level MCP server contract (rea-agents)
```

---

## 3. Core Subsystems

### 3.1 Frontend 3D Rendering Engine (`apps/web/src/components/scene/`)

- **Stack**: Three.js `r188`, `@react-three/fiber` `v9`, `@react-three/drei` `v10`, `@react-three/postprocessing` `v3`.
- **ArcCore**: Custom `shaderMaterial` GLSL shader combining Fresnel edge glow, radial harmonic scanlines, subtle CRT flicker (gated by `uReducedMotion`), and voice-reactive displacement driven by `uAudioLevel`.
- **HologramRings**: Concentric kinetic rings rotating via delta-timed `useFrame` mutations (no React state updates per frame).
- **ParticleField**: 2,500–5,000 points rendered in a single `BufferGeometry` draw call with proper unmount disposal.
- **SpatialPanels**: Drei `ScrollControls`-linked depth rig presenting holographic status cards in 3D space.
- **Post-Processing**: Selective `Bloom` (`luminanceThreshold={0.85}`) and ultra-subtle `ChromaticAberration` disabled automatically in reduced-motion mode.
- **Resilience**: `ErrorBoundary` + WebGL context loss listener (`webglcontextlost`) seamlessly swap to `WebGLFallback` (accessible 2D SVG Arc Core).

### 3.2 Voice & Audio Pipeline (`apps/web/src/services/`)

- **Wake-Word & STT**: Browser `SpeechRecognition` / `webkitSpeechRecognition` wrapped behind `VoiceEngine` (Dependency Inversion: mockable/swappable with Whisper/WebRTC later).
- **Wake Detection**: Case-insensitive match against configurable phrase (`"hi jarvis"`, `"hey jarvis"`, `"jarvis"`).
- **Response Loop**: Immediate state transition to `greeting`, speaks **`"Hi sir"`** via `SpeechSynthesisUtterance` (or silent text/ARIA live announcement if muted), then opens command listening window.
- **Audio Reactivity**: Web Audio `AnalyserNode` computes normalized RMS energy into `audio-level.ts` mutable object so `useFrame` and waveform canvas read at 60fps with zero GC churn or React re-renders.

### 3.3 State Management

- **Zustand v5** (`jarvis-store.ts`) manages UI/session state: `assistantState`, `transcript`, `messages`, `activePanels`, `reducedMotion`, `authStatus`, `reaJobs`, and `telemetry`.
- Transient high-frequency data (audio RMS, mouse NDC coordinates) stays in plain mutable refs outside Zustand subscriptions.

### 3.4 Agent & LLM Orchestration Layer (`apps/api/src/adapters/llm/`)

- Interface: `JarvisLlmAdapter` (`respond(command, context) -> AsyncIterable<AssistantChunk> | AssistantResponse`).
- Default implementation: `PersonaAdapter` with J.A.R.V.I.S. persona (`"Hi sir"`), deterministic command intent classification (`greeting`, `telemetry`, `rea-help`, `panel-control`, `general`), and ready-to-wire extension point for Gemini / OpenAI / Anthropic / local LLM providers via server-only env vars.
- Transport: `POST /api/assistant/command` (request/response) and `GET /api/assistant/stream` (SSE real-time streaming tokens).

### 3.5 Reverse-Engineering Adapter (`apps/api/src/adapters/rea/`)

Integrating **`https://github.com/morluto/rea`** (`rea-agents`):

- **Interface (`ReaAdapter`)**:
  - `getCapabilities()` → reports active mode (`cli` vs `mock`), allowed roots, and supported analyzers.
  - `analyze(request)` → returns normalized `ReaAnalysisResult` containing `evidence`, `modules`, `routes`, `ipcChannels`, `limitations`, and `unknowns`.
- **Security Sandbox (`sandbox.ts`)**:
  1. Resolves target path against `REA_ALLOWED_ROOTS` (defaults to empty / `./samples` only).
  2. Rejects null bytes, URL-encoded traversal, UNC paths, and `..` escapes.
  3. Verifies `fs.realpath()` stays strictly inside an allowlisted root (blocks symlink escapes).
  4. Never invokes a shell (`execFile` with explicit arg array only, hard timeout, max buffer cap).
- **Modes**:
  - `mock` (default in dev when `rea-agents` isn't installed): deterministic structured payload matching the exact `morluto/rea` evidence schema.
  - `cli`: invokes `rea-agents analyze-javascript-application <absPath> --json` safely via `execFile` when `REA_MODE=cli` and Node + `rea-agents` are configured.

### 3.6 Auth & Session Architecture

- Token storage rule (from `ui-ux-design` skill): **NEVER `localStorage` or `sessionStorage` for auth tokens.**
- API issues `HttpOnly; SameSite=Lax; Path=/` (plus `Secure` in production) HMAC-SHA256 signed session cookies using `SESSION_SECRET` (validated server-side via Zod, never hardcoded).
- State-changing requests verify `Origin` matches `ALLOWED_ORIGINS` (CSRF defense).
- Ready to swap into `better-auth` (`v1.7.x`) or Clerk/OIDC in Phase 5 via the same `AuthMiddleware` contract.

---

## 4. API Contracts (All Validated via `packages/shared` Zod v4)

| Method   | Path                           | Auth      | Purpose                                                                                                    |
| :------- | :----------------------------- | :-------- | :--------------------------------------------------------------------------------------------------------- |
| `GET`    | `/api/health`                  | Public    | Liveness & readiness probe (version, REA mode, uptime)                                                     |
| `POST`   | `/api/auth/login`              | Public    | Validates passkey/credentials against env-configured hash, sets `httpOnly` cookie                          |
| `POST`   | `/api/auth/logout`             | Cookie    | Clears session cookie                                                                                      |
| `GET`    | `/api/auth/session`            | Public    | Returns `{ authenticated, user }` without exposing secrets                                                 |
| `POST`   | `/api/assistant/command`       | Protected | Sends user command, returns structured J.A.R.V.I.S. reply + UI panel actions                               |
| `POST`   | `/api/assistant/stream`        | Protected | SSE token stream for low-latency holographic output                                                        |
| `GET`    | `/api/brain/health`            | Public    | Masked readiness booleans (`hasGeminiKey`, `hasOpenAiKey`, `hasAuthSecret`, `hasSandboxPath`) & MCP status |
| `POST`   | `/api/live/gemini-token`       | Protected | Mints short-lived ephemeral Gemini Live token (or mock-replay token when unset)                            |
| `POST`   | `/api/brain/chatgpt`           | Protected | Runs OpenAI server-side as a silent secondary reasoning/code tool (or mock-replay fallback)                |
| `GET`    | `/api/system/memory`           | Protected | Returns `MEMORY.md` content for the Level 1 Memory & Context drawer                                        |
| `GET`    | `/api/assistant/knowledge`     | Protected | Lists auto-loaded project docs & custom persistent knowledge entries                                       |
| `POST`   | `/api/assistant/knowledge`     | Protected | Feeds custom knowledge snippet into persistent store                                                       |
| `DELETE` | `/api/assistant/knowledge/:id` | Protected | Deletes a custom knowledge entry                                                                           |
| `GET`    | `/api/rea/capabilities`        | Protected | Reports REA adapter mode, supported target types, and allowed root labels                                  |
| `POST`   | `/api/rea/analyze`             | Protected | Runs allowlisted sandboxed analysis (`mock` or `cli`) and returns structured evidence                      |

---

## 5. Security & Production Controls

- **HTTP Headers**: `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: microphone=(self)`.
- **CORS**: Explicit allowlist via `ALLOWED_ORIGINS`; `credentials: true` only for listed origins.
- **Rate Limiting**: In-memory sliding window per IP on `/api/auth/*`, `/api/assistant/*`, and `/api/rea/*` (swappable to Redis in production).
- **Logging**: Structured JSON logs with `requestId`, method, path, status, latency, and redacted sensitive fields.
- **Error Handling**: Centralized Hono `onError` returning typed `{ error: { code, message, requestId } }` with zero stack trace leakage in production.

---

## 6. Verified Technical References

All pinned versions, compatibility notes, and official documentation links are maintained in [docs/REFERENCES.md](./docs/REFERENCES.md). Environment audit results are tracked in [docs/AUDIT_MATRIX.md](./docs/AUDIT_MATRIX.md).
