---
name: ponytail
description: Pragmatic minimalist senior-developer discipline ("the best code is the code you never wrote"). Scoped project rule for Project J.A.R.V.I.S.
---

# Ponytail — Minimalist Engineering Ladder (Project J.A.R.V.I.S.)

Before creating a new file, abstraction, hook, or dependency, climb this ladder in order:

1. **YAGNI**: Does this feature or abstraction need to exist right now? If not, skip it.
2. **Reuse**: Does a utility, schema, or token already exist in `@jarvis/shared` or this workspace?
3. **Standard Library**: Can native Node (`node:crypto`, `node:path`, `node:child_process.execFile`) or Web APIs (`Web Speech`, `Web Audio`, `fetch`, `ReadableStream`) solve it without a package?
4. **Native Platform Feature**: Prefer semantic HTML (`<button>`, `<dialog>`, `<label>`), CSS custom properties, and native validation before adding JS wrapper libs.
5. **Minimal Code**: Write the smallest, clearest implementation that satisfies requirements.

## Non-Negotiable Guardrails (Never Strip!)
- Input validation (Zod v4)
- OWASP security checks (auth, CSRF, CSP, REA path sandbox)
- Error handling & graceful fallbacks (`ErrorBoundary`, `WebGLFallback`)
- WCAG 2.1 AA accessibility (contrast, focus, keyboard nav, `prefers-reduced-motion`)
