## 2026-11-09 — User reports auto-closing CMD on Windows 10

**Symptom:** run.bat starts and the entire CMD window closes before an error can be read. Windows CI had verified normal startup, but not the user's host.

**Confirmed script weakness:** the batch file bypassed the pause on exit code 0; a subprocess can terminate cleanly despite the user perceiving a failure. Other startup failure causes on the user's machine remain unverified without an error log.

**Change:** always show exit code and hold CMD open after npm returns regardless of code. Save supervisor/Backend/Vite stdout/stderr to gitignored `logs/dev-session.log` for diagnosis.

**Acceptance:** automated Windows startup plus Linux unit tests/typecheck/build; Windows 10 manual acceptance and real crash diagnosis still pending.

---

## 2026-11-09 — Windows run.bat fails to start Backend under concurrently

**User-reported log:** Windows 10, Node v24.21.0, `run.bat` prints `tsx watch server/src/index.ts` and the frontend readiness error after 30 seconds (`ECONNREFUSED 127.0.0.1:3001`). No backend `server.started` appears. The launcher then emits `. was unexpected at this time.` because of Windows CMD parenthesis parsing. Previously `npm run dev:server` worked when invoked alone.

**Action:** replace the nested npm/concurrently/tsx-watch launcher with direct Node child processes. Backend is started first with the tsx import hook, health-checked, then Vite is started. Refuse an occupied port and propagate failures without swallowing server logs. Simplify batch error handling to avoid CMD parenthesis syntax failure.

**Regression:** add a real startup smoke test for Backend + Frontend on Linux in GitHub Actions, plus a Windows Node 24 job that launches run.bat and checks both health and Vite HTTP endpoints, alongside existing tests, typecheck and build. Windows 10 runtime must still be tested manually. The direct backend process does not auto-restart; use launcher restart after backend source changes.

---

## 2026-11-09 — Windows run.bat startup / ECONNREFUSED regression

**Reported behavior:** Vite started on port 5173 and repeatedly proxied Socket.IO polling requests to 127.0.0.1:3001 while Backend was not listening. Manually running `npm run dev:server` produced `server.started` and resolved the proxy error.

**Change:** preserve the one-command workflow, start the backend immediately, wait for the correct Simulation-only health response, then start the frontend. Apply the same behavior to both `run.bat` and `npm run dev`.

**Safety:** do not change game rules, Socket.IO contracts or TikTok integration; do not add external dependencies. Add readiness regression tests and verify unit tests, typecheck and build in CI.

**Manual Windows acceptance:** still required. Confirm run.bat starts two services, does not show initial Socket.IO ECONNREFUSED spam, and reports clearly if Backend cannot bind port 3001.

---

## 2026-11-09 — Session: restore Simulation Mode as the only active input

**Commit:** b8c7ccba40a6ae017910e0331698716917cd7e36 (main).

**Owner request:** do not connect TikTok yet; return the application to local Simulation Mode.

**Runtime changes**
- Removed TikTok connect/disconnect controls and connection status from Dashboard.
- Removed TikTokAdapter and TikTokLiveConnectorProvider imports/instantiation from createGameServer.
- Removed TikTok Socket.IO event handlers and status broadcasts from the active runtime contract.
- Removed startup auto-connect and shutdown disconnect from server entrypoint.
- Kept SimulationAdapter, simulated comments, quick actions and 3/6/9/12 virtual viewer flows.
- Health and Socket.IO status identify the active phase as mvp2.6; health also reports inputMode: "simulation" and simulation status only.
- Retained TikTokAdapter source and isolated unit tests as dormant future work; no connector dependency or credentials added.

**Documentation**
- Updated AGENTS.md to prohibit TikTok runtime wiring until a new explicit owner request.
- Updated NEXT_STEPS.md and PROJECT_STATUS.md to make Simulation Mode the current source of truth.
- Updated README.md and TIKTOK_INTEGRATION.md to mark TikTok connection as deferred.
- Added ADR-017 recording the Simulation-only runtime decision.

**Verification**
- Added an integration regression asserting inputMode: "simulation", SimulationAdapter initial state and absence of tiktokAdapter/tiktokLive runtime exposure.
- GitHub Actions [run 42582085484](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/42582085484) passed 41/41 unit/integration tests, TypeScript typecheck and production build.
- Manual Windows/browser/Spine/WebGL/LIVE Studio acceptance remains NOT RUN.

**Git workflow**
- Commit directly to existing main; do not create branch or PR.

---

## 2026-11-09 — Session: merge MVP 2.6 and MVP 3 into main; handoff refresh

**Scope:** integrate the two stacked feature branches into the existing main branch, verify main CI, and refresh AI-agent/project handoff documentation.

**Merged in dependency order**
- PR #1 `feat/mvp2-6-symmetric-factions` → `main`.
  - Merge commit: `cb0cb0083480945e96198eb1a1d8b0100b0ed43c`.
  - Delivers symmetric Player-vs-Boss PvP: both factions create real Zoro fighters and share combat/role rules.
- PR #2 `feat/mvp3-tiktok-live-adapter` → `main`, after PR #1.
  - Merge commit / resulting main HEAD: `7f64399ff3631819434454e5969f0b8e2f52f152`.
  - Delivers the optional TikTokAdapter foundation while preserving SimulationAdapter.

**Verification**
- Main CI run [42575258328](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/42575258328) completed successfully.
- 39/39 unit/integration tests passed; TypeScript typecheck passed; production build passed.
- This does not replace manual Chrome/Edge, Spine/WebGL, 12-instance GPU/FPS or TikTok LIVE Studio acceptance.

**Remaining work**
- Complete P0 visual/gameplay and 16:9 broadcast acceptance in NEXT_STEPS.md.
- Obtain explicit owner decision on the optional connector's AGPL-3.0-only license before installation.
- If approved, run a controlled LIVE test. Real gifts remain telemetry-only until a balance table is approved.
- Preserve loopback-only server posture until authentication/authorization is implemented.

**Workflow decision**
- Owner requires all future work directly on `main`: no new branches, worktrees or PRs. Keep engineering gates, scoped commits and regression tests. See AGENTS.md and ADR-016.

---


## 2026-11-09 — Session: P0 Socket.IO presentation regression coverage

**Goal:** extend the executable P0 protocol-level safety net without changing accepted PvP rules or introducing dependencies.

**Work:** reviewed main, relevant documentation and the real GameEngine/Socket.IO/fighter presentation paths; added 1v1/3v3/6v6/8v8 roster, reconnect and reset assertions to `server/src/realtime.integration.test.ts`. Clarified that archival architecture sections are historical and recorded pending Windows/LIVE Studio gates.

**Automated verification:** GitHub Actions [run 42578555402](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/42578555402) for `4a826b79` passed `npm test` (40/40), `npm run typecheck` and `npm run build`. This CI evidence is distinct from unrun manual acceptance.

**Manual verification:** NOT RUN — Windows browser rendering, Spine animation/GPU performance, 16:9 viewports and TikTok LIVE Studio are not accessible through this environment.

**Decisions:** none; gameplay, TikTok connector licensing and loopback security unchanged.

**Next priority:** P0 Windows/Chrome/Edge + LIVE Studio acceptance with captured evidence, then P1 licensing decision.

---

## 2026-11-09 — Follow-up: align active phase and deferred integration docs

- Commit: 5dfc6c7b4a16d7144eed85640c77a0ae269318c7 (main).
- Health and Socket.IO status phase changed from mvp3 to mvp2.6; shared contract updated and health regression asserts the value.
- README now labels TikTok integration specifications and MVP 3 as deferred, illustrates SimulationAdapter as the only active input path, and documents the current PvP simulation flow.
- AGENTS.md now states SimulationAdapter is the only active adapter; TikTokAdapter source/tests are dormant.
- CI [run 42582085484](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/42582085484): 41/41 tests, typecheck and production build passed.
- Manual Windows/browser/Spine/WebGL/LIVE Studio acceptance remains NOT RUN.
