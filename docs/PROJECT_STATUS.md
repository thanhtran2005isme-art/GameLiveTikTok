## 2026-11-09 — P2 / MVP 3 TikTok adapter foundation

**Branch:** feat/mvp3-tiktok-live-adapter (stacked on Draft PR #1 / P1 visual branch).

- Added a platform-neutral TikTokAdapter; it submits parsed CHAT commands to the existing authoritative GameEngine. SimulationAdapter remains separate.
- Extracted a shared comment-command parser so Simulation and TikTok use the same aliases.
- Added modern nested CHAT / LIKE / GIFT payload normalization. Platform user IDs remain strings; missing stable IDs/message IDs are ignored.
- LIKE totals are deduplicated and batched into configurable telemetry milestones. No Energy reward is assumed.
- Streakable GIFT packets are counted only at repeatEnd === 1, deduplicated by group/message ID, and recorded as telemetry only. Real gifts do not inherit the demo +20 Energy rule.
- Added bounded reconnect with exponential backoff, offline/stream-end handling, status broadcasts, throttled Dashboard updates and safe error summaries.
- Added Dashboard connect/disconnect controls, TikTok status counters, optional server-side .env configuration and health diagnostics.
- Connector tiktok-live-connector@2.5.0 is dynamically loaded only when requested. It is not added to package.json or package-lock because its package license is AGPL-3.0-only and the repository has no root license decision.
- Automated fake-connection tests cover command routing, IDs, dedupe, likes, gift streaks and reconnect.

**Validation:** CI PASS — 39/39 tests, TypeScript PASS, production build PASS (commit 4133464).

**Not complete yet:** optional connector package is not installed pending explicit AGPL-3.0-only license acceptance; no controlled LIVE session has been tested; gift-to-Energy balance mapping is intentionally deferred; no TikTok session cookies are used.

## 2026-11-09 — FE P1 complete in Draft PR #1

- Backend supportEvents now identifies actual HEAL/DEFEND source, target, amount and sequence. Shield caps send the actual granted amount.
- Independent Zoro animation queues preserve ordering of Attack/Skill/Damage/Heal/Defend and symmetric Ultimate events; dead/win/lose states take precedence; buffered animations flush after Spine finishes initializing.
- Boss-side Zoro models mirror toward Player; Phaser hit/heal/shield/Ultimate effects anchor to the correct fighter using shared coordinates.
- More than 6 fighters per side: rotate a living-priority group of 6 every 10 battle seconds; invisible participants remain in server combat.
- /game uses one main team HP/Energy HUD, a compact viewer-command strip, and end-of-round scoreboard showing HP, survivors, damage, healing, remaining shield and Gift contribution.
- CI implementation run 42562437228 passed 34/34 tests, TypeScript and build.
- Still required before merge: Chrome/Edge 1v1/3v3/6v6 visual review; actor rotation; correct combat/support popup; both Ultimate VFX; 16:9 TikTok LIVE Studio capture; 12-instance GPU/FPS test; reconnect and reset.
- No real TikTok LIVE adapter.

---

# Project Status

## MVP 2.6 — Symmetric Two-Faction PvP (current, 2026-11-09)

**Branch:** feat/mvp2-6-symmetric-factions · **Draft PR:** [#1](https://github.com/thanhtran2005isme-art/GameLiveTikTok/pull/1) · **CI:** [22 tests, typecheck, build PASSED](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/42557750977).

**This supersedes earlier Boss-25k-HP co-op rules documented below.** PLAYER/P/JOIN and BOSS/B now each create a real 100-HP Zoro fighter. Both sides share the same Warrior, Guardian and Healer roles, cooldowns, attacks, skills, heals, shields and gift-driven Ultimate. Azrael is no longer an attacking privileged NPC; the game is a symmetric two-team battle.

- Same-role damage is identical on each team: normal attacks Warrior 16 / Guardian 13 / Healer 10; skills Warrior 30 / Guardian 24 / Healer 20.
- 100 Energy from five simulated GIFTs triggers an Ultimate dealing 24 raw damage to every surviving opponent before shield absorption, for either faction.
- Win by eliminating the opposing team. At 180-second timeout, compare aggregate percentage HP; equal percentages mean DRAW.
- Up to six Zoro fighters from each team are shown together in Game Display. Nonvisible participants still have server-side combat state.
- Simulation Mode alternates virtual Player and Boss fighters; TikTok LIVE is still NOT connected.
- No database or admin authentication; keep backend on loopback.
- **Required before merge:** manual Chrome/Edge Spine rendering and 16:9 TikTok LIVE Studio capture/performance testing.

Read [MVP-2.6.md](MVP-2.6.md). Historical previous-MVP sections below are retained for reference.

---


**Updated:** 2026-11-04  
**Branch:** main  
**Phase:** MVP 2.3 — server-authoritative auto-combat  
**Repository:** https://github.com/thanhtran2005isme-art/GameLiveTikTok

## Summary

Boss Battle LIVE is a browser game for TikTok streamers. The game runs on the streamer's PC, uses a separate landscape 16:9 Game Display, and is captured in TikTok LIVE Studio. The current system has a Node.js authoritative game server and a SimulationAdapter. Real TikTok LIVE events are not connected yet.

## Component status

| Component | Status | Notes |
|---|---|---|
| React + Vite + TypeScript | Implemented | Frontend |
| Windows launcher | Implemented | Root `run.bat` checks Node.js/dependencies and starts `npm run dev` |
| Phaser 3 | Implemented | Arena renderer; Zoro Spine canvas is layered above it; audio disabled until game sound effects are added |
| Dashboard / | Implemented | Sends admin and simulation commands via Socket.IO |
| Game Display /game | Implemented | Connects separately and receives server snapshots |
| Node.js + TypeScript backend | Implemented | Default 127.0.0.1:3001 |
| Socket.IO 4.8.4 | Implemented | Shared typed event contracts |
| Server-authoritative match state | Implemented | GameEngine is source of truth |
| SimulationAdapter | Implemented | Manual controls + timed virtual viewers; all events reuse GameEngine command path |
| Simulation Mode dashboard | Implemented | Select 3/6/9/12 bots and auto events; manual TikTok-style chat box parses JOIN/A/S/H/D/GIFT and shows ignored/rejected/applied comments |
| TikTok LIVE mode | Not connected | Explicit unavailable state; no API credentials required for local simulation |
| Serial event queue | Implemented | Maximum 500 pending events |
| Event deduplication | Implemented | Event ID cache, 60-second TTL, capped at 10,000 |
| Global rate limit | Implemented | 40 commands/second |
| Structured JSON logs | Implemented | Server match/command events |
| Individual player HP and shield | Implemented | Per-player state |
| Warrior / Healer / Guardian | Implemented | Auto-balanced role assignment; each role has a distinct offensive skill |
| Player cooldowns | Implemented | ATTACK, SKILL, HEAL, DEFEND |
| Boss regular attack | Implemented | Single target, every 5 seconds |
| Boss special skill | Implemented | Hắc Ám Nova every third Boss attack |
| Dashboard ↔ Game Display | Verified by integration test | Two Socket.IO clients receive shared server snapshot |
| Unit/integration tests | Verified | 20/20 passed, including virtual viewer creation, chat event forwarding, Socket.IO start/stop and auto-combat |
| TypeScript typecheck | Verified | GitHub Actions passed |
| Production build | Verified | GitHub Actions passed |
| TikTok LIVE connector | Not started | No real LIVE connection |
| Persistent storage | Not started | Backend state is in memory |
| Admin authentication | Not started | Loopback-only use currently |
| Zoro Hero 69 model | Initial integration | Spine 3.8.75 JSON + atlas + four PNG pages; browser visual check pending |
| Zoro Animation Gallery `/zoro-test` | Implemented | Separate React route, one Spine 3.8 player, 14 animation controls, loop/play-once toggle and replay; manual browser inspection pending |
| Player combat animation | Implemented | Phaser animates each event from the authoritative combat-event stream |
| Automatic player combat | Implemented | Players attack on a role cadence and trigger role skills automatically during BATTLE; up to 16 due actions per server tick |
| Boss art | Placeholder | Boss remains Phaser Graphics art |
| Manual Windows test | Not verified | Needs user confirmation |
| TikTok LIVE Studio capture | Not verified | Needs user confirmation |

## Zoro Animation Gallery

- Standalone route: `/zoro-test`; Dashboard includes a link named **ZORO ANIMATION LAB**.
- Uses the same official Spine 3.8 WebGL Player and the existing Vite-served `/assets/zoro/` source files; the original `69/` exports are not modified or duplicated.
- Exposes all 14 JSON animations: `idling`, `standby`, `run`, `beat`, `rise`, `swipe`, `damage`, `dead`, `win`, and `skill1`–`skill5`.
- Supports looping, one-shot playback and replay of the selected animation. Loading failures are shown in the preview panel.
- This page is isolated from Socket.IO, Phaser and GameEngine. It does not send gameplay actions or modify match state.
- Visual correctness is not yet verified; manually inspect each clip in a browser, especially the five skills and the legacy 3.8.75 compatibility workaround.

## TikTok-style comment simulator

- Dashboard includes a nickname field, text-comment composer and local chat history.
- Backend recognizes JOIN/THAM GIA, A/ATTACK/ĐÁNH/TẤN CÔNG, S/SKILL/TUYỆT KỸ, H/HEAL/HỒI MÁU, D/DEF/DEFEND/KHIÊN/PHÒNG THỦ, and GIFT/QUÀ aliases at the beginning of a comment.
- Recognized comments pass through the existing GameEngine command validation, cooldown, queue and rate-limit path. Ordinary comments are displayed as ignored and do not affect gameplay.
- A normalized nickname maps to one stable local simulation identity. This is not a TikTok platform user ID.
- Direct action buttons remain available under a collapsed quick-test section.

## Phaser audio policy

- `src/game/GameCanvas.tsx` sets `audio.noAudio: true` because the current game has no sound assets or sound effects.
- This selects Phaser's no-audio sound manager and avoids creating a Web Audio `AudioContext` that the game does not use.
- When sound effects are introduced, remove this setting deliberately and test browser autoplay, focus/blur, and React mount/unmount behavior.

## Zoro asset integration status

- Source folder: 69/ (kept unchanged).
- Runtime: official Spine 3.8 Player/WebGL, pinned to upstream branch commit 8b4844bd4b193ba9e54487ed397a777993cbad56.
- Vite serves the skeleton JSON, atlas and four texture pages in development and emits them into production output.
- Animation mapping: JOIN → rise, ATTACK → swipe, SKILL → skill4, HEAL → skill3, DEFEND → skill2, GIFT → skill1, team damage → damage, VICTORY → win, DEFEAT → dead.
- The Spine Player uses a separate transparent canvas layered over Phaser 3; the official 3.8 branch does not include a Phaser backend.
- Runtime now has an asset-specific JSON compatibility exception for the legacy 3.8.75 export; the binary parser guard is unchanged.
- The official runtime rejects 3.8.75 because that patch had export bugs. This model currently has no IK, transform or path constraints, but animation visuals must still be inspected.
- Browser visual validation and LIVE Studio capture: pending.

## Previous verified CI baseline

[GitHub Actions run 41766473845](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/41766473845), on the current repository tree (MVP 2 code from [18c4bda](https://github.com/thanhtran2005isme-art/GameLiveTikTok/commit/18c4bda101e2c9c0ae0bd8f99f4757cfb64ebfca)):
- Dependency installation: Passed.
- Unit and integration tests: 13 passed, 0 failed.
- TypeScript: Passed.
- Vite production build: Passed.

## Current Simulation Mode validation

[Final CI run 41793164950](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/41793164950) on commit [fd3885c](https://github.com/thanhtran2005isme-art/GameLiveTikTok/commit/fd3885c5c4f61f4e0fcfb57adc85cc3a1c559ad5) passed dependency installation, 20 unit/integration tests, TypeScript typecheck and Vite production build.

[CI run 41792748835](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/41792748835) on commit [685f86d](https://github.com/thanhtran2005isme-art/GameLiveTikTok/commit/685f86de90b65158e8e904b9874fc2787a9d14a1) passed dependency installation, 19 unit/integration tests, TypeScript typecheck and Vite production build. Manual browser validation of the Simulation Mode controls is still required.

## Current auto-combat validation

[CI run 41791844486](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/41791844486) on commit [f3e91a7](https://github.com/thanhtran2005isme-art/GameLiveTikTok/commit/f3e91a719232a144636a8c3d5bd4da5bbd2b3025) passed dependency installation, 17 unit/integration tests, TypeScript typecheck and production build. Browser animation and LIVE Studio visuals still require manual confirmation.

## Current technology

Implemented:
- React, TypeScript, Vite, Phaser 3.
- Node.js, Socket.IO and shared typed contracts.
- Serial event queue, event deduplication, rate limiting and structured logs.

Planned:
- TikTok connector adapter.
- Persistent storage / match history.
- Admin authentication if host binding ever expands beyond loopback.
- Production sprites and animations.

## Runtime/API

- Dashboard: http://127.0.0.1:5173/
- Windows startup: double-click `run.bat` in repository root.
- Game Display: http://127.0.0.1:5173/game
- Backend health via Vite proxy: http://127.0.0.1:5173/api/health
- Backend direct health: http://127.0.0.1:3001/api/health
- Snapshot endpoint: http://127.0.0.1:3001/api/snapshot

## Limitations and security

1. Match state is in memory; restarting backend resets the current match.
2. Backend binds to 127.0.0.1 by default; no admin authentication exists. Do not expose to LAN or Internet.
3. SimulationAdapter derives demo identity from nickname; real TikTok stable identity is not connected.
4. GIFT is a simulation event that adds team energy; it is not a real TikTok gift.
5. Boss art remains a Phaser Graphics placeholder. Player fighters are procedural Phaser characters with combat movement/VFX; Zoro uses the Spine overlay.
6. No manual Windows/browser or TikTok LIVE Studio test has been confirmed.

## MVP checklist

- [x] MVP 1 — browser prototype and capture-only display.
- [x] MVP 2 — authoritative backend, Socket.IO, combat rules, queue, dedupe, rate limit, tests and CI.
- [ ] User verifies MVP 2 on Windows.
- [ ] User verifies TikTok LIVE Studio capture.
- [ ] MVP 3 — TikTok LIVE connector.
- [ ] MVP 4 — gift mapping, production animation and more Boss content.
- [ ] MVP 5 — persistence, analytics and production hardening.

Update status with the affected component, commit, exact test result and remaining work.


## 2026-11-06 — Two factions and shared Zoro fighters

| Component | Status | Notes |
|---|---|---|
| Player / Boss factions | Implemented | PLAYER/P/JOIN creates a fighter; BOSS/B creates a supporter-only record; faction is locked for the round |
| Faction gift Energy | Implemented in Simulation | +20 Energy and contribution points to the chosen side; 100 Player Energy triggers TEAM ULTIMATE; 100 Boss Energy triggers Hắc Ám Nova |
| Faction supporter rankings | Implemented | Dashboard displays separate Player and Boss member counts and top contributors |
| Shared Zoro fighter model | Initial implementation | Every Player fighter receives `characterId: zoro`; up to six individual Spine instances render from the same Hero 69 assets |
| Character model extension point | Implemented | `src/game/characterModels.ts` maps asset URLs and animation names for future model IDs |
| Real TikTok gifts | Not connected | Current GIFT is a text simulation command, not a platform gift event |
| Browser / LIVE Studio visual validation | Pending | Verify six Zoro renders, animation mapping, 16:9 readability and GPU stability |

The current `MAX_VISIBLE_PLAYERS` is 6 to limit concurrent Spine/WebGL instances. This is only a rendering cap: every Player fighter is still stored and simulated server-side. Boss supporters are separate faction members, not combat fighters.
