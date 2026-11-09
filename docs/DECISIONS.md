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
- **Status:** Accepted.

## ADR-009 — Localhost-first server security
- **Date:** 2026-11-04
- **Decision:** bind the game server to loopback by default.
- **Reason:** the Dashboard has no admin authentication yet.
- **Consequence:** do not expose the server to LAN/Internet until authentication and authorization are implemented.
- **Status:** Accepted.

## ADR-010 — Match state starts in memory
- **Date:** 2026-11-04
- **Decision:** keep match state in backend memory for the prototype.
- **Reason:** validate gameplay before defining persistence semantics.
- **Consequence:** backend restart resets the current match; persistence requires a separate product decision.
- **Status:** Accepted for prototype.

## ADR-011 — Spine model is rendered in a separate WebGL layer
- **Date:** 2026-11-05
- **Decision:** use the official Spine 3.8 WebGL Player in a transparent canvas layered over Phaser.
- **Reason:** the official 3.8 runtime has no Phaser renderer integration.
- **Status:** Implemented; manual visual verification pending.

## ADR-012 — Dedicated Zoro animation gallery
- **Date:** 2026-11-06
- **Decision:** provide a standalone /zoro-test route for testing Hero 69 animation clips before changing gameplay mappings.
- **Reason:** inspect the legacy Spine 3.8.75 model independently from match events, Phaser scene state and backend commands.
- **Status:** Implemented; manual browser visual validation pending.

## ADR-013 — Two viewer factions with side-specific gift Energy
- **Date:** 2026-11-06
- **Decision:** earlier MVP used Player fighters and Boss supporters, with simulated gift Energy.
- **Status:** Historical; superseded by ADR-015.

## ADR-014 — Temporary shared Zoro model with a character registry
- **Date:** 2026-11-06
- **Decision:** all fighters initially use the same Hero 69/Zoro Spine model. The model ID is stored on each fighter and resolved through a central character registry.
- **Reason:** reuse the available model now while allowing more characters to be added later without coupling combat rules to specific assets.
- **Implementation:** `characterId: 'zoro'`, `src/game/characterModels.ts`, individual Spine animation instances per visible fighter.
- **Status:** Implemented; browser/LIVE Studio visual and performance validation pending.

## ADR-015 — Symmetric Player/Boss PvP (2026-11-09)
- Both sides must own actual fighters and follow identical role, health, cooldown and Ultimate rules.
- BOSS/B joins with a Zoro fighter, not a spectator-only supporter.
- 25k-HP NPC attacks are removed in this PvP mode; winner is based on elimination or timed aggregate HP percentage.
- Keep one server-authoritative GameEngine and the SimulationAdapter while the TikTok connector is not live-verified.
- **Status:** Implemented and merged into main via PR #1; manual WebGL/LIVE Studio validation pending.

## ADR-016 — Direct-to-main development workflow (2026-11-09)

- **Decision:** all future project work is performed directly on the existing `main` branch. Do not create feature/fix/release branches, worktree branches or pull requests for routine work.
- **Reason:** explicit repository-owner workflow preference.
- **Required safeguards:** inspect working-tree changes before syncing; fast-forward main only; preserve uncommitted work; make small scoped commits; run unit/integration tests, typecheck and production build; record manual acceptance separately; never force-push or rewrite history.
- **Consequence:** direct-to-main does not mean unreviewed or untested code. The same engineering, security, regression and documentation gates remain mandatory.
- **Status:** Accepted; documented in root AGENTS.md and docs/AI_HANDOFF_PROMPT.md.

## ADR-017 — Simulation-only runtime; TikTok LIVE integration deferred (2026-11-09)

- **Decision:** the active application must run in Simulation Mode only. Do not connect to TikTok LIVE in the current phase.
- **Runtime contract:** SimulationAdapter is the only active input adapter. The server must not instantiate TikTokAdapter or TikTokLiveConnectorProvider, expose TikTok connect/disconnect UI or Socket.IO events, load TikTok credentials, or auto-connect.
- **Retention:** keep TikTokAdapter source and isolated unit tests for possible future work; do not delete or wire them into runtime without a new explicit owner request.
- **Capture distinction:** TikTok LIVE Studio may still capture the local /game window. This does not authorize a TikTok API connection.
- **Reason:** finish and validate gameplay/presentation using deterministic local simulation before adding external platform dependencies.
- **Required safeguards:** expose inputMode: "simulation" in health status, add regression coverage proving no runtime TikTok adapter is initialized, and keep Simulation Mode fully functional.
- **Status:** Accepted; supersedes any prior next-step instruction to connect or validate a real TikTok LIVE session in the current phase.
