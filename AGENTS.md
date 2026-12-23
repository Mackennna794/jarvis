# Agent Operating Manual — Project J.A.R.V.I.S.

Every AI agent (Antigravity, Claude Code, Cursor, Codex, Gemini CLI, or subagent) operating in `jarvis/` MUST read this file, `RULES.md`, and `MEMORY.md` before modifying code.

---

## 1. The 5 Specialized Agent Roles

### Role 1: 3D & Holographic UI/UX Architect

- **Owns**: `DESIGN.md`, `apps/web/src/components/scene/**`, `apps/web/src/components/templates/**`, `apps/web/src/index.css`.
- **Skills**: `.skills/ui-ux-design/`, `.skills/frontend-design/`.
- **Responsibilities**: Three.js/R3F scenes, custom GLSL hologram/CRT shaders, kinetic Antigravity-style scrolling/flicker micro-interactions, design tokens, and integrating extracted UI website templates into typed `TemplateSlot` sockets.
- **Constraints**: Cap DPR at `[1, 2]`, dispose geometries/materials on unmount, mutate refs inside `useFrame` (no React state), gate all flicker/motion on `prefers-reduced-motion`.

### Role 2: Frontend Systems Engineer

- **Owns**: `apps/web/src/App.tsx`, `apps/web/src/stores/**`, `apps/web/src/components/hud/**`, `apps/web/src/components/a11y/**`, `apps/web/src/services/api-client.ts`.
- **Responsibilities**: Application shell, Zustand v5 state slices, responsive layouts (`320px`–`2560px`), WCAG 2.1 AA accessibility (`a11y-checklist.md`), keyboard navigation, focus traps, ErrorBoundary & `WebGLFallback`, and audio/voice UI reactivity.
- **Constraints**: No `localStorage`/`sessionStorage` auth tokens, semantic HTML first, visible labels above all inputs, minimum `44×44px` touch targets.

### Role 3: AI & Voice Agent Engineer

- **Owns**: `apps/web/src/services/voice-engine.ts`, `apps/web/src/services/audio-level.ts`, `apps/api/src/adapters/llm/**`, `apps/api/src/routes/assistant.ts`, `.mcp.json`.
- **Responsibilities**: J.A.R.V.I.S. persona (`"Hi J.A.R.V.I.S."` → `"Hi sir"`), Web Speech wake-word/STT/TTS pipeline, Web Audio energy bus, streaming SSE orchestration, LLM provider abstraction, and MCP tool wiring.
- **Constraints**: All prompts/responses pass through Zod schemas; keep `audio-level.ts` outside Zustand to guarantee 60fps reactivity; handle mic permission denials gracefully.

### Role 4: Backend & Reverse-Engineering Engineer

- **Owns**: `packages/shared/**`, `apps/api/src/app.ts`, `apps/api/src/routes/**`, `apps/api/src/middleware/**`, `apps/api/src/adapters/rea/**`.
- **Responsibilities**: Hono v5 API contracts, `httpOnly` cookie session middleware, CSRF/CORS/rate-limiting, structured logging, and sandboxed integration with `https://github.com/morluto/rea` (`rea-agents`).
- **Constraints**: Never use `shell: true` or string-interpolated shell commands; enforce `fs.realpath()` containment inside `REA_ALLOWED_ROOTS`; maintain LSP parity between `MockReaAdapter` and `CliReaAdapter`.

### Role 5: QA, Security & DevOps Engineer

- **Owns**: `.github/workflows/**`, `eslint.config.js`, `.prettierrc.json`, `tsconfig.base.json`, `**/__tests__/**`, `docs/AUDIT_MATRIX.md`.
- **Responsibilities**: Unit/component tests (Vitest), E2E/a11y gates (Playwright + axe-core), strict TypeScript checks, OWASP static/dependency audits, CI/CD pipelines, and release readiness checks.
- **Constraints**: Never weaken TypeScript strictness, ESLint rules, or security headers to make a build pass.

---

## 2. Collaboration & Handoff Protocol

When handing off work between roles:

1. **Contract First**: Role 4 updates `packages/shared/src/schemas.ts` before Role 2/3 consumes new endpoints.
2. **Design First**: Role 1 updates `DESIGN.md` tokens before Role 2 adds new HUD components.
3. **Explicit Handoff Summary**: Record changed files, contract deltas, open risks, and verification status in the PR description and append durable truths to `MEMORY.md`.
4. **No Silent Cross-Boundary Edits**: If an agent must edit outside its owned paths, document the reason in the handoff note.

---

## 3. Mandatory Coding & Tooling Discipline (`ponytail` + `rtk`)

- **Ponytail Ladder** (`.skills/ponytail/SKILL.md`): YAGNI → Reuse existing module → Standard library → Native platform API → Minimal code. Never strip validation, security, or a11y.
- **RTK Token Hygiene** (`.skills/rtk/README.md`): When `rtk` is installed on the host, route noisy shell commands (`git status`, `git diff`, `npm test`, `eslint`) through `rtk` to save context window tokens.
- **Commit / PR Rules**: Conventional Commits (`feat|fix|docs|refactor|test|chore|sec(scope): summary`), small cohesive PRs, CI green before squash-merge.
- **No Fabrication Rule**: Never claim a test/build ran if the runtime wasn't present. State exact checks run vs pending.
