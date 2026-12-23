# J.A.R.V.I.S. — Holographic 3D AI Assistant & Reverse-Engineering Workbench

> _"Orbital Obsidian Hologram"_ — A production-ready, full-stack spatial 3D AI assistant inspired by Tony Stark's J.A.R.V.I.S. interface and Antigravity's kinetic HUD aesthetics, wired with a sandboxed adapter for [morluto/rea](https://github.com/morluto/rea) (Reverse Engineer Anything).

## Quick Start

```powershell
# Prerequisite: Node.js LTS >= 22.13 & Git
winget install OpenJS.NodeJS.LTS
winget install Git.Git

cd jarvis
Copy-Item .env.example .env   # Set a strong SESSION_SECRET (>= 32 chars)
npm install
npm run dev                   # API on :8787 + 3D Web HUD on :5173
```

## Documentation Index (All 9 Core Docs + References)

- [PRD.md](./PRD.md) — Product requirements, user journeys & NFRs
- [ARCHITECTURE.md](./ARCHITECTURE.md) — Full-stack architecture, data flow & API contracts
- [RULES.md](./RULES.md) — SOLID, OWASP, WCAG 2.1 AA, Ponytail & quality gates
- [PHASES.md](./PHASES.md) — 5-phase execution roadmap
- [DESIGN.md](./DESIGN.md) — Design tokens, 3D scene hierarchy, shaders & template slots
- [AGENTS.md](./AGENTS.md) — 5 specialized agent roles & collaboration rules
- [MEMORY.md](./MEMORY.md) — Persistent project context & environment truths
- [DECISIONS.md](./DECISIONS.md) — Architecture Decision Records (ADRs)
- [WORKFLOWS.md](./WORKFLOWS.md) — Dev, test, debug, REA setup & CI/CD workflows
- [docs/REFERENCES.md](./docs/REFERENCES.md) — Verified versions & official docs
- [docs/AUDIT_MATRIX.md](./docs/AUDIT_MATRIX.md) — Environment, tool, skill & REA audit

## Key Commands

| Command                  | Action                                                 |
| :----------------------- | :----------------------------------------------------- |
| `npm run dev`            | Start API (`:8787`) and Web HUD (`:5173`) concurrently |
| `npm run lint`           | ESLint v10 across all workspaces                       |
| `npm run format:check`   | Prettier v3 formatting check                           |
| `npm run typecheck`      | Strict TypeScript validation                           |
| `npm test`               | Vitest unit & component tests                          |
| `npm run build`          | Build `shared`, `api`, and `web`                       |
| `npm run security:audit` | Dependency vulnerability audit                         |
| `npm run verify`         | Run lint + typecheck + test + build                    |

## Integrating REA (`morluto/rea`)

From a trusted directory outside any untrusted target project:

```powershell
npx rea-agents@latest setup --client antigravity
```

Then set `REA_MODE=cli` and `REA_ALLOWED_ROOTS=<authorized_dir>` in `.env`. By default, J.A.R.V.I.S. runs in deterministic `REA_MODE=mock` so the UI and tests work out of the box.

## Dropping In Extracted UI Templates

Place extracted React/TSX templates in `apps/web/src/components/templates/` and register them in `registry.ts` under any `TemplateSlotId` (`hud.top-telemetry`, `hud.left-rail`, `hud.right-inspector`, `hud.bottom-dock`).
