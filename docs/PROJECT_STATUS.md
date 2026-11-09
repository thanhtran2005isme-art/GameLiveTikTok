# Project status — 2026-11-09

> Current active runtime mode: **Simulation Mode only**. TikTok LIVE API integration is paused until the owner explicitly requests it. Verify live main and CI before relying on historical SHAs.

## Repository baseline

- **Repository:** https://github.com/thanhtran2005isme-art/GameLiveTikTok
- **Required branch:** `main` only; no new branches or PRs.
- **Simulation-only runtime commit:** `b8c7ccba40a6ae017910e0331698716917cd7e36`.
- **MVP 2.6:** symmetric Player-vs-Boss PvP merged into main via PR #1.
- **MVP 3 TikTokAdapter foundation:** merged previously via PR #2. Source and isolated tests are retained, but the adapter is no longer wired into the running server.
- **Latest main CI:** [run 42582085484](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/42582085484) on commit `5dfc6c7`: 41/41 tests, TypeScript and production build passed.
- **Manual acceptance:** Windows browser, Spine/WebGL, 12-instance performance and TikTok LIVE Studio capture remain pending.

## Current runtime implementation

| Area | Status | Verified scope / boundary |
|---|---|---|
| Frontend | Implemented | React + TypeScript + Vite |
| Game renderer | Implemented | Phaser 3 with separate Spine 3.8 WebGL layer |
| Dashboard | Simulation-only | No TikTok username/connect/disconnect controls |
| Game Display | Implemented | `/game`; capture-only landscape 16:9 surface |
| Animation gallery | Implemented | `/zoro-test`; 14 Hero 69 animation controls |
| Backend | Implemented | Node.js + TypeScript; loopback `127.0.0.1:3001` |
| Realtime | Implemented | Socket.IO snapshots and simulation comment/status events |
| GameEngine | Authoritative | Owns match state, factions, HP, damage, cooldowns, shields, Energy and outcomes |
| Symmetric PvP MVP 2.6 | Merged | Both PLAYER and BOSS join as real Zoro fighters with equivalent rules |
| SimulationAdapter | Active | Only input adapter wired into runtime; manual comments and 3/6/9/12 virtual viewers |
| TikTokAdapter source | Retained / paused | Isolated source and unit tests only; not instantiated by createGameServer |
| TikTok connector provider | Retained / dormant | Not imported by active server; package is not installed |
| TikTok connect UI / Socket.IO events | Disabled | No runtime controls or connect/disconnect handlers |
| TikTok environment configuration | Removed from example | No username, signing key or auto-connect variables needed |
| Persistence | Not implemented | Match state is in memory and resets when backend restarts |
| Admin authentication | Not implemented | Keep backend loopback-only; do not expose to LAN/Internet |
| Browser/Spine/GPU acceptance | Pending | Manual checks listed in NEXT_STEPS.md |
| TikTok LIVE Studio capture | Pending | Optional video capture of local `/game`; not API integration |

## Active input contract — Simulation Mode only

- Manual comments are submitted through `simulation:comment:send` and parsed by SimulationAdapter.
- Quick action buttons submit GameCommandRequest through SimulationAdapter.
- Virtual viewers (3/6/9/12) join both factions and generate simulated chat-like actions while the match is active.
- Simulation gift commands use the current demo Energy rule; they are not real TikTok gifts or monetized transactions.
- `/api/health` exposes `phase: "mvp2.6"`, `inputMode: "simulation"` and SimulationAdapter status; Socket.IO server status uses the same active phase. It does not expose a TikTok connection state.
- Runtime does not import/instantiate TikTokAdapter or TikTokLiveConnectorProvider.
- TikTokAdapter unit tests may remain in `npm test`; those tests do not create a platform connection.

## MVP 2.6 — accepted gameplay contract

- PLAYER/P/JOIN creates a Player-faction Zoro fighter.
- BOSS/B creates a Boss-faction Zoro fighter; Boss is not a spectator-only role.
- Both factions use the same Warrior, Guardian and Healer roles, HP, damage, cooldown, auto-combat, healing, shields and Ultimate rules.
- The old privileged 25k-HP attacking NPC model is superseded.
- Attack/skill target opponents; heal/defend affect own faction according to GameEngine rules.
- Both factions can earn simulated Energy. GIFT in Simulation Mode is demo input only.
- Up to six fighters per faction are visible concurrently; participants beyond the visual cap remain in server-side match state.
- Detailed contract: [MVP-2.6.md](MVP-2.6.md).

## TikTok integration — deferred

The TikTokAdapter foundation was merged earlier, but the owner has asked to return to Simulation Mode and defer TikTok connection. Keep its source/tests for future work only. Do not add runtime imports, UI, Socket.IO handlers, environment credentials, auto-connect or connector dependencies until a new explicit owner request.

See [TIKTOK_INTEGRATION.md](TIKTOK_INTEGRATION.md) for archived technical research; its connection instructions are not active instructions for the current phase.

## Automated verification baseline

Current Simulation-only main CI: [run 42582085484](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/42582085484) on commit `5dfc6c7b4a16d7144eed85640c77a0ae269318c7`:
- Unit/integration tests: **41 passed, 0 failed**.
- TypeScript typecheck: **passed**.
- Production build: **passed**.

The added regression asserts the runtime health endpoint reports inputMode=simulation and does not expose a TikTok adapter/connection state. Automated CI does not prove browser rendering, Windows behavior, GPU performance or LIVE Studio capture.

## Outstanding acceptance gates

1. **P0 — Visual/gameplay:** Chrome/Edge 1v1, 3v3 and 6v6; both faction fighters; animation order; target-specific hit/heal/shield/Ultimate effects; roster rotation; reset/reconnect.
2. **P0 — Display/performance:** 16:9 at 1366×768 and 1920×1080 plus narrow viewport; up to 12 Spine/WebGL instances; no clipping/overlap; record FPS/GPU observations.
3. **P0 — Simulation:** 3/6/9/12 viewers, manual comments, ordinary/invalid/duplicate events, auto-simulation start/stop and repeatable reset.
4. **P0 — Broadcast:** optionally capture only `/game` in TikTok LIVE Studio and inspect the actual stream preview; do not connect TikTok API.
5. **Deferred — TikTok:** resume only after explicit owner request.
6. **Deferred — Gift balance:** real-gift mapping is out of scope; do not grant Energy from real gifts.

## Security and operational limitations

- Backend binds to loopback by default and has no admin authentication. Never expose it to LAN/Internet before auth and deployment hardening.
- Match state is in memory; backend restart resets the match.
- No TikTok credentials or session cookies are needed for the current phase.
- Keep all gameplay decisions in GameEngine; clients render server-authoritative snapshots/events.

## Local commands

Requirements: Node.js `^20.19.0 || >=22.12.0`.

~~~bash
npm ci
npm run dev
npm test
npm run typecheck
npm run build
~~~

On Windows, `run.bat` starts the development workflow.

## Documentation ownership

- NEXT_STEPS.md: authoritative next task and acceptance order.
- PROJECT_STATUS.md: authoritative current implementation/verification snapshot.
- DECISIONS.md: accepted product and technical decisions.
- DEVELOPMENT_LOG.md and CHANGELOG.md: append-only history.
- TIKTOK_INTEGRATION.md and MVP-2.6.md: specialist contracts and acceptance plans.

## Launcher follow-up (2026-11-09)

- Windows 10 user reported that the earlier `concurrently` / `tsx watch` startup hung without a `server.started` message. The readiness check timed out and `run.bat` then triggered a CMD parsing error.
- Launcher now starts a direct Node backend (`node --import tsx`), waits for the Simulation-only health endpoint, and starts Vite only after backend readiness.
- The backend is run without watch mode for reliable startup. Restart the launcher after backend source edits; Vite frontend HMR is unaffected.
- Automated startup smoke test is added to the CI workflow. Actual Windows acceptance is still required.


## Windows 10 startup investigation

- User reports run.bat auto-closing CMD. Normal Windows CI startup passed, but host failure is still undiagnosed.
- New launcher records a local log at `logs/dev-session.log`, and `run.bat` waits for a key after all exits (including exit code 0). Log is gitignored.
- Manual Windows 10 acceptance remains pending. Do not claim the crash is fixed without reviewing the host log.
