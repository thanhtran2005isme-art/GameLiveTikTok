# Changelog

## 2026-12-30 — Tarot LIVE product specification accepted
- Pivoted branch `tiktok-live-game-2` from the inherited Boss Battle prototype to a separate Tarot LIVE project.
- Defined FREE (3 cards), PRIORITY (1–9 coins, 3 cards) and PREMIUM (10+ coins, 5 cards with detailed interpretation).
- Accepted queue fairness: two paid readings then one FREE when the free queue is waiting; FIFO fallback when a lane is empty.
- Accepted unlimited readings per viewer; every request is a distinct ticket.
- Documented topics, public-comment privacy, 3D host dealing flow, Simulation Mode and acceptance tests.
- No Tarot runtime features are claimed as implemented yet.


## 2026-12-30 — Tarot Queue Manager foundation
- Added shared Tarot types and deterministic QueueManager.
- Implemented FREE FIFO, PREMIUM-before-PRIORITY ordering, FIFO within tier and 2-paid-to-1-free fairness.
- Implemented 1–9 coin PRIORITY (3 cards) and 10+ coin PREMIUM (5 cards, detailed).
- Added gift accumulation, oldest-waiting-ticket upgrades and pending gift credit.
- Gifts do not mutate active readings; viewers can submit unlimited requests.
- Added duplicate event-ID protection and 23 targeted tests.
- Added dedicated paid-tier sequence so upgraded requests join the tail of their new tier.
- Added CI trigger for the Tarot branch.


## 2026-12-30 — TarotDeck and ReadingEngine
- Added the complete 78-card catalogue and original local SVG card faces.
- Added upright/reversed keywords and meanings.
- Added cryptographically secure no-repeat draw.
- Added 3-card FREE/PRIORITY and 5-card PREMIUM reading generation.
- Added topic-specific spreads for six topics and reading synthesis.
- Added deck asset and reading-engine tests.
- Domain modules are not yet connected to runtime or UI.
- CI run [52697659658](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/52697659658) passed 84/84 tests, typecheck, production build and startup checks.

 
## 2026-12-30 — PREMIUM interpretation depth
- Added per-position context and a longer reflective next-step prompt to PREMIUM readings.
- Added regression coverage; CI run [52698191864](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/52698191864) passed 85/85 tests and all build checks.

## 2026-12-30 — P2 Tarot Simulation Mode
- Added server-authoritative TarotSession and Socket.IO event handlers.
- Added comment and gift simulation; 1–9 coins => PRIORITY, 10+ => PREMIUM.
- Added gift repeat count and pending credit behavior.
- Added Tarot Dashboard at `/` with two queue lanes and Next/Reveal Next/Finish controls.
- Added 9:16 live overlay at `/tarot-live` with progressive card reveals.
- Preserved legacy Boss Battle dashboard at `/boss`.
- Added session unit tests and Socket.IO dashboard-to-overlay integration coverage.
- CI run [52700683366](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/52700683366) passed 96/96 tests, typecheck, production build, startup smoke and Windows launcher smoke.


## 2026-12-30 — P3 host/dealing prototype
- Added animated host stage with the available Spine 2D fallback.
- Added perspective deck/table, per-card travel and flip animations.
- Kept reveal count controlled by the server.
- Documented missing GLB model as a blocker for the real 3D character.

- CI run [52713823473](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/52713823473) passed 96/96 tests, typecheck, production build, startup smoke and Windows launcher smoke.

## Original 3D host V1 — Madame Luna
- Replaces the Zoro placeholder with original procedural Three.js meshes, materials, articulated hands, a held deck and animated draw/deal/turn sequence. No external character assets.
- Preview: `/tarot-host-test` (Idle, Shuffle, five target positions, Draw/Deal/Reveal, export GLB). Export uses sampled transform animation clips, not a skinned armature; the exported file can be edited in Blender.
- The live overlay keeps server-authoritative reveal counts and CSS card faces; the 3D hand/card prop is visual only. WebGL failures retain the HTML card display.
- This is a stylized V1; browser visual approval, finger articulation, lip sync and production-grade sculpting are not complete. CI and visual verification must be reported separately.

## 2026-12-31 — P4.1 TikTok LIVE connection
- Pinned the MIT `tiktok-live-connector@2.4.0` provider for the Node 22 runtime.
- Added a Tarot-specific TikTok adapter for comments, gifts, joins, viewer count, likes, follows and shares.
- Added connection controls and live activity feed with user avatar when provided.
- Added gift-streak final-packet handling, deduplication and reconnect.
- Kept comment parsing and queue/gift business rules for P4.2/P4.3.
- P4.1 CI run [52944405545](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/52944405545) passed 126/126 tests and all build/startup checks.


## 2026-12-31 — P4.2 Comment Parser

- Parse all six Tarot topics from explicit Vietnamese commands and documented English aliases.
- Validate real user/message/room identities, enforce short per-user cooldown, and enqueue through TarotSession.
- Display comment processing outcome and counters in Dashboard.
- Keep real gifts telemetry-only; add parser and end-to-end fake connector tests.

## P4.3 — Live gift mapping (2026-12-31)

P4.3 maps completed live gifts to the same `tiktok:<platform ID>` identity as live comments via the server-only `TarotSession.applyLiveGift()`. `TikTokGiftNormalizer.ts` validates gift type, ID, repeat count (1–100000), positive integer diamondCount and a safe integer product. The internal tier unit uses diamondCount × repeatCount as reported by the connector; it is not a payout or verified purchase price. Streakable gifts require repeatEnd and a nonzero group ID; non-streak gifts use their own message ID. Keys are scoped by room, sender and gift ID. Missing or invalid data is rejected visibly, never credited with a guessed amount. QueueManager deduplicates accepted gifts across restarts when SQLite is enabled even after reconnect and adapter cache expiry. Gifts apply to the oldest waiting ticket or become pending credit for a later explicit comment. 1–9 units = PRIORITY (3 cards), 10+ = PREMIUM (5 cards); FREE remains available, two paid then one FREE, no active-reading mutation or draw bias. Pending credit and accepted-event history persist in SQLite at runtime. No real room test has been performed.

## P4.4 — Automatic Reading Runner (2026-12-31)

P4.4 adds a server-owned TarotAutoRunner. Default MANUAL; enable AUTO from Dashboard only when no manual reading is active. Open /tarot-live and enable Luna voice to claim a single overlay lease; AUTO waits for that ready overlay and a queued ticket. Phases PREPARE (personalized greeting/question and shuffle), DEAL (one authorized card at a time), PRESENT (all revealed reading sentences), CLOSE (closing animation) require completion acknowledgement from the owner socket with exact reading ID, step ID, phase and authorized count. Duplicate, stale, wrong-socket and invalid acknowledgements cannot advance. PAUSE lets the current step finish but does not issue another step until RESUME. On voice failure, overlay loss or timeout (120s prepare, 45s deal/close, 600s narration), AUTO pauses with the active ticket preserved; switch MANUAL to recover explicitly. Manual Next/Reveal/Finish are server-blocked in AUTO, including paused mode. No timed fallback silently marks a reading complete. Queue order, gifts, fairness and random card selection stay unchanged. Narration requires enabled browser audio and local VAIS1000; actual browser/WebGL/audio and real LIVE verification are pending. The lease is coordination, not authentication; localhost only.

## P4.5 — SQLite persistence (2026-12-31)

P4.5 local persistence: Node 22.13+ (22.x) or 24+ built-in node:sqlite. Runtime opens data/tarot.sqlite by default (TAROT_DB_PATH override); createGameServer without a path stays in-memory for isolated tests. Single backend writer, WAL, synchronous FULL, versioned checkpoint and optimistic revision check. Each accepted request/gift and start/reveal/finish commits the checkpoint and relevant journal/history in one transaction before returning success. Failed writes roll back the in-memory mutation and return STORAGE_ERROR; restart the backend after storage errors or writer conflicts. Preserves both queues, pending balances, ticket sequences, fairness counter, accepted event IDs, active cards/orientations and authorized reveal count, last completed reading, completed count, accepted-gift journal, completed readings and participant IDs/nicknames. Normal chat, avatars and full viewer roster are not stored. The checkpoint contains growing accepted IDs and is rewritten per mutation; this is a single-process MVP, not a high-throughput multi-instance database. AUTO/MANUAL preference persists, but AUTO always restores paused with no overlay lease. If a reading was active, switch MANUAL and finish the preserved spread; otherwise explicitly resume after enabling overlay voice. Does not persist audio playback time or claim exact-once narration. Dashboard loads the last 20 readings and gifts and counts via /api/tarot/history. Database and WAL are ignored by Git; default directory private on Unix, no encryption, no automated retention or backup; stop backend before copying the SQLite database and any remaining WAL/SHM files, protect local backups. Backend refuses non-loopback HOST; Socket.IO checks origin; Vite denies database files. Remote authentication, retention/deletion controls, long-running load and crash/power-loss validation and real LIVE testing remain outstanding.
