# Persistent Project Memory — Project J.A.R.V.I.S.

> Durable source of truth for architectural facts, constraints, skill paths, and current build state. Update this file whenever a lasting decision, integration, or milestone completes (see `WORKFLOWS.md`).

---

## 1. Identity & Core Truths

- **Project Root**: `C:\Users\DELL\.gemini\antigravity\scratch\jarvis`
- **Monorepo Layout**: npm workspaces → `packages/shared`, `apps/api`, `apps/web`
- **Core Persona Trigger**: `"Hi J.A.R.V.I.S."` → `"Hi sir"` (case-insensitive wake phrase, TTS + ARIA live region)
- **Visual Direction**: _Orbital Obsidian Hologram_ — `#030711` base, `#00E5FF` Arc cyan, `#FFB020` Stark amber, `Oxanium` display + `IBM Plex Mono` UI/body (max 2 typefaces).
- **Auth Token Storage**: Strictly `httpOnly; SameSite=Lax` signed cookie (`Secure` in prod). NEVER `localStorage` or `sessionStorage`.

## 2. External Repositories & Integrations

- **Reverse Engineer Anything (`morluto/rea`)**:
  - Repo URL: `https://github.com/morluto/rea`
  - npm package: `rea-agents`
  - User-provided host setup command: `npx rea-agents@latest setup --client antigravity`
  - Static JS/Electron CLI command: `npx -y rea-agents@latest analyze-javascript-application <absPath> --json`
  - Project MCP Contract: `jarvis/.mcp.json`
  - Runtime Adapter: `apps/api/src/adapters/rea/` (`mock` default; `cli` when `REA_MODE=cli` + `REA_ALLOWED_ROOTS` configured).

## 3. Ingested & Scoped Skills (`jarvis/.skills/`)

| Skill             | Path                                             | Status                               | Purpose                                                               |
| :---------------- | :----------------------------------------------- | :----------------------------------- | :-------------------------------------------------------------------- |
| `frontend-design` | `.skills/frontend-design/SKILL.md`               | **Ingested**                         | Anti-slop distinctive UI direction, typography, atmosphere, motion    |
| `ui-ux-design`    | `.skills/ui-ux-design/SKILL.md` + `references/*` | **Ingested**                         | Design tokens, R3F 3D recipes, animations, a11y checklist, tech stack |
| `ponytail`        | `.skills/ponytail/SKILL.md`                      | **Scoped rule (CLI not installed)**  | YAGNI/minimalist senior-dev coding discipline                         |
| `rtk`             | `.skills/rtk/README.md`                          | **Scoped guide (CLI not installed)** | Rust Token Killer CLI output compression for AI agents                |

## 4. Environment Constraints (Updated 2026-12-23)

- **OS**: Windows 11 (`10.0.26300.0`)
- **Installed & Verified on Host**:
  - `node`: `v26.15.1` (`C:\Program Files\nodejs\node.exe`)
  - `npm`: `11.21.3` (note: use `npm.cmd` in PowerShell if execution policy blocks `npm.ps1`)
  - `git`: `2.56.1.windows.2` (`C:\Program Files\Git\cmd\git.exe`)
  - `python`: `3.15.3`, `pip`: `26.3`, `code`: `1.151.0`, `winget`, Chrome, Edge
  - `rea-agents`: `rea@7.2.0` (verified via `npx.cmd -y rea-agents@latest --help`; `.mcp.json` updated to `--mcp` flag)
- **Not Installed (Optional)**: `pnpm`/`yarn`/`bun`, `docker`, `rust`/`cargo`, `rtk` (guide at `.skills/rtk/README.md`), `ponytail` global plugin (rule at `.skills/ponytail/SKILL.md`)

## 5. Active State Log

- **2026-12-22**: Phase 1 initialized. Extracted and ingested `frontend-design` and `ui-ux-design` skills. Authored all 9 core docs, `docs/REFERENCES.md`, `docs/AUDIT_MATRIX.md`, `.mcp.json`, full-stack scaffold (`shared` + `api` + `web`), auth cookie scaffolding, REA sandbox adapters, CI workflow, and unit/component tests.
- **2026-12-23**: Installed Node.js LTS (`v26.15.1`) and Git (`2.56.1.windows.2`). Aligned `eslint` to `^9.23.0`. Added Web Audio Double-Clap wake detector (`clap-detector.ts`), persistent `KnowledgeStore` + `Data` feeder panel (auto-loading 5 core docs), and ThreeUI `<SublevelStudioLandingPage />` frame (`public/landing-pages/sublevel-studio.html`).
- **2026-12-23 (Sub-Level & Dual Live Brain)**: Refactored `#main-hud` into **Level 0 Surface Core HUD**, **Level 1 Spatial Drawers** (`Brain`, `REA`, `Memory`, `Stream`, `Sublevel`), and **Level 2 Deep System Drawer** (masked booleans `hasGeminiKey`, `hasOpenAiKey`, `hasAuthSecret`, `hasSandboxPath`, MCP status, 5-role toggles). Added Dual Live Brain backend gateway (`GET /api/brain/health`, auth-gated `POST /api/live/gemini-token`, auth-gated `POST /api/brain/chatgpt`, `GET /api/system/memory`) and frontend `src/brain/` adapters (`GeminiLiveAdapter`, `ChatGptToolAdapter`, `BrainRouter`) driving `idle | listening | thinking | speaking | interrupted | tool_running`.
- **GitHub Repository**: `https://github.com/Mackennna794/jarvis` (`main` pushed & tracked)
- **Live Frontend URL (GitHub Pages)**: `https://mackennna794.github.io/jarvis/`
- **Next Pending Milestones**:
  1. Complete `rea-agents setup --client antigravity` (restart Antigravity after registration).
  2. Drop extracted UI website templates into `apps/web/src/components/templates/` and wire `registry.ts`.
  3. Set `REA_MODE=cli`, `REA_ALLOWED_ROOTS`, and `REA_BIN_PATH` to analyze authorized local targets.
  4. Wire live LLM provider API key in `apps/api/src/adapters/llm/`.
