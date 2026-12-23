# Environment, Repository, Tool & Skill Audit Matrix

> Audited on **2026-12-22** on **Windows 11 (`10.0.26300.0`)**.

## 1. Runtime & CLI Capability Matrix

| Tool / Runtime                 | Status        | Location / Version                                                                | Notes                                                        |
| :----------------------------- | :------------ | :-------------------------------------------------------------------------------- | :----------------------------------------------------------- |
| `python`                       | **Available** | `C:\Users\DELL\AppData\Local\Programs\Python\Python315\python.exe` (`3.15.3`)     | Used for local structural/security validation                |
| `pip`                          | **Available** | `pip 26.3`                                                                        | Only `pip` installed in site-packages                        |
| `code` (VS Code)               | **Available** | `C:\Users\DELL\AppData\Local\Programs\Microsoft VS Code\bin\code.cmd` (`1.151.0`) | Ready for workspace editing                                  |
| `winget`                       | **Available** | `WindowsApps\winget.exe`                                                          | Use to install Node.js LTS & Git                             |
| Google Chrome                  | **Available** | `C:\Program Files\Google\Chrome\Application\chrome.exe`                           | Supports WebGL + Web Speech API                              |
| Microsoft Edge                 | **Available** | `C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe`                    | Supports WebGL + Web Speech API                              |
| `node` / `npm` / `npx`         | **Missing**   | Not on PATH or `C:\Program Files\nodejs`                                          | Required for `npm install`, Vite, Vitest, Hono, `rea-agents` |
| `pnpm` / `yarn` / `bun`        | **Missing**   | Not installed                                                                     | Using npm workspaces for lowest setup friction               |
| `git` / `gh`                   | **Missing**   | Not on PATH or `C:\Program Files\Git`                                             | Install via `winget install Git.Git`                         |
| `docker`                       | **Missing**   | Not installed                                                                     | Needed only for containerized prod builds                    |
| `go` / `rust` / `cargo` / `uv` | **Missing**   | Not installed                                                                     | `cargo` optional if building `rtk` from source               |
| `rtk`                          | **Missing**   | Not installed                                                                     | Scoped guide added at `.skills/rtk/README.md`                |
| `ponytail`                     | **Missing**   | Not installed as global plugin                                                    | Scoped rule added at `.skills/ponytail/SKILL.md`             |

## 2. Active Antigravity Plugins

| Plugin                                   | Status    | Notes                                                               |
| :--------------------------------------- | :-------- | :------------------------------------------------------------------ |
| `firebase`                               | Installed | Available for optional future Hosting/Auth/Firestore deployment     |
| `gdocs` / `gdrive` / `gmail` / `gsheets` | Installed | Google Workspace suite (not required for J.A.R.V.I.S. core runtime) |

## 3. Active Skills & Ingested Packages

| Skill Name               | Location                                                     | Status                      | Purpose in J.A.R.V.I.S.                                                                          |
| :----------------------- | :----------------------------------------------------------- | :-------------------------- | :----------------------------------------------------------------------------------------------- |
| `frontend-design`        | `jarvis/.skills/frontend-design/SKILL.md`                    | **Ingested (uploaded zip)** | Bold non-generic aesthetic direction, typography, atmosphere, motion                             |
| `ui-ux-design`           | `jarvis/.skills/ui-ux-design/SKILL.md` + 6 `references/*.md` | **Ingested (uploaded zip)** | Design tokens, R3F 3D recipes, animation recipes, WCAG 2.1 AA checklist, tech stack              |
| `ponytail`               | `jarvis/.skills/ponytail/SKILL.md`                           | **Project-scoped rule**     | YAGNI/minimalist coding discipline without stripping security/a11y                               |
| `rtk`                    | `jarvis/.skills/rtk/README.md`                               | **Project-scoped guide**    | Token-compression proxy guidance for CLI output                                                  |
| Built-in AGY skills (20) | `builtin/skills/*`                                           | Active in host              | `agy-customizations`, `generative_ui`, `mcp-app-development`, `run-workflow`, `automation`, etc. |

## 4. `morluto/rea` Repository Audit

- **Repository**: `https://github.com/morluto/rea` (REA — Reverse Engineer Anything)
- **npm Package**: `rea-agents`
- **Clone Status**: Not cloned in sandbox (no `git` binary and sandbox has no outbound network).
- **Web-Verified Capabilities**:
  - Zero-native-dep static analysis for JS/TypeScript/Electron (`.asar`) apps via `npx -y rea-agents@latest analyze-javascript-application <absPath> --json`.
  - Recovers modules, imports, source maps, routes, Electron IPC relationships, and native add-on edges with structured JSON evidence, limitations, and unknowns.
  - Orchestrates optional local deep-analysis tools: **Ghidra** (native ELF/Mach-O/PE/DOS binaries), **JADX** (Android APKs), **Hopper**, **IDA Pro**, **Binwalk/Unblob** (firmware).
  - Supports MCP client registration via `npx rea-agents@latest setup --client antigravity`.
- **Integration Strategy in J.A.R.V.I.S.**:
  - Configured `.mcp.json` at project root for `rea-agents`.
  - Implemented `apps/api/src/adapters/rea/` with `ReaAdapter` interface, `sandbox.ts` (`fs.realpath()` allowlist guard), `mock-adapter.ts` (deterministic dev mode), and `cli-adapter.ts` (`execFile`, zero shell).

## 5. Sandbox Restrictions & Global Config Notes

- `C:\Users\DELL\.gemini\config\mcp_config.json` returned `Access is denied` inside the sandbox (expected boundary; not bypassed).
- Therefore, MCP configuration is placed cleanly at **project level**: `jarvis/.mcp.json`. Run `npx rea-agents@latest setup --client antigravity` on your host terminal when ready to register REA globally with Antigravity.
