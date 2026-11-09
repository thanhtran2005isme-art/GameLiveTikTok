# Product and Architecture Decisions

Record decisions that affect product direction or architecture. Do not silently reverse an accepted decision.

## ADR-001 — Web game, not native app
- **Date:** 2026-11-04
- **Decision:** develop a browser game running locally on the streamer's PC.
- **Reason:** quick iteration, easy capture through TikTok LIVE Studio, no install required for viewers.
- **Status:** Accepted.

## ADR-002 — LIVE Studio is the broadcast layer
- **Date:** 2026-11-04
- **Decision:** browser runs the game; TikTok LIVE Studio captures and streams the Game Display.
- **Reason:** keep gameplay independent from streaming software.
- **Consequence:** separate /game from the admin Dashboard.
- **Status:** Accepted.

## ADR-003 — Landscape 16:9
- **Date:** 2026-11-04
- **Decision:** game display uses landscape 16:9.
- **Reason:** wider arena, large Boss, multiple avatars and effects.
- **Consequence:** validate readability when landscape video is viewed on a phone in portrait orientation.
- **Status:** Accepted.

## ADR-004 — Phaser 3 for the first game renderer
- **Date:** 2026-11-04
- **Decision:** integrate Phaser 3 into React.
- **Reason:** browser-based 2D/2.5D prototype with scenes and game loop.
- **Consequence:** React handles Dashboard/state presentation; Phaser renders arena and effects.
- **Status:** Accepted for MVP.

## ADR-005 — Simulation before TikTok integration
- **Date:** 2026-11-04
- **Decision:** implement and test gameplay using simulated events first.
- **Reason:** avoid tying early development to an unofficial, changeable connector.
- **Consequence:** event normalization and Simulation Adapter are required.
- **Status:** Accepted.

## ADR-006 — Separate Dashboard and Game Display
- **Date:** 2026-11-04
- **Decision:** / is the streamer Dashboard; /game is the clean capture surface.
- **Reason:** admin controls should never appear on stream.
- **Consequence:** the backend broadcasts snapshots to both clients through Socket.IO.
- **Status:** Accepted.

## ADR-007 — Server authoritative match state
- **Date:** 2026-11-04
- **Decision:** server owns Boss HP, damage, cooldowns, roster and match results.
- **Reason:** avoid client divergence and prepare for many incoming viewer events.
- **Status:** Implemented in MVP 2.

## ADR-008 — TikTok adapter is replaceable
- **Date:** 2026-11-04
- **Decision:** game rules must not depend directly on a TikTok library payload.
- **Reason:** community connector behavior/protocol can change.
- **Consequence:** normalize to internal commands and retain SimulationAdapter.
- **Status:** Accepted.

## ADR-009 — Socket.IO is the MVP realtime transport
- **Date:** 2026-11-04
- **Decision:** Dashboard and Game Display are independent Socket.IO clients.
- **Reason:** they must see one server-owned match state; BroadcastChannel only covered tabs in one browser.
- **Consequence:** Vite proxies /socket.io to the Node backend in dev.
- **Status:** Implemented.

## ADR-010 — MVP 2 backend is local and in-memory
- **Date:** 2026-11-04
- **Decision:** bind backend to 127.0.0.1 and keep match state in process memory for MVP 2.
- **Reason:** streamer runs one local machine; keep first backend iteration simple.
- **Consequence:** restart resets the match; no LAN/Internet exposure until admin auth and persistence are added.
- **Status:** Accepted for MVP 2.


## ADR-011 — Reuse Zoro Hero 69 with the matching Spine 3.8 runtime
- **Date:** 2026-11-04
- **Decision:** keep the existing exports in 69/ and load the JSON, atlas and all four texture pages directly in the web game.
- **Reason:** the skeleton is exported from Spine 3.8.75. Use a matching 3.8 runtime rather than an unsupported major/minor conversion.
- **Implementation:** official spine-ts 3.8 WebGL Player on a transparent DOM canvas over the Phaser 3 canvas; the official 3.8 branch has no Phaser backend.
- **Consequence:** Phaser still renders the arena; Spine renders Zoro separately above it. Vite serves the source assets in development and emits them for production.
- **Status:** initial integration added; visual validation pending.


## ADR-012 — Keep animation inspection in a separate browser gallery
- **Date:** 2026-11-04
- **Decision:** provide a standalone `/zoro-test` route for testing Hero 69 animation clips before changing gameplay mappings.
- **Reason:** inspect the legacy Spine 3.8.75 model independently from match events, Phaser scene state and backend commands.
- **Implementation:** reuse the same Spine 3.8 WebGL Player, existing Vite asset URLs and one model instance; expose all 14 clips with loop / one-shot and replay controls.
- **Consequence:** visual defects can be isolated from gameplay bugs. The gallery does not send Socket.IO messages or alter GameEngine state.
- **Status:** implemented; manual browser visual validation pending.


## ADR-013 — Two viewer factions with side-specific gift Energy
- **Date:** 2026-11-06
- **Decision:** viewers choose either the Player fighter faction or the Boss supporter faction for each round. Their faction cannot change until the next round.
- **Reason:** create a meaningful choice and competition between two groups while preserving the cooperative Boss battle for Player fighters.
- **Implementation:** PLAYER/P/JOIN creates a fighter; BOSS/B creates a supporter only. Simulated gifts add 20 Energy to the chosen faction. Player Energy at 100 triggers TEAM ULTIMATE; Boss Energy at 100 triggers Hắc Ám Nova. Each side has separate contribution ranking.
- **Consequence:** Boss supporters do not count as Player fighters and cannot use Player combat commands. Real TikTok gifts will be mapped to this system only after the LIVE adapter is implemented.
- **Status:** implemented in Simulation Mode; game balance and visual effects require playtesting.

## ADR-014 — Temporary shared Zoro model with a character registry
- **Date:** 2026-11-06
- **Decision:** all Player fighters initially use the same Hero 69/Zoro Spine model. The model ID is stored on each fighter and resolved through a central character registry.
- **Reason:** reuse the available model now while allowing more characters to be added later without coupling combat rules to specific assets.
- **Implementation:** `characterId: 'zoro'`, `src/game/characterModels.ts`, individual Spine animation instances per visible fighter.
- **Consequence:** Game Display renders up to six Zoro fighters concurrently; all players remain in server combat calculations. Boss supporters do not render as fighters.
- **Status:** implemented; browser/LIVE Studio visual and performance validation pending.

## ADR-015 — Symmetric Player/Boss PvP (2026-11-09)
- Both sides must own actual fighters and follow identical role, health, cooldown and Ultimate rules.
- BOSS/B joins with a Zoro fighter, not a spectator-only supporter.
- 25k-HP NPC attacks are removed in this PvP mode; winner is based on elimination or timed aggregate HP percentage.
- Keep one server-authoritative GameEngine and the SimulationAdapter while the TikTok connector is absent.
- Status: implemented and CI verified in Draft PR #1; manual WebGL/LIVE Studio validation pending.
