# AI handoff — Tarot LIVE

- Repository: https://github.com/thanhtran2005isme-art/GameLiveTikTok
- Required branch: `tiktok-live-game-2`.
- Primary development/broadcast OS: Windows; Node.js 22.13+ (22.x) or 24+; native TikTok LIVE Studio. Preserve Linux support.
- Keep `main` unchanged; it remains the Boss Battle project.
- Read `AGENTS.md` and current project docs before changing code.

## Accepted product rules

- FREE: 3 cards, FIFO, no gift required.
- PRIORITY: gift value 1–9 coins by default, 3 cards.
- PREMIUM: gift value 10+ coins by default, 5 cards and detailed interpretation.
- PREMIUM before PRIORITY; FIFO within a tier.
- At most two paid readings while FREE is waiting, then one FREE.
- If a lane is empty, continue the other.
- Unlimited requests per viewer; every valid request is a separate ticket.
- Gifts upgrade the oldest waiting ticket; if none waits, gift credit is held for the next request.
- Gifts never mutate an active reading or bias card selection.

## Current implementation

- Queue: `server/src/tarot/QueueManager.ts`.
- Deck: `server/src/tarot/TarotDeck.ts` (78 cards with local Rider–Waite–Smith Pamela-A faces).
- Reading engine: `server/src/tarot/ReadingEngine.ts`.
- Server session: `server/src/tarot/TarotSession.ts`.
- Runtime and Socket.IO: `server/src/createGameServer.ts`.
- Dashboard: `src/tarot/TarotDashboard.tsx` at `/`.
- Live overlay: `src/tarot/TarotLiveOverlay.tsx` at `/tarot-live`.
- Legacy Boss Battle dashboard: `/boss`; game display: `/game`.
- Manually initiated TikTok LIVE connection; simulation is internal-test-only.

## P2 behavior

- Comment registers nickname + topic + question as a FREE request.
- Simulated gifts carry coin value and repeat count.
- Server derives a stable synthetic user ID from nickname.
- QueueManager handles tier upgrades and 2-paid-to-1-free fairness.
- Next starts a reading; Reveal Next advances one card; Finish completes the ticket.
- The live overlay receives server snapshots and displays only revealed cards.
- Queue/session state persists in local SQLite at runtime.
- Keep the backend bound to localhost. Do not expose unauthenticated admin controls to a public network.

## Next work — P3

Build the 3D host and synchronized dealing:
1. Load the rigged character model and verify its animation clips.
2. Add idle, shuffle, draw, deal and reveal states.
3. Align card objects with the model's hand/table anchors.
4. Drive each reveal animation from server-authoritative `revealedCardCount`.
5. Preserve the 9:16 non-3D overlay fallback.

## Verification

Run `npm test`, `npm run typecheck` and `npm run build`. Report CI results separately from manual browser/WebGL/TikTok LIVE Studio checks. Do not claim a 3D or LIVE Studio test passed unless actually performed.

## P2 verification
- Latest P2 implementation commit: `90d6852b608347de6bcfbcdfc45710994ed9be1c`.
- CI [run 52700683366](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/52700683366) passed 96/96 tests, typecheck, production build, startup smoke and Windows launcher smoke.
- Manual browser, visual 9:16 composition and TikTok LIVE Studio capture are still to be checked by the project owner.


## Historical P3 prototype
- `src/tarot/TarotHostStage.tsx` adds the overlay host stage and card dealing.
- Available `69/Hero_69.json` is Spine 3.8.75 2D, 35 bones, 33 slots, 14 animations; it is not a 3D model.
- Temporary mapping: idle=`idling`, shuffle/start=`standby`, deal=`swipe`. These are placeholders, not dedicated Tarot clips.
- Deck/table/cards use CSS 3D transforms and reveal only after the server's `revealedCardCount` advances.
- A true 3D host is blocked until a rigged GLB/GLTF model is supplied. Expected path and animation contract: `public/assets/tarot/host/README.md`.
- Do not claim P3 3D character complete until the actual rigged model is loaded and browser/WebGL validated.


P3 prototype CI: [run 52713823473](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/52713823473) passed 96/96 tests, typecheck, production build, startup smoke and Windows launcher smoke. This does not validate browser visuals or actual 3D model rendering.

## Current P3 host — Madame Luna

- The overlay and `/tarot-host-test` load the locally adapted Grab3D Mrs. Claus GLB. The preview plays and exports seven Tarot clips retargeted to the body skeleton. The original procedural host is the model-loading fallback.
- The active sequence greets, shuffles and deals each card authorized by the server. The HTML card flips during the prop turn and remains usable through the WebGL fallback.
- The adapted host uses weighted finger joints and a felt-supported turn. Local VAIS1000 narration plays after an operator enables audio, with lip movement driven by the playback clock. The voice route reads a spread after the server authorizes all its cards. TikTok LIVE Studio capture remains open.

## P4.1 current implementation — 2026-12-31
- Connector: exact `tiktok-live-connector@2.4.0` (MIT; Node >=20). Keep this exact version; do not use a caret range.
- Provider: `server/src/adapters/TikTokLiveConnectorProvider.ts`, with `processInitialData: false`.
- Tarot input adapter: `server/src/adapters/TarotTikTokAdapter.ts`.
- Dashboard: TikTok connection panel in `src/tarot/TarotDashboard.tsx`.
- Socket events: `tarot:tiktok:connect`, `tarot:tiktok:disconnect`, `tarot:tiktok:snapshot`.
- P4.1 displays chat, gifts, member joins, room viewer count, likes, follows and shares. It does not add Tarot tickets or apply gifts to the queue.
- Use TikTok user ID as a string; nickname is display-only. Avatar may be absent.
- Gift streaks are recorded only at final `repeatEnd`; diamondCount * repeatCount is used only when the value exists.
- Run `npm install` after pulling to refresh package-lock; don't use `npm ci` until the updated lock is committed.
- Real TikTok LIVE validation is still required. Unit and integration tests use fake connection payloads only.

P4.1 CI: [run 52944405545](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/52944405545) passed 126/126 tests, typecheck, production build, startup smoke and Windows launcher smoke. Do not claim a real TikTok room was tested; the connector integration tests use fake event payloads.


## P4.2 current implementation

P4.2 accepts explicit Vietnamese commands (`bói tình yêu: câu hỏi`, `bói sự nghiệp: câu hỏi`, `bói tài chính: câu hỏi`, `bói gia đình: câu hỏi`, `bói bản thân: câu hỏi`, `bói tương lai: câu hỏi`) with or without accents, plus documented topic aliases such as `LOVE | câu hỏi`. Normal chat remains in the feed. Questions must contain a letter or digit, be nonempty and at most 500 characters. The adapter requires a stable platform user ID, message ID and room ID; nickname and username are not queue identities. Valid requests enter the existing server-authoritative queue as `tiktok:<platform ID>`. The adapter enforces a 5-second per-user interval between accepted live requests, not a lifetime or session quota; users may submit again after the interval. QueueManager deduplicates accepted event IDs across restarts when SQLite is enabled, including after adapter dedupe expiry/reconnect. P4.3 now applies validated real gifts to the queue. Real-room validation is pending.

Use `server/src/tarot/TarotCommentParser.ts` and `TarotSession.addLiveComment()`. P4.3 now uses the same namespaced platform identity. Next: P4.5 persistence and production readiness after browser AUTO validation. No real LIVE test has been performed.

P4.2 CI: [run 52973174376](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/52973174376) on `d4e36dc` passed 131/131 tests, TypeScript, production build, development startup smoke and Windows launcher smoke. Fake connector payloads only; real TikTok LIVE and browser UI validation remain pending.


## P4.3 current implementation

P4.3 maps completed live gifts to the same `tiktok:<platform ID>` identity as live comments via the server-only `TarotSession.applyLiveGift()`. `TikTokGiftNormalizer.ts` validates gift type, ID, repeat count (1–100000), positive integer diamondCount and a safe integer product. The internal tier unit uses diamondCount × repeatCount as reported by the connector; it is not a payout or verified purchase price. Streakable gifts require repeatEnd and a nonzero group ID; non-streak gifts use their own message ID. Keys are scoped by room, sender and gift ID. Missing or invalid data is rejected visibly, never credited with a guessed amount. QueueManager deduplicates accepted gifts across restarts when SQLite is enabled even after reconnect and adapter cache expiry. Gifts apply to the oldest waiting ticket or become pending credit for a later explicit comment. 1–9 units = PRIORITY (3 cards), 10+ = PREMIUM (5 cards); FREE remains available, two paid then one FREE, no active-reading mutation or draw bias. Pending credit and accepted-event history persist in SQLite at runtime. No real room test has been performed.

P4.3 CI: [run 52974924530](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/52974924530) on `132e5d8` passed 137/137 tests, TypeScript, production build and development startup smoke. Windows launcher smoke passed. Real TikTok LIVE payloads and browser UI still require validation.

## P4.4 — Automatic Reading Runner (2026-12-31)

P4.4 adds a server-owned TarotAutoRunner. Default MANUAL; enable AUTO from Dashboard only when no manual reading is active. Open /tarot-live and enable Luna voice to claim a single overlay lease; AUTO waits for that ready overlay and a queued ticket. Phases PREPARE (personalized greeting/question and shuffle), DEAL (one authorized card at a time), PRESENT (all revealed reading sentences), CLOSE (closing animation) require completion acknowledgement from the owner socket with exact reading ID, step ID, phase and authorized count. Duplicate, stale, wrong-socket and invalid acknowledgements cannot advance. PAUSE lets the current step finish but does not issue another step until RESUME. On voice failure, overlay loss or timeout (120s prepare, 45s deal/close, 600s narration), AUTO pauses with the active ticket preserved; switch MANUAL to recover explicitly. Manual Next/Reveal/Finish are server-blocked in AUTO, including paused mode. No timed fallback silently marks a reading complete. Queue order, gifts, fairness and random card selection stay unchanged. Narration requires enabled browser audio and local VAIS1000; actual browser/WebGL/audio and real LIVE verification are pending. The lease is coordination, not authentication; localhost only.

P4.4 CI: [run 52976626948](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/52976626948) on `58dbb82` passed 144/144 tests, TypeScript, production build, development startup smoke and Windows launcher smoke. Runner and fake socket acknowledgements verified; real browser/WebGL animation, audio playback, OBS and TikTok LIVE are not verified. Animation completion uses the existing stage cue-duration timers plus actual narration promise completion; no server time-based advancement on missing acknowledgements.

## P4.5 — SQLite persistence (2026-12-31)

P4.5 local persistence: Node 22.13+ (22.x) or 24+ built-in node:sqlite. Runtime opens data/tarot.sqlite by default (TAROT_DB_PATH override); createGameServer without a path stays in-memory for isolated tests. Single backend writer, WAL, synchronous FULL, versioned checkpoint and optimistic revision check. Each accepted request/gift and start/reveal/finish commits the checkpoint and relevant journal/history in one transaction before returning success. Failed writes roll back the in-memory mutation and return STORAGE_ERROR; restart the backend after storage errors or writer conflicts. Preserves both queues, pending balances, ticket sequences, fairness counter, accepted event IDs, active cards/orientations and authorized reveal count, last completed reading, completed count, accepted-gift journal, completed readings and participant IDs/nicknames. Normal chat, avatars and full viewer roster are not stored. The checkpoint contains growing accepted IDs and is rewritten per mutation; this is a single-process MVP, not a high-throughput multi-instance database. AUTO/MANUAL preference persists, but AUTO always restores paused with no overlay lease. If a reading was active, switch MANUAL and finish the preserved spread; otherwise explicitly resume after enabling overlay voice. Does not persist audio playback time or claim exact-once narration. Dashboard loads the last 20 readings and gifts and counts via /api/tarot/history. Database and WAL are ignored by Git; default directory private on Unix, no encryption, no automated retention or backup; stop backend before copying the SQLite database and any remaining WAL/SHM files, protect local backups. Backend refuses non-loopback HOST; Socket.IO checks origin; Vite denies database files. Remote authentication, retention/deletion controls, long-running load and crash/power-loss validation and real LIVE testing remain outstanding.

P4.5 CI: [run 52978750832](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/52978750832) on `38e81bc` passed 150/150 tests, TypeScript, production build, Linux development startup and Windows launcher smoke. Tests reopen actual SQLite files and verify persistence, rollback, concurrent stale writer rejection, fairness, history API and paused AUTO recovery. Node 22 emits an experimental SQLite feature warning. Abrupt power-loss durability, long-duration load, browser UI, real TikTok LIVE and remote authentication remain unverified or outstanding.

## Windows operator environment (2026-12-31)

Windows is now the primary development and broadcast environment for the Tarot branch, with native TikTok LIVE Studio. Keep Linux compatibility and Linux CI; no game, queue, connector, voice or database engine rewrite is required. Use native Windows Node.js 22.13+ (22.x) or 24+ and a fresh npm install; do not copy Linux node_modules. Use run.bat or npm run dev; install the local VAIS1000 voice with npm run setup:luna-voice and Windows tar.exe. Use a separate Chrome/Edge window at /tarot-live, enable Lu Na voice, capture only that window in a portrait scene and verify application/system audio in LIVE Studio. SQLite is local and excluded from Git; stop the old backend and copy the database directory (including any remaining WAL/SHM) if retaining existing data. Never overwrite an existing database without a backup. Do not broadcast or connect a real account automatically. Windows desktop voice/WebGL/LIVE Studio and actual TikTok LIVE still need P4.6 validation.

## P4.6 — LIVE-only operator dashboard (2026-12-31)

P4.6 operator change: Tarot Dashboard now accepts live TikTok input only. Removed the simulated comment form and gift buttons; kept manual reading controls, AUTO, real event feed, queue fairness and SQLite. Runtime rejects old simulated Tarot socket requests with SIMULATION_DISABLED (even while disconnected). Internal integration tests can explicitly opt in via createGameServer({ enableTarotSimulationForTests: true }); that test-only option is not exposed through the runtime, UI or environment and is blocked while the TikTok connection is not DISCONNECTED. Existing database entries are deliberately preserved; use a separate test database if needed. Boss Battle simulation and branch main remain unchanged.

### Luna karaoke captions (P4.6)

Overlay and existing host voice preview highlight the currently spoken Vietnamese whitespace-delimited word/syllable in yellow, with earlier words gold. The caption uses decoded Web Audio playback time, existing sentence cues and approximate speech-activity/word-length boundaries. VAIS1000 does not expose exact word timestamps in the current API; this is estimated synchronization, not forced alignment. Caption clears at cancellation/end and does not control AUTO or reveal timing. Preview at /tarot-host-test via the sample voice button; no live comment simulation is reintroduced. Added pure timing/token tests; actual audio alignment and portrait capture still need operator validation.

### Smart Vietnamese comment parser (P4.6)

Natural Vietnamese requests no longer require colon or pipe syntax. Recognizes nine topics (LOVE, CAREER, MONEY, FAMILY, SELF, FUTURE, STUDY, FRIENDSHIP, GENERAL), including common abbreviations and name/date prefixes. Specific topics outrank broad time wording; first specific mention wins. Explicit legacy commands remain valid. Recognizable profile prefixes, dates and contact numbers are stripped from the queued question; dates are not used for readings. Raw incoming chat may remain in the operator-only transient event feed; name removal is heuristic and cannot guarantee anonymization of arbitrary text. Ordinary chat and room logistics are ignored; unsupported high-stakes prediction requests are rejected. Study and friendship have contextual spreads and card lenses; GENERAL uses broad future lenses with its own spread. Existing gift mapping, five-second cooldown, distinct valid ticket policy, and SQLite unchanged. Rules are local and heuristic, not an LLM or universal semantic recognition. Real-room validation pending.
