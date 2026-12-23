# Technical References & Verified Versions — Project J.A.R.V.I.S.

> Verified via web lookup on **2026-12-22**. Confirm exact resolved versions inside `package-lock.json` after running `npm install`.

## Core Runtime & Frameworks

| Package / Tool   | Target Version Line                                | Official Docs                        | Role                                                          |
| :--------------- | :------------------------------------------------- | :----------------------------------- | :------------------------------------------------------------ |
| **Node.js**      | `>= 22.13.0` (LTS)                                 | https://nodejs.org/                  | Runtime required by Vite 8, ESLint 10, Hono, and `rea-agents` |
| **React**        | `^19.3.0`                                          | https://react.dev/                   | UI library (paired with R3F v9)                               |
| **TypeScript**   | `^7.1.0` (compat fallback `^5.8.0` if plugin lags) | https://www.typescriptlang.org/docs/ | Strict type system                                            |
| **Vite**         | `^8.4.0`                                           | https://vite.dev/guide/              | Frontend dev server & Rolldown bundler                        |
| **Tailwind CSS** | `^4.3.0` (`@tailwindcss/vite`)                     | https://tailwindcss.com/docs         | CSS-first `@theme` design system                              |
| **Hono**         | `^5.0.0` (`@hono/node-server`)                     | https://hono.dev/docs/               | Web-standard lightweight API server                           |

> **Compatibility Note**: The table above reflects the **latest verified upstream ecosystem releases** as of 2026-12-22. The runnable `package.json` manifests inside `jarvis/` pin conservative, peer-compatible semver ranges (`typescript@^5.8.3`, `vite@^6.2.6`, `three@^0.175.0`, `hono@^4.7.6`, `zod@^3.24.2`, `vitest@^3.0.9`, `motion@^12.6.3`, `lucide-react@^0.487.0`) so `npm install` resolves cleanly with zero peer dependency conflicts; upgrade incrementally after running `npm run verify`.

## 3D, Shaders & Motion

| Package                         | Target Version Line               | Official Docs                              | Role                                                                       |
| :------------------------------ | :-------------------------------- | :----------------------------------------- | :------------------------------------------------------------------------- |
| **three**                       | `^0.188.0` (r188)                 | https://threejs.org/docs/                  | WebGL/GLSL 3D engine                                                       |
| **@react-three/fiber**          | `^9.8.0`                          | https://r3f.docs.pmnd.rs/                  | React 19 renderer for Three.js                                             |
| **@react-three/drei**           | `^10.7.0`                         | https://drei.docs.pmnd.rs/                 | R3F helpers (`OrbitControls`, `ScrollControls`, `Float`, `shaderMaterial`) |
| **@react-three/postprocessing** | `^3.2.0`                          | https://react-postprocessing.docs.pmnd.rs/ | `EffectComposer`, `Bloom`, `ChromaticAberration`                           |
| **motion** (ex `framer-motion`) | `^15.0.0` (import `motion/react`) | https://motion.dev/docs/react-quick-start  | HUD transitions & reduced-motion support                                   |
| **lucide-react**                | `^1.95.0`                         | https://lucide.dev/                        | Crisp tree-shakable icons                                                  |

## State, Validation & Auth

| Package                             | Target Version Line | Official Docs                    | Role                               |
| :---------------------------------- | :------------------ | :------------------------------- | :--------------------------------- |
| **zustand**                         | `^5.1.0`            | https://zustand.docs.pmnd.rs/    | Lightweight slice-based UI state   |
| **zod**                             | `^4.6.0`            | https://zod.dev/                 | Shared DTO, API & env validation   |
| **better-auth** _(Phase 5 upgrade)_ | `^1.7.0`            | https://www.better-auth.com/docs | Production passkeys/MFA/OAuth auth |

## Quality, Testing & Reverse Engineering

| Package / Tool                 | Target Version Line | Official Docs                   | Role                                         |
| :----------------------------- | :------------------ | :------------------------------ | :------------------------------------------- |
| **vitest**                     | `^5.1.0`            | https://vitest.dev/             | Unit & component test runner                 |
| **eslint**                     | `^10.17.0`          | https://eslint.org/docs/latest/ | Flat-config linting (`eslint.config.js`)     |
| **prettier**                   | `^3.10.0`           | https://prettier.io/docs/       | Code formatting                              |
| **rea-agents** (`morluto/rea`) | `@latest`           | https://github.com/morluto/rea  | Reverse Engineer Anything CLI & MCP server   |
| **ponytail**                   | Skill spec          | `.skills/ponytail/SKILL.md`     | Minimalist senior-dev coding discipline      |
| **rtk**                        | CLI binary          | https://github.com/rtk-ai/rtk   | Rust Token Killer terminal output compressor |
