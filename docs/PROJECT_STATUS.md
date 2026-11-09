# Project status — 2026-11-09

> This file is the authoritative snapshot of what is implemented and what has actually been verified. Check the live repository and CI before relying on any SHA or status below.

## Repository baseline

- **Repository:** https://github.com/thanhtran2005isme-art/GameLiveTikTok
- **Default and required working branch:** \`main\` only.
- **Main HEAD at this snapshot:** \`7f64399ff3631819434454e5969f0b8e2f52f152\`.
- **PR #1 merged:** MVP 2.6 symmetric Player-vs-Boss PvP; merge commit \`cb0cb0083480945e96198eb1a1d8b0100b0ed43c\`.
- **PR #2 merged:** MVP 3 TikTok LIVE adapter foundation; merge commit \`7f64399ff3631819434454e5969f0b8e2f52f152\`.
- **Main CI:** [run 42575258328](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/42575258328) — 39 tests passed, 0 failed; TypeScript and production build passed.
- **Manual acceptance:** Windows browser, Spine/WebGL, 12-instance performance and TikTok LIVE Studio capture have not yet been confirmed.

## Current implementation

| Area | Status | Verified scope / boundary |
|---|---|---|
| Frontend | Implemented | React + TypeScript + Vite |
| Game renderer | Implemented | Phaser 3 with a separate Spine 3.8 WebGL layer |
| Dashboard | Implemented | Root route \`/\`; simulation and TikTok controls |
| Game Display | Implemented | \`/game\`; capture-only landscape 16:9 surface |
| Animation gallery | Implemented | \`/zoro-test\`; 14 Hero 69 animation controls |
| Backend | Implemented | Node.js + TypeScript; default bind \`127.0.0.1:3001\` |
| Realtime | Implemented | Socket.IO 4.8.4; Dashboard and Game Display receive server snapshots |
| GameEngine | Implemented | Authoritative owner of match state, factions, HP, damage, cooldowns, shields, Energy and outcomes |
| Symmetric PvP MVP 2.6 | Merged | Both PLAYER and BOSS join as real Zoro fighters; equal faction rules, role stats and Ultimates |
| SimulationAdapter | Implemented | Independent local simulation path; must remain usable while TikTok is offline |
| TikTokAdapter foundation | Merged | Server-side CHAT normalization and GameEngine routing; LIKE/GIFT telemetry, dedupe, status and bounded reconnect |
| Optional TikTok connector package | Not installed | \`tiktok-live-connector@2.5.0\` is AGPL-3.0-only; explicit owner license approval is required |
| Real TikTok LIVE session | Not verified | No controlled LIVE session has been tested |
| Real gift economy | Deferred | No Energy reward for real gifts; per-gift mapping/balance requires approval |
| Persistence | Not implemented | Match state is in memory and resets when backend restarts |
| Admin authentication | Not implemented | Keep backend loopback-only; do not expose to LAN/Internet |
| Browser/Spine/GPU acceptance | Pending | Manual checks listed in NEXT_STEPS.md |
| TikTok LIVE Studio capture | Pending | Must inspect the actual 16:9 stream preview |

## MVP 2.6 — accepted gameplay contract

- PLAYER/P/JOIN creates a Player-faction Zoro fighter.
- BOSS/B creates a Boss-faction Zoro fighter. Boss is not a spectator-only supporter role in this mode.
- Both factions use the same Warrior, Guardian and Healer roles, HP, damage, cooldown, auto-combat, healing, shields and Ultimate rules.
- The old privileged 25k-HP attacking NPC model is superseded.
- Attack/skill target the opposing faction; heal/defend affect the actor's own faction according to GameEngine rules.
- Both factions can earn simulated Energy; real TikTok gifts do not inherit the simulated +20 Energy behavior.
- Up to six fighters per faction are visible concurrently; participants beyond the visual cap remain in server-side match state.
- Detailed contract and manual checklist: [MVP-2.6.md](MVP-2.6.md).

## MVP 3 — TikTok LIVE adapter foundation

- TikTokAdapter is an input adapter only. It normalizes platform payloads and routes recognized CHAT commands through the shared GameCommandRequest/GameEngine path.
- SimulationAdapter remains separate and functional without TikTok.
- CHAT, LIKE and GIFT payloads are normalized; stable platform IDs remain strings to preserve 64-bit precision.
- LIKE totals/milestones are deduplicated telemetry only.
- Streakable GIFT events are counted only when completed and deduplicated; they are telemetry only.
- Reconnect is bounded with exponential backoff; offline/stream-end state and safe status summaries are exposed.
- Dashboard has connect/disconnect controls and status counters.
- The candidate connector is dynamically loaded only when requested. It is not a dependency in package.json/package-lock due AGPL-3.0-only licensing.
- Detailed contract and manual plan: [TIKTOK_INTEGRATION.md](TIKTOK_INTEGRATION.md).

## Automated verification

Latest main workflow: [GitHub Actions run 42575258328](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/42575258328).

- Unit/integration tests: **39 passed, 0 failed**.
- TypeScript typecheck: **passed**.
- Vite production build: **passed**.

These results verify the automated CI pipeline only. They do not prove browser rendering, Windows behavior, GPU performance, a real TikTok LIVE connection, or LIVE Studio capture.

## P0 protocol regression work — 2026-11-09

- Added Socket.IO integration coverage for 1v1, 3v3, 6v6 and 8v8; server-authoritative full-roster snapshots after display reconnect, and reset synchronization. CI [run 42578555402](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/42578555402) on commit `4a826b79b8347e813851cbc7b0edfa63f67a73b1` verified `npm test` 40/40 passed, `npm run typecheck` passed, and `npm run build` passed.
- **NOT RUN:** manual Windows/Chrome/Edge, Spine/WebGL, target resolution/viewport, 12-GPU-context FPS and TikTok LIVE Studio stream preview. No P0 acceptance claim is made.

**Newest checked automated regression evidence:** 40 passed, 0 failed on commit `4a826b79`; the older 39-test workflow above remains a historical baseline rather than the latest test coverage. Manual gates are still pending.

## Outstanding acceptance gates

1. **P0 — Visual/gameplay:** Chrome/Edge 1v1, 3v3 and 6v6; both faction fighters; animation order; target-specific hit/heal/shield/Ultimate effects; roster rotation; reset/reconnect.
2. **P0 — Display/performance:** 16:9 at 1366×768 and 1920×1080 plus narrow viewport; up to 12 Spine/WebGL instances; no clipping/overlap; record FPS/GPU observations.
3. **P0 — Broadcast:** capture only \`/game\` in TikTok LIVE Studio and verify the actual stream preview.
4. **P1 — License:** owner explicitly accepts or rejects AGPL-3.0-only connector terms. Do not install before acceptance.
5. **P2 — Real LIVE:** only after compatible connector/provider approval, test a controlled LIVE, CHAT/LIKE/GIFT, duplicates, reconnect, stream end and Simulation fallback.
6. **Deferred — Gift balance:** define and approve a per-gift ID/value/streak/faction mapping before any real-gift gameplay reward.

## Security and operational limitations

- Backend binds to loopback by default and has no admin authentication. Never expose it to LAN/Internet before auth and deployment hardening.
- Match state is in memory; backend restart resets the match.
- Never commit \`.env\`, signing keys, TikTok cookies, session IDs or access tokens.
- Do not log raw signed URLs or credentials.
- Keep all gameplay decisions in GameEngine; clients render server-authoritative snapshots/events.

## Local commands

Requirements: Node.js \`^20.19.0 || >=22.12.0\`.

~~~bash
npm ci
npm run dev
npm test
npm run typecheck
npm run build
~~~

On Windows, \`run.bat\` starts the development workflow.

## Documentation ownership

- NEXT_STEPS.md: authoritative next task and acceptance order.
- PROJECT_STATUS.md: authoritative current implementation/verification snapshot.
- DECISIONS.md: accepted product and technical decisions.
- DEVELOPMENT_LOG.md and CHANGELOG.md: append-only history.
- TIKTOK_INTEGRATION.md and MVP-2.6.md: specialist contracts and acceptance plans.