# RTK (Rust Token Killer) — Project Configuration Guide

**Status in Environment (2026-12-22):** CLI binary `rtk` not yet installed on host PATH.

RTK (`https://github.com/rtk-ai/rtk`) compresses verbose terminal output (`git status`, `git diff`, `npm test`, `eslint`, build logs) before it enters an AI coding agent's context window.

## Installation on Windows
```powershell
# Option 1: Install Rust/Cargo, then:
cargo install --git https://github.com/rtk-ai/rtk

# Option 2: Download a prebuilt Windows release binary from:
# https://github.com/rtk-ai/rtk/releases
```

## Recommended J.A.R.V.I.S. Commands
```powershell
rtk git status
rtk git diff
rtk npm run lint
rtk npm run typecheck
rtk npm test
```

Keep raw unfiltered logs when debugging failing stack traces or security audits.
