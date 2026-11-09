## 2026-11-09 — Preserve Windows CMD after launcher exits and save diagnostic log

- User reports run.bat window closes immediately on their Windows 10 machine, despite Windows CI startup smoke passing.
- Previous batch script had an early `exit /b 0` that skipped `pause` for exit code 0. Removed the bypass: all normal/abnormal exits now show an exit code, log path and wait for a key.
- Node supervisor now mirrors Backend, Vite and launcher stdout/stderr into a local diagnostic file `logs/dev-session.log`; directory is gitignored. Logging is local only and must be reviewed for sensitive information before sharing.
- This improves diagnosis; it does not establish the underlying Windows 10 crash cause. Share a redacted session log if the crash recurs.
- Windows failure-path CI coverage is planned.

## 2026-11-09 — Fix run.bat on Windows 10 after failed startup

- User's CMD log: `tsx watch` never printed `server.started` when nested inside concurrently; the 30-second readiness check reported ECONNREFUSED, followed by CMD parse error `. was unexpected at this time.`.
- Replaced nested concurrently / npm script launching with a single Node.js process manager: start Backend using `node --import tsx`, wait for actual health, then spawn Vite. Check occupied port, terminate both child processes on exit and report early Backend failures.
- Fixed run.bat error-handler CMD syntax (removed parenthesized echo text inside an `if (...)` block).
- Added startup smoke check for real Backend + Vite on Linux CI and a Windows runner test that executes run.bat and checks both local endpoints; no new dependencies and no TikTok integration.
- Backend no longer auto-restarts on source edits under `npm run dev`; restart the launcher when backend code changes. Frontend Vite HMR remains available.
- Windows 10 manual validation is still pending.

## 2026-11-09 — Fix Windows launcher backend startup race

- `run.bat` starts the full `npm run dev` workflow with Backend readiness gating; it no longer allows the browser-facing Vite server to run before Backend health is ready.
- `npm run dev` now runs the Backend and a frontend command which waits for `/api/health` (`status=ok`, `phase=mvp2.6`, `inputMode=simulation`) before starting Vite.
- If port 3001 is unreachable or serves a different app, startup fails with an actionable message instead of repeated Socket.IO proxy ECONNREFUSED noise.
- Added Node built-in readiness tests; no new npm dependencies. TikTok integration remains disabled.

## 2026-11-09 — Return runtime to Simulation Mode only
- Owner decision: defer TikTok LIVE API connection; Simulation Mode is the only active runtime input mode.
- Removed TikTok connect/disconnect controls and TikTok status display from the Dashboard.
- Removed TikTok adapter/provider wiring, connect/disconnect Socket.IO handlers and auto-connect path from the active server.
- Added phase: "mvp2.6" and inputMode: "simulation" to health/Socket.IO status; regression coverage asserts the active phase and no TikTok adapter is instantiated.
- GitHub Actions [run 42582085484](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/42582085484) passed 41/41 tests, TypeScript typecheck and production build.
- Kept TikTokAdapter source and isolated fake-connection tests for future work; no connector dependency or credentials were added.
- Removed TikTok connection/signing-key variables from .env.example.
- TikTok LIVE Studio may still capture /game; this is video capture only, not API integration.
- Updated AGENTS.md, README.md and handoff/status documents. No new branch or PR; changes are committed directly to main.
- Follow-up: align health and Socket.IO phase with active MVP 2.6; label TikTok connector specifications and architecture as deferred.

## 2026-11-09 — Merge MVP 2.6 and MVP 3 foundations into main
- Merged PR #1: symmetric Player-vs-Boss PvP; both factions create actual Zoro fighters with equivalent role/combat rules.
- Merged PR #2: TikTokAdapter foundation for normalized CHAT commands, LIKE milestones, completed GIFT streak telemetry, bounded reconnect and Dashboard controls.
- Merge order preserved the dependency: PR #1 first, then PR #2.
- Main CI run [42575258328](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/42575258328) passed 39/39 tests, TypeScript and production build.
- Manual browser/Spine/WebGL/12-instance/LIVE Studio acceptance remains pending.
- Optional tiktok-live-connector@2.5.0 remains uninstalled pending explicit AGPL-3.0-only license approval. Real gift Energy mapping remains disabled.
- Project workflow is now direct-to-main only; no new branches or PRs. See AGENTS.md and ADR-016.


## 2026-11-09 — P0 automated presentation protocol regression
- Added Socket.IO regression checks for symmetric 1v1, 3v3, 6v6 and 8v8 rosters, display reconnect, shared authoritative snapshot and reset consistency.
- No gameplay rule, adapter, dependency, license, network binding or gift-economy changes.
- Manual Spine/WebGL, resolution, GPU/FPS and LIVE Studio checks remain pending and cannot be inferred from CI.

- Verified new regression in [GitHub Actions run 42578555402](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/42578555402): 40/40 unit/integration tests passed, typecheck passed, build passed; manual acceptance still open.
