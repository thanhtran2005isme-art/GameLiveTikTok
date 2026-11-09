# Architecture

## MVP 2.6 — Symmetric Two-Faction PvP (current, 2026-11-09)

**Current branch:** `main`. MVP 2.6 symmetric PvP and the MVP 3 TikTokAdapter foundation have been merged. However, the active runtime is now Simulation Mode only by owner decision (ADR-017); the TikTok adapter source is retained but not wired into the server. Current status is maintained in [PROJECT_STATUS.md](PROJECT_STATUS.md).

**This supersedes earlier Boss-25k-HP co-op rules documented below.** PLAYER/P/JOIN and BOSS/B now each create a real 100-HP Zoro fighter. Both sides share the same Warrior, Guardian and Healer roles, cooldowns, attacks, skills, heals, shields and gift-driven Ultimate. Azrael is no longer an attacking privileged NPC; the game is a symmetric two-team battle.

- Same-role damage is identical on each team: normal attacks Warrior 16 / Guardian 13 / Healer 10; skills Warrior 30 / Guardian 24 / Healer 20.
- 100 Energy from five simulated GIFTs triggers an Ultimate dealing 24 raw damage to every surviving opponent before shield absorption, for either faction.
- Win by eliminating the opposing team. At 180-second timeout, compare aggregate percentage HP; equal percentages mean DRAW.
- Up to six Zoro fighters from each team are shown together in Game Display. Nonvisible participants still have server-side combat state.
- Simulation Mode is the only active runtime input. It alternates virtual Player and Boss fighters; TikTok LIVE API integration is paused.
- No database or admin authentication; keep backend on loopback.
- **Required for P0 acceptance (not yet completed):** manual Chrome/Edge Spine rendering and 16:9 TikTok LIVE Studio capture/performance testing.

Read [MVP-2.6.md](MVP-2.6.md). Historical previous-MVP sections below are retained for reference; they are **not the current contract**. Where they mention an attacking Boss NPC or Boss-only spectators, use [MVP-2.6.md](MVP-2.6.md). TikTok integration is deferred; see [TIKTOK_INTEGRATION.md](TIKTOK_INTEGRATION.md) for archived research only.

---


## 1. Current runtime architecture

~~~text
Browser (same origin :5173)
├── / Dashboard (React)
│   └── Socket.IO client
└── /game Game Display (React + Phaser)
    └── Socket.IO client
             │
             │ Vite proxy: /socket.io and /api
             ▼
Node.js backend (127.0.0.1:3001)
├── HTTP health/snapshot endpoints
├── Socket.IO server
├── SimulationAdapter
├── SerialEventQueue
├── GameEngine
│   ├── authoritative match snapshot
│   ├── command validation / cooldown / dedupe
│   ├── player roles / HP / shield
│   └── Boss timer / attacks / Nova
└── Structured JSON logger
~~~

## 2. Current data flow

1. Dashboard and Game Display open independent Socket.IO connections.
2. Every client receives the current game snapshot when it connects.
3. Dashboard sends simulation commands or admin start/reset commands to the backend.
4. The backend validates commands and passes accepted player commands through SimulationAdapter.
5. GameEngine serializes accepted actions through a bounded FIFO queue.
6. Game rules update the authoritative snapshot; the server broadcasts the new snapshot to all clients.
7. Phaser only renders the snapshot; it does not decide damage, HP or match outcomes.

The old BroadcastChannel path is no longer used by the active frontend. The same-origin Socket.IO backend replaces it.

## 3. Current module responsibilities

| File | Responsibility |
|---|---|
| src/App.tsx | Dashboard, Game Display and Socket.IO client hooks |
| src/types.ts | Re-export shared typed contracts |
| shared/types.ts | GameSnapshot, ArenaPlayer, command/result and Socket.IO contracts |
| server/src/adapters/SimulationAdapter.ts | Route simulated actions and parse typed text comments into GameAction |
| src/game/GameCanvas.tsx | Phaser lifecycle in React |
| src/game/ZoroAnimationGallery.tsx | Standalone `/zoro-test` page for inspecting all Hero 69 Spine animations; no backend/gameplay connection |
| src/game/BossArenaScene.ts | Render arena, Boss, avatars, HP/shield indicators and effects |
| server/src/index.ts | Start backend and game ticker |
| server/src/createGameServer.ts | HTTP endpoints, Socket.IO handlers and SimulationAdapter wiring |
| server/src/adapters/SimulationAdapter.ts | Route simulated events to GameEngine |
| server/src/game/GameEngine.ts | Authoritative state, validation, queue, dedupe and global rate limit |
| server/src/game/EventQueue.ts | Serial bounded event queue |
| server/src/game/rules.ts | Combat rules and match transitions |
| server/src/observability/logger.ts | Structured JSON server logs |

## 4. Socket.IO contract

Client → Server:
- game:command — submit player action (eventId, userId, displayName, action).
- admin:start — start a battle from Lobby.
- admin:reset — restore players/Boss and begin next Lobby round.
- simulation:comment:send — submit text and receive the parsed action/result acknowledgement.

Server → Client:
- game:snapshot — authoritative GameSnapshot.
- game:action-result — accepted/rejected command result.
- game:admin-result — start/reset result.
- server:status — backend online status and queue depth.

## 5. Backend safeguards

- Runtime payload validation for event ID, user ID, display name and action.
- Player identity normalized from user ID; simulation currently uses demo identity.
- Duplicate event IDs ignored for 60 seconds (up to 10,000 cached IDs).
- Global command rate limit: 40 events/second.
- Bounded serial queue: 500 pending tasks.
- Per-action cooldowns for ATTACK, HEAL and DEFEND.
- Structured JSON logs for commands, rejected actions and match operations.

These are MVP-level safeguards, not a complete public multi-tenant anti-abuse solution.

## 6. Deferred TikTok integration (not part of current runtime)

~~~text
TikTok LIVE connector (deferred; not loaded)
       ↓
TikTokAdapter source (retained; not instantiated)
       ↓
Normalized GameCommandRequest / internal events
       ↓
Existing GameEngine command pipeline
       ↓
Authoritative snapshot
       ↓
Socket.IO
       ↓
Dashboard + Game Display
~~~

If the owner later requests integration, TikTok payload parsing must stay outside game rules and the connector must remain replaceable. No TikTok event source is active in the current runtime.

## 7. Runtime limitations

- State is in memory; backend restart resets the current match.
- Backend listens on 127.0.0.1 by default.
- There is no admin authentication; do not expose the server to LAN/Internet.
- No persistent database or match history yet.
- TikTokAdapter source exists but is deliberately disconnected; no real LIVE event source is active.


## 8. Zoro Hero 69 Spine rendering

The original Unity/Spine exports remain in folder `69/` and are not modified. The Vite plugin allowlists six source files under `/assets/zoro/` during development and emits them unchanged to `dist/assets/zoro/` during production builds: `Hero_69.json`, `Hero_69.atlas.atlas`, and the four atlas pages `Hero_69.png`, `Hero_692.png`, `Hero_693.png`, `Hero_694.png`.

The skeleton is Spine 3.8.75 (35 bones, 33 slots, one default skin). The multi-page atlas must be loaded in full; loading only its first texture would omit some frames and effects.

Runtime: official `spine-ts` WebGL Player from EsotericSoftware/spine-runtimes branch commit `8b4844bd4b193ba9e54487ed397a777993cbad56`. The matching 3.8 branch contains Player/WebGL but no Phaser backend. Therefore Spine renders to a transparent DOM WebGL canvas layered over the Phaser 3 arena; Phaser continues to own the arena/background.

| Game event/state | Zoro animation |
|---|---|
| Idle / Lobby | `idling` |
| JOIN | `rise`, then `idling` |
| ATTACK | `swipe`, then `idling` |
| HEAL | `skill3`, then `idling` |
| DEFEND | `skill2`, then `idling` |
| GIFT | `skill1`, then `idling` |
| Team HP decreases | `damage`, then `idling` |
| VICTORY | `win` |
| DEFEAT | `dead` |

These first-pass visual mappings do not change game rules, server state or action values. Tune after visual testing. Manual Chrome/Edge and TikTok LIVE Studio checks are still required: transparent compositing, all four texture pages, mapped animations and readability at 16:9. Runtime distribution conditions are recorded in `THIRD_PARTY_NOTICES.md`.


## 9. Spine 3.8.75 compatibility exception

The Hero_69 JSON declares editor version 3.8.75. The official Spine 3.8 runtime deliberately rejects that exact patch version because it contained export defects. This asset has no top-level IK, transform or path constraints and no animation IK timelines. For this asset only, the vendored JSON parser's 3.8.75 rejection is bypassed so parsing can be attempted. The separate binary `.skel` rejection remains unchanged.

This is a compatibility workaround, not a clean re-export. Spine 3.8.76 fixed corrupt JSON/binary export, IK timeline export and JSON ordering issues. If the original `.spine` project becomes available, re-export with Spine 3.8.76 or preferably the latest 3.8 patch (3.8.99) and restore the upstream runtime guard. Until then, visually inspect every animation, especially the skill attacks. Do not apply this exception to other 3.8.75 assets without inspecting their constraints and animations.


## 10. Combat motion and role skills

- `SKILL` is a server-authoritative player action with an 8-second per-player cooldown.
- Warrior Long Trảm deals up to 1,100 damage, Guardian Địa Chấn up to 900, and Healer Thánh Quang up to 780. Actual damage is capped by remaining Boss HP.
- ATTACK and SKILL update the player's accumulated damage and Boss HP in the same authoritative snapshot.
- Phaser detects which player's damage changed, animates that fighter moving from formation to the Boss and back, and renders role-specific hit/skill effects, Boss hit reaction and floating damage numbers.
- The Zoro Spine overlay is positioned on the left so it does not cover the central Boss combat area.
- Dashboard Simulation Mode exposes SKILL. Real TikTok comment parsing and connector integration remain future work.


## 11. Server-authoritative auto-combat

- When a battle starts, each joined living fighter receives staggered `nextAutoAttackAt` and `nextAutoSkillAt` timestamps.
- The server ticker runs auto-combat on every tick, independently from the one-second match countdown and independently from viewer commands.
- Role attack cadence: Warrior 2.7 seconds, Guardian 3.0 seconds, Healer 3.2 seconds. The first role skill triggers after 5.5 seconds; subsequent skills use the 8-second cooldown.
- Auto skills use the same role abilities/damage as manual SKILL: Warrior 1,100, Guardian 900 and Healer 780. Boss HP reaching zero ends the battle immediately.
- Each tick processes up to 16 due player actions. `combatEvents` carries individual actor/action/damage/sequence details so Phaser does not lose simultaneous actions when several fighters attack in one server update.
- Players joining during an active battle are scheduled into the same automatic combat loop. Reset clears their auto schedules; starting the next battle schedules them again.
- Manual ATTACK/SKILL remains available as an optional simulation/test input, not a requirement for continuous combat.


## 12. Simulation Mode and future TikTok input

- Simulation Mode is the default usable input source while TikTok LIVE API is not integrated.
- Dashboard can request 3, 6, 9 or 12 virtual viewers. The SimulationAdapter seeds each viewer through the same JOIN command path used by other inputs.
- While the match is in BATTLE, the adapter emits one chat-like command every 2.5 seconds using a rotating pattern of ATTACK, SKILL, HEAL, DEFEND and GIFT. It pauses event generation in Lobby and after the simulation is stopped.
- All generated events use stable virtual viewer IDs and unique event IDs, then pass through GameEngine's validation, deduplication, cooldown, queue and rate-limit pipeline.
- The simulation status is broadcast to all connected clients. GET /api/health exposes inputMode: 'simulation' and SimulationAdapter status only; there is no TikTok connection status.
- Stopping simulated chat does not remove already joined fighters from the current round; their server-side auto-combat continues until the round ends or is reset.
- TikTok LIVE integration is paused by owner decision. Do not instantiate the adapter, add connect UI/socket events or add credentials until a new explicit owner request.


## 13. Phaser audio policy

The current arena is visual-only and has no sound assets or playback calls. `GameCanvas` sets `audio.noAudio: true`, selecting Phaser's no-audio manager rather than creating a Web Audio context. Re-enable audio only when sound effects are implemented and lifecycle/autoplay behavior has been tested in the React-hosted game display.


## 14. TikTok-style simulated chat input

Dashboard sends raw text plus display name through simulation:comment:send. SimulationAdapter normalizes Vietnamese diacritics and punctuation, recognizes command aliases at the beginning of a comment, and maps them to the existing GameAction contract. Parsed commands are submitted to GameEngine; ordinary chat is acknowledged as IGNORED without affecting gameplay. The acknowledgement returns the original comment, parsed action, result status and message for the LIVE-like chat history.

Nickname is converted to a stable local simulation identity. This is intentionally separate from TikTok platform identity; the real connector must use its own stable platform user ID when implemented.


## 12. Zoro Animation Test Gallery

`/zoro-test` is a standalone React diagnostic route. It creates one instance of the same official Spine 3.8 WebGL Player used by `Hero69Character`, loading the existing `/assets/zoro/Hero_69.json` and `/assets/zoro/Hero_69.atlas.atlas` URLs. The Vite plugin continues to serve and emit the atlas plus all four PNG pages.

The page exposes 14 animation clips and supports loop or one-shot playback and replay. It has no Socket.IO connection, does not mount Phaser and cannot submit game commands. This keeps animation inspection separate from the server-authoritative match. A clip appearing in the gallery is not considered visually validated until it has been inspected manually in Chrome/Edge.


## 13. Two-faction match and shared character model

- `FactionMember` records the viewer's one-side-per-round selection independently of the Player fighter roster.
- `JOIN` / `PLAYER` / `P` creates a Player fighter. `JOIN_BOSS` / `BOSS` / `B` creates a Boss supporter only; a Boss supporter is never inserted into `players`.
- GameEngine locks a viewer's faction after the first selection for the round. Duplicate or cross-faction joins are rejected.
- `GIFT` requires faction membership and adds 20 Simulation Energy and contribution points to only that faction. Real TikTok gift conversion remains future adapter work.
- Player Energy at 100 resolves TEAM ULTIMATE (up to 2,500 Boss damage). Boss Energy at 100 resolves Hắc Ám Nova (35 raw damage to all living Player fighters before their personal shields). Both meters reset after resolving, and the server records the effect sequence for rendering.
- `src/game/characterModels.ts` is the model registry. Each Player fighter stores a `characterId`; the current registry maps every fighter to Zoro/Hero 69. A future model is added by registering its asset URLs and animation mapping, not by changing the GameEngine.
- `ZoroFightersLayer` renders at most six fighters, each with its own Spine 3.8 instance and animation state. Phaser retains arena/Boss rendering and ground shadows. All fighters, including those not currently visible, remain in server-side combat and score calculations.
