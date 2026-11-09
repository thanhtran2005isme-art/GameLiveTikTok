# Next steps and project handoff

> **Read this file first when resuming the project.** Current active runtime mode is Simulation Mode only. TikTok LIVE API integration is paused until the owner explicitly requests it.

## Current verified baseline — 2026-11-09

- **Project:** Boss Battle LIVE
- **Repository:** https://github.com/thanhtran2005isme-art/GameLiveTikTok
- **Required working branch:** `main` only. Never create branches, worktrees or PRs.
- **Simulation-only runtime commit:** `b8c7ccba40a6ae017910e0331698716917cd7e36`.
- **MVP 2.6:** symmetric Player-vs-Boss PvP merged into main via PR #1.
- **MVP 3 adapter foundation:** previously merged via PR #2. Its source and isolated unit tests are retained, but it must not be wired into runtime now.
- **Latest verified main CI:** [run 42582085484](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/42582085484) on commit `5dfc6c7`: 41/41 tests, typecheck and production build passed.
- **Manual acceptance:** Windows browser, Spine/WebGL, 16:9, 12-instance performance and LIVE Studio capture are still pending.

## Active runtime contract — Simulation Mode only

- Dashboard uses local simulated viewers and manually submitted simulation comments.
- SimulationAdapter is the only active external-input adapter.
- No TikTokAdapter instance or TikTokLiveConnectorProvider import is allowed in the running server.
- No TikTok connect/disconnect UI, Socket.IO events, runtime status, auto-connect, username, signing key or TikTok credential is required.
- `/api/health` must expose `inputMode: "simulation"` and SimulationAdapter status, with no active TikTok connection state.
- TikTokAdapter source and isolated unit tests may remain for future evaluation; they must not be reachable from the active runtime.
- Do not install `tiktok-live-connector` or test a real LIVE session in this phase.
- TikTok LIVE Studio may still be used to capture the local `/game` window. This is only video capture, not API integration.

## Next work — execute in this order

### P0 — Diagnose Windows 10 launcher exit

1. On a clean main working tree, pull the latest launcher fix and run `run.bat` on Windows 10.
2. If it exits, copy the exit code shown on screen and inspect `logs/dev-session.log` (remove secrets before sharing). CMD must remain open until a key is pressed.
3. Confirm Backend health `127.0.0.1:3001/api/health` and Vite `127.0.0.1:5173/` during the run.
4. Only mark this fixed after reproducing success on the user's Windows 10 host; Windows GitHub Actions passing alone is insufficient.

### P1 — Manual acceptance of the current Simulation Mode gameplay and presentation

1. On Windows, sync the existing main branch and start with `run.bat` or `npm run dev`.
2. Open Dashboard at `http://127.0.0.1:5173/` and Game Display at `http://127.0.0.1:5173/game`.
3. Confirm the Dashboard exposes Simulation Mode as the only input mode. There must be no TikTok connect form, username field, connect button or real connection status.
4. Run 1v1, 3v3 and 6v6. Confirm both Player and Boss joins create real Zoro fighters; faction lock, role assignment, auto-combat, cooldowns, healing, shields, Energy and both Ultimates behave symmetrically.
5. Exercise more than six living fighters per side. Confirm visible slots rotate without dropping participants from server-side combat or leaderboard.
6. Inspect Spine animation ordering and terminal states (dead/win/lose), feet/ground anchoring, facing/mirroring, name/HP/role labels, and target-specific ATTACK/HEAL/DEFEND/Ultimate effects.
7. Test the 16:9 Game Display at 1366×768 and 1920×1080, plus a narrower viewport. Confirm no horizontal page scroll, clipped fighters, overlapping HUD or right-edge cropping.
8. Test up to 12 concurrent Spine/WebGL fighter instances. Record browser, machine/GPU, FPS or observed performance, console errors and texture/rendering defects.
9. Test manual comments: PLAYER/P/JOIN, BOSS/B, A/ATTACK, S/SKILL, H/HEAL, D/DEFEND, GIFT, ordinary comments, invalid/empty comments and duplicate event IDs.
10. Test 3/6/9/12 virtual viewers, automatic simulated chat cadence, start/stop simulation, reset, browser refresh/reconnect and Dashboard/Game Display snapshot synchronization.
11. If streaming capture is needed, capture only `/game` in TikTok LIVE Studio. This does not require or authorize TikTok API connection.
12. Record each check as PASS / FAIL / NOT RUN with evidence. Do not mark manual acceptance complete from CI alone.

**P0 exit criteria:** the checks pass on the target Windows/browser setup, or every failure has a reproducible issue and an agreed remediation plan.

### P1 — Improve and harden Simulation Mode

Only after the P0 acceptance pass, consider simulation improvements grounded in observed defects:
- deterministic scenario presets for balanced 1v1 / 3v3 / 6v6 / 12-viewer test runs;
- repeatable event sequences and test fixtures for join, command, cooldown, gift and reset cases;
- visible simulation status and safe error feedback;
- bounded event volume, queue backpressure, deduplication and cleanup under repeated start/stop;
- test isolation so simulation timers cannot leak between sessions/tests.

Do not add unrelated gameplay features before validating the existing loop.

### Deferred — TikTok LIVE API integration

This work is explicitly paused. Do not:
- install or dynamically load the optional connector;
- add TikTok username/signing-key configuration;
- expose connect/disconnect buttons or Socket.IO handlers;
- connect to a real TikTok LIVE session;
- map real likes/gifts to gameplay or Energy.

Resume only after the owner explicitly asks to start TikTok integration again. At that point, re-read [TIKTOK_INTEGRATION.md](TIKTOK_INTEGRATION.md), review licensing and provider terms, and present a plan before changing runtime behavior.

## Start-of-session protocol

1. Read [AGENTS.md](../AGENTS.md), this file, [PROJECT_STATUS.md](PROJECT_STATUS.md), [AI_HANDOFF_PROMPT.md](AI_HANDOFF_PROMPT.md), [ARCHITECTURE.md](ARCHITECTURE.md), [DECISIONS.md](DECISIONS.md), and the relevant specialist document.
2. Inspect actual repository state, latest remote main SHA, working tree and current CI. Never assume this handoff SHA is still HEAD.
3. Follow the direct-main-only workflow in AGENTS.md. Preserve all existing uncommitted work.
4. Select the highest-priority unfinished Simulation Mode task above. Confirm acceptance criteria before coding.
5. Inspect actual code paths and tests; do not duplicate implemented behavior.
6. Add/update regression tests, implement the smallest complete change, and run all quality gates.
7. Update status, next steps, development log, changelog and specialist docs.
8. Commit directly to main. No branch and no PR.

## Local development

Requirements: Node.js `^20.19.0 || >=22.12.0`.

~~~bash
npm ci
npm run dev
~~~

On Windows, `run.bat` starts the same combined development workflow.

- Dashboard: http://127.0.0.1:5173/
- Game Display: http://127.0.0.1:5173/game
- Zoro animation gallery: http://127.0.0.1:5173/zoro-test
- Health through Vite proxy: http://127.0.0.1:5173/api/health
- Direct backend health: http://127.0.0.1:3001/api/health

Quality gates:

~~~bash
npm test
npm run typecheck
npm run build
~~~

## Current limitations and safeguards

- Game state is in backend memory; restarting the backend resets the match.
- Backend has no admin authentication and must remain loopback-only.
- Keep GameEngine authoritative; React/Phaser only render server snapshots/events.
- Keep SimulationAdapter as the only active input adapter in this phase.
- TikTokAdapter/connector source is deferred and must remain disconnected until an explicit owner request.
- Earlier Boss-raid / 25k-HP NPC / Boss-supporter-only instructions are historical and superseded by [MVP-2.6.md](MVP-2.6.md).

## End-of-session reporting

Report:
- What changed and why.
- Files/modules affected.
- Exact test commands and pass/fail counts.
- Manual checks performed and evidence; clearly state NOT RUN when not performed.
- Security, compatibility and regression risks.
- Commit SHA on main.
- The next single highest-priority Simulation Mode task.

Do not claim completion if any required gate is unverified.