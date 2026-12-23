# Automation & Development Workflows — Project J.A.R.V.I.S.

## 1. Initial Host Bootstrap (Run Once on Your Machine)

Because this environment currently lacks `node`, `npm`, and `git` on PATH, run these commands in PowerShell on your Windows machine:

```powershell
# 1. Install Node.js LTS (>= 22.13) and Git
winget install OpenJS.NodeJS.LTS
winget install Git.Git

# 2. Reload your shell, then move into the project
cd C:\Users\DELL\.gemini\antigravity\scratch\jarvis

# 3. Copy env template and set a real SESSION_SECRET (min 32 random chars)
Copy-Item .env.example .env

# 4. Install dependencies & run full verification suite
npm install
npm run verify
```

Optional token-saving tools:

- **RTK** (Rust Token Killer): install from `https://github.com/rtk-ai/rtk` (Cargo or prebuilt binary) and follow `.skills/rtk/README.md`.
- **Ponytail**: already scoped as project rule in `.skills/ponytail/SKILL.md` and enforced via `AGENTS.md`.

---

## 2. Local Development Workflow

```powershell
# Start both API (port 8787) and 3D Web HUD (port 5173)
npm run dev
```

Or individually:

- `npm run dev:api` — Hono v5 server (`http://localhost:8787/api/health`)
- `npm run dev:web` — Vite 8 React + R3F HUD (`http://localhost:5173`, proxies `/api/*` → `:8787`)

---

## 3. Integrating `morluto/rea` (`rea-agents`)

Run setup **from a trusted folder outside any untrusted target repository**:

```powershell
npx rea-agents@latest setup --client antigravity
```

Then configure `.env` inside `jarvis/` to enable live sandboxed analysis:

```env
REA_MODE=cli
REA_ALLOWED_ROOTS=C:\path\to\your\authorized-samples
```

Restart your coding agent/client after running `setup` so the MCP server is discovered.

---

## 4. Testing, Linting, Typecheck & Security Workflow

```powershell
npm run lint            # ESLint v10 across all workspaces
npm run format:check    # Prettier v3 formatting check
npm run typecheck       # Strict TypeScript check across shared/api/web
npm test                # Vitest unit & component test suites
npm run build           # Production build (shared → api → web)
npm run security:audit  # npm audit --audit-level=high
npm run verify          # Runs lint + typecheck + test + build
```

When `rtk` is installed, prefix verbose commands: `rtk npm test`, `rtk git diff`, `rtk npm run lint`.

---

## 5. Adding an Extracted UI Website Template

1. Save your React/TSX component into `apps/web/src/components/templates/<Name>.tsx`.
2. Ensure it accepts fluid widths (`w-full`), honors CSS vars (`--color-accent-primary`, etc.), and avoids un-scoped global CSS resets.
3. Register it in `apps/web/src/components/templates/registry.ts` under one of:
   - `hud.top-telemetry`
   - `hud.left-rail`
   - `hud.right-inspector`
   - `hud.bottom-dock`
4. Run `npm run typecheck` and `npm test`, then visually check `320px` and `1440px` viewports plus Calm Mode (reduced motion).

---

## 6. Debugging Workflow

- **3D Scene Blank / WebGL Lost**: Open DevTools Console → verify `webglcontextlost` handling; confirm `WebGLFallback` activates gracefully.
- **Voice Not Responding**: Verify browser supports Web Speech API (Chrome/Edge recommended), microphone permission is granted (`Permissions-Policy: microphone=(self)`), and you clicked **Activate Voice** once (autoplay gate). Use the text command input as immediate fallback.
- **REA Analysis Returns 403 `PATH_OUTSIDE_ALLOWLIST`**: Confirm the target path is inside `REA_ALLOWED_ROOTS` and contains no symlink pointing outside the root.
- **401 Unauthorized on `/api/*`**: Ensure `credentials: 'include'` is sent and `ALLOWED_ORIGINS` matches the web origin (`http://localhost:5173`).

---

## 7. Saving Context Back into `MEMORY.md`

After completing any significant feature, ADR, dependency upgrade, or environment change:

1. Update the affected section in `MEMORY.md` (keep it concise, factual, dated).
2. If an architectural trade-off changed, append a new numbered ADR to `DECISIONS.md`.
3. Check off finished items in `PHASES.md`.
4. Commit the code + doc updates together in the same PR.

---

## 8. CI/CD Deployment Workflow

- GitHub Actions (`.github/workflows/ci.yml`) runs automatically on every PR and push to `main`:
  1. `npm ci`
  2. `npm run format:check`
  3. `npm run lint`
  4. `npm run typecheck`
  5. `npm test`
  6. `npm run build`
  7. `npm audit --audit-level=high`
- Deploy `apps/web/dist` to static/edge hosting (Vercel, Cloudflare Pages, or Firebase Hosting).
- Deploy `apps/api` to Node 22+ container/runtime (Fly.io, Render, Cloud Run, or Cloudflare Workers) with secrets injected exclusively via platform secret storage.
