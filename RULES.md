# Project Rules & Quality Gates — Project J.A.R.V.I.S.

These rules are **non-negotiable** for human contributors and AI agents working inside `jarvis/`.

---

## 1. Repository & Naming Conventions

- **Root Containment**: All project files, configs, skills, docs, tests, and source code MUST live inside `jarvis/`.
- **Files & Folders**:
  - React components: `PascalCase.tsx` (e.g., `ArcCore.tsx`, `VoiceControlBar.tsx`).
  - Hooks, services, stores, utils, API modules: `kebab-case.ts` (e.g., `voice-engine.ts`, `jarvis-store.ts`).
  - Zod schemas & types: `PascalCase` types, `camelCase` schema instances with `Schema` suffix (e.g., `ReaAnalyzeRequestSchema`).
  - CSS design tokens: `--jarvis-<category>-<role>` or Tailwind v4 `@theme` vars.
- **Imports**: Prefer package imports (`@jarvis/shared`) across workspace boundaries; never deep-import into another package's internal files.

---

## 2. Git & Branching Strategy

- **Protected Branch**: `main` — always green (lint, typecheck, test, build, security audit pass).
- **Feature Branches**: `feat/<scope>`, `fix/<scope>`, `docs/<scope>`, `chore/<scope>`, `sec/<scope>`.
- **Conventional Commits**:
  - `feat(web): add voice-reactive arc core shader`
  - `fix(api): reject symlink traversal in rea sandbox`
  - `docs(arch): record ADR-003 auth cookie decision`
  - `test(rea): cover allowlist escape edge cases`
- **Pull Requests**: Squash-merge only after CI passes and `AGENTS.md` handoff checklist is satisfied.

---

## 3. SOLID Architecture Rules

1. **Single Responsibility (SRP)**: 3D rendering (`scene/`), voice I/O (`services/`), UI overlays (`hud/`), state (`stores/`), API adapters (`adapters/`), and validation (`shared/`) never mix concerns.
2. **Open/Closed (OCP)**: New extracted UI templates register via `templates/registry.ts`; new REA analyzers implement `ReaAdapter` without editing route handlers.
3. **Liskov Substitution (LSP)**: `MockReaAdapter` and `CliReaAdapter` must honor identical input validation, error codes, and return shapes.
4. **Interface Segregation (ISP)**: Components subscribe only to narrow Zustand slices and receive minimal props.
5. **Dependency Inversion (DIP)**: Routes depend on `ReaAdapter` / `JarvisLlmAdapter` interfaces, never concrete CLI or SDK calls.

---

## 4. OWASP Security Rules

- **Zero hardcoded secrets**: All credentials, signing keys, and API keys come from `.env` (gitignored), documented in `.env.example`, and validated via Zod at startup.
- **No `localStorage` / `sessionStorage` auth tokens**: Session tokens live strictly in `httpOnly`, `SameSite=Lax` (`Secure` in prod) cookies.
- **No `dangerouslySetInnerHTML`, `eval`, `new Function`, or `shell: true` subprocess calls**.
- **Strict Input Validation**: Every API body, query param, and env var passes through a Zod schema before use.
- **Sandboxed REA Execution**: Only paths resolving inside `REA_ALLOWED_ROOTS` after `fs.realpath()` may be passed to `rea-agents`.
- **Lawful Authorization**: Only inspect software/targets you own or have explicit permission to reverse-engineer.

---

## 5. Accessibility (WCAG 2.1 AA) Rules (from `ui-ux-design/references/a11y-checklist.md`)

1. Never `outline: none` without a visible high-contrast focus replacement.
2. Never rely on color alone for status/error — always pair with icon + text.
3. Always honor `prefers-reduced-motion` (and provide a manual HUD toggle). No flashing > 3 Hz.
4. Never `<div onClick>` when `<button>` or `<a>` is correct.
5. Never placeholder-only form labels — always pair `<label htmlFor>`.
6. Always dispose Three.js geometries, materials, and textures on unmount.
7. Never fixed pixel widths on page/panel containers — use fluid widths + `max-width`.
8. Minimum viewport width supported: `320px` without horizontal overflow.
9. Maximum **2 typefaces** (`Oxanium` display + `IBM Plex Mono` UI/body/telemetry).
10. One dominant primary CTA per view; touch targets ≥ `44×44px`.

---

## 6. Ponytail Minimalism Rule

Before adding any abstraction, helper, or dependency:

1. Does this need to exist? (YAGNI)
2. Does it already exist in `packages/shared` or this repo?
3. Does the native Web / Node / standard library already do it?
4. Keep code concise **without** cutting validation, error handling, security, or accessibility.

---

## 7. Quality Gates (CI & Local)

Every PR must pass:

- `npm run lint` (ESLint v10, zero warnings on CI)
- `npm run format:check` (Prettier v3)
- `npm run typecheck` (strict TypeScript across all workspaces)
- `npm test` (Vitest unit & component tests)
- `npm run build` (production builds for `shared`, `api`, `web`)
- `npm run security:audit` (dependency vulnerability scan)
