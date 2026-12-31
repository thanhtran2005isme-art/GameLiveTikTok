# Product decisions — Tarot LIVE

## ADR-TAROT-001 — Free readings remain available
- **Date:** 2026-12-30
- **Decision:** Every viewer can enter the FREE queue without sending a gift.
- **Reason:** Maintain inclusive participation and a steady stream of LIVE interaction.
- **Status:** Accepted.

## ADR-TAROT-002 — Three reading tiers
- **Date:** 2026-12-30
- **Decision:** FREE = 3 cards; PRIORITY (1–9 coins default) = 3 cards; PREMIUM (>=10 coins default) = 5 cards with detailed interpretation.
- **Reason:** A small gift improves queue priority; a larger gift adds reading depth.
- **Status:** Accepted. Coin thresholds are configurable.

## ADR-TAROT-003 — Two paid readings then one free
- **Date:** 2026-12-30
- **Decision:** Serve at most two consecutive paid readings while a FREE request is waiting, then serve one FREE request. If either lane is empty, continue the non-empty lane.
- **Reason:** Reward gifts without excluding free viewers.
- **Status:** Accepted.

## ADR-TAROT-004 — Unlimited readings per viewer
- **Date:** 2026-12-30
- **Decision:** No per-user daily, session or lifetime reading quota. Every valid request creates a separate ticket, including repeated requests from the same viewer.
- **Reason:** A viewer may ask different questions or topics during one LIVE.
- **Status:** Accepted. Transport-level event-ID deduplication remains enabled.

## ADR-TAROT-005 — Gifts do not influence the cards
- **Date:** 2026-12-30
- **Decision:** Gift amount changes only queue tier and spread size/detail. Card selection and orientation remain unbiased and independent of gift tier.
- **Reason:** Preserve trust and avoid implying a paid result is more positive or certain.
- **Status:** Accepted.


## ADR-TAROT-006 — Gift credit applies to the oldest waiting request
- **Date:** 2026-12-30
- **Decision:** A gift upgrades the viewer's oldest waiting ticket. If none waits, hold credit for their next request. Explicit topic and question may create a new ticket immediately.
- **Reason:** A gift must not silently change a reading already in progress.
- **Status:** Accepted.

## ADR-TAROT-007 — Paid FIFO starts when a ticket enters its current tier
- **Date:** 2026-12-30
- **Decision:** When a ticket changes tier, assign a new paid queue sequence at the time of the tier change.
- **Reason:** An upgraded ticket joins the tail of the target tier and cannot jump ahead of viewers already waiting there.
- **Status:** Accepted.


## ADR-TAROT-008 — Original local SVG card art
- **Date:** 2026-12-30
- **Decision:** Use one original local symbolic SVG illustration per card, keyed by stable card ID.
- **Reason:** Keep the deck self-contained and avoid unlicensed scans or external image hosts.
- **Status:** Superseded by the user's choice of the public-domain 1910 Rider–Waite–Smith Pamela-A edition. The local WebP files preserve the card IDs. [Artwork sources](../public/assets/tarot/cards/README.md)

## ADR-TAROT-009 — Cryptographic no-repeat draw
- **Date:** 2026-12-30
- **Decision:** Use Node.js `crypto.randomInt` with partial Fisher–Yates selection and independently selected orientation.
- **Reason:** Avoid modulo bias and duplicate cards within one spread.
- **Status:** Accepted.

 
## ADR-TAROT-010 — PREMIUM interpretation is deeper, not more positive
- **Date:** 2026-12-30
- **Decision:** PREMIUM adds position-aware explanation and a longer reflective prompt, while card selection remains unbiased and card meanings are not made more favorable.
- **Reason:** The higher tier provides more reading depth without implying that gifts purchase a better outcome.
- **Status:** Accepted.

## ADR-TAROT-011 — Server owns Tarot session and reveal progression
- **Date:** 2026-12-30
- **Decision:** QueueManager and ReadingEngine are coordinated by a server-authoritative TarotSession. The server owns the active ticket, generated reading and revealed-card count.
- **Reason:** Dashboard and live overlay must stay synchronized; clients do not choose queue order or draw cards independently.
- **Status:** Accepted.

## ADR-TAROT-012 — Reveal cards incrementally
- **Date:** 2026-12-30
- **Decision:** Admin explicitly reveals one card at a time. The overlay displays only the first N cards where N is the server's revealed-card count.
- **Reason:** This provides a controllable MVP dealing sequence before 3D animations are added.
- **Status:** Accepted.

## ADR-TAROT-013 — Simulation nickname maps to synthetic viewer ID
- **Date:** 2026-12-30
- **Decision:** Normalize the nickname into a stable synthetic user ID in local Simulation Mode.
- **Reason:** Comments and simulated gifts from the same nickname must resolve to the same queue identity.
- **Consequence:** Two simulated viewers using the same nickname share one identity; a real adapter must use the platform user ID instead.
- **Status:** Accepted.


## ADR-TAROT-014 — Keep the P3 host replaceable until a 3D model is supplied
- **Date:** 2026-12-30
- **Decision:** Use the existing Hero_69 Spine 2D skeleton as a temporary host fallback and keep the card/table stage independent of the character implementation.
- **Reason:** The repository has no rigged 3D model. This lets card dealing and server synchronization be developed without misrepresenting a 2D asset as 3D.
- **Consequence:** Replace the fallback with a rigged GLB when an owned/licensed model with required clips and anchors is available.
- **Status:** Accepted.


## ADR-TAROT-015 — Original procedural 3D character
- Supersedes the temporary Spine host decision. User rejected generic free models and requested original art.
- Use pinned Three.js and articulated original meshes; export GLB from preview. No external model or art license dependency.
- Keep reading selection server-authoritative; browser visual verification remains required.

## ADR-TAROT-016 — Adapt the selected Grab3D model for Madame Luna

- The user selected Grab3D Mrs. Claus. Serve the adapted CC0 GLB from the repository on both Tarot routes and keep the procedural model as the asset-load fallback.
- Retarget the Tarot cue motion to the skeleton, preserve fixed arm lengths, and export the active character with the same seven clips.
- The live card reveal still follows the server snapshot.

## ADR-TAROT-017 — Pin the MIT TikTok connector version for P4.1
- **Date:** 2026-12-31
- **Decision:** Use exact `tiktok-live-connector@2.4.0`, MIT, with Node >=20; do not use a version range.
- **Reason:** The project's Node 22 runtime is compatible, and this version avoids the AGPL-3.0-only licensing change in later releases.
- **Consequence:** Treat the connector as an unofficial Webcast client; review its signing-provider terms and re-evaluate before upgrading.
- **Status:** Accepted.

## ADR-TAROT-018 — Keep P4.1 telemetry separate from Tarot business logic
- **Date:** 2026-12-31
- **Decision:** TikTok events first enter TarotTikTokAdapter and are broadcast as telemetry. P4.2/P4.3 separately map valid comments and completed gifts into TarotSession.
- **Reason:** Verify real payloads before allowing chat or gifts to alter queue state.
- **Status:** Accepted.


## ADR-TAROT-019 — Explicit live comment registration (P4.2)

P4.2 accepts explicit Vietnamese commands (`bói tình yêu: câu hỏi`, `bói sự nghiệp: câu hỏi`, `bói tài chính: câu hỏi`, `bói gia đình: câu hỏi`, `bói bản thân: câu hỏi`, `bói tương lai: câu hỏi`) with or without accents, plus documented topic aliases such as `LOVE | câu hỏi`. Normal chat remains in the feed. Questions must contain a letter or digit, be nonempty and at most 500 characters. The adapter requires a stable platform user ID, message ID and room ID; nickname and username are not queue identities. Valid requests enter the existing server-authoritative queue as `tiktok:<platform ID>`. The adapter enforces a 5-second per-user interval between accepted live requests, not a lifetime or session quota; users may submit again after the interval. QueueManager deduplicates accepted event IDs across restarts when SQLite is enabled, including after adapter dedupe expiry/reconnect. Gifts remain telemetry-only until P4.3. Real-room validation is pending.

## ADR-TAROT-020 — Completed and validated real gifts only

P4.3 maps completed live gifts to the same `tiktok:<platform ID>` identity as live comments via the server-only `TarotSession.applyLiveGift()`. `TikTokGiftNormalizer.ts` validates gift type, ID, repeat count (1–100000), positive integer diamondCount and a safe integer product. The internal tier unit uses diamondCount × repeatCount as reported by the connector; it is not a payout or verified purchase price. Streakable gifts require repeatEnd and a nonzero group ID; non-streak gifts use their own message ID. Keys are scoped by room, sender and gift ID. Missing or invalid data is rejected visibly, never credited with a guessed amount. QueueManager deduplicates accepted gifts across restarts when SQLite is enabled even after reconnect and adapter cache expiry. Gifts apply to the oldest waiting ticket or become pending credit for a later explicit comment. 1–9 units = PRIORITY (3 cards), 10+ = PREMIUM (5 cards); FREE remains available, two paid then one FREE, no active-reading mutation or draw bias. Pending credit and accepted-event history persist in SQLite at runtime. No real room test has been performed.

## P4.4 — Automatic Reading Runner (2026-12-31)

P4.4 adds a server-owned TarotAutoRunner. Default MANUAL; enable AUTO from Dashboard only when no manual reading is active. Open /tarot-live and enable Luna voice to claim a single overlay lease; AUTO waits for that ready overlay and a queued ticket. Phases PREPARE (personalized greeting/question and shuffle), DEAL (one authorized card at a time), PRESENT (all revealed reading sentences), CLOSE (closing animation) require completion acknowledgement from the owner socket with exact reading ID, step ID, phase and authorized count. Duplicate, stale, wrong-socket and invalid acknowledgements cannot advance. PAUSE lets the current step finish but does not issue another step until RESUME. On voice failure, overlay loss or timeout (120s prepare, 45s deal/close, 600s narration), AUTO pauses with the active ticket preserved; switch MANUAL to recover explicitly. Manual Next/Reveal/Finish are server-blocked in AUTO, including paused mode. No timed fallback silently marks a reading complete. Queue order, gifts, fairness and random card selection stay unchanged. Narration requires enabled browser audio and local VAIS1000; actual browser/WebGL/audio and real LIVE verification are pending. The lease is coordination, not authentication; localhost only.

## P4.5 — SQLite persistence (2026-12-31)

P4.5 local persistence: Node 22.13+ (22.x) or 24+ built-in node:sqlite. Runtime opens data/tarot.sqlite by default (TAROT_DB_PATH override); createGameServer without a path stays in-memory for isolated tests. Single backend writer, WAL, synchronous FULL, versioned checkpoint and optimistic revision check. Each accepted request/gift and start/reveal/finish commits the checkpoint and relevant journal/history in one transaction before returning success. Failed writes roll back the in-memory mutation and return STORAGE_ERROR; restart the backend after storage errors or writer conflicts. Preserves both queues, pending balances, ticket sequences, fairness counter, accepted event IDs, active cards/orientations and authorized reveal count, last completed reading, completed count, accepted-gift journal, completed readings and participant IDs/nicknames. Normal chat, avatars and full viewer roster are not stored. The checkpoint contains growing accepted IDs and is rewritten per mutation; this is a single-process MVP, not a high-throughput multi-instance database. AUTO/MANUAL preference persists, but AUTO always restores paused with no overlay lease. If a reading was active, switch MANUAL and finish the preserved spread; otherwise explicitly resume after enabling overlay voice. Does not persist audio playback time or claim exact-once narration. Dashboard loads the last 20 readings and gifts and counts via /api/tarot/history. Database and WAL are ignored by Git; default directory private on Unix, no encryption, no automated retention or backup; stop backend before copying the SQLite database and any remaining WAL/SHM files, protect local backups. Backend refuses non-loopback HOST; Socket.IO checks origin; Vite denies database files. Remote authentication, retention/deletion controls, long-running load and crash/power-loss validation and real LIVE testing remain outstanding.

## Windows operator environment (2026-12-31)

Windows is now the primary development and broadcast environment for the Tarot branch, with native TikTok LIVE Studio. Keep Linux compatibility and Linux CI; no game, queue, connector, voice or database engine rewrite is required. Use native Windows Node.js 22.13+ (22.x) or 24+ and a fresh npm install; do not copy Linux node_modules. Use run.bat or npm run dev; install the local VAIS1000 voice with npm run setup:luna-voice and Windows tar.exe. Use a separate Chrome/Edge window at /tarot-live, enable Lu Na voice, capture only that window in a portrait scene and verify application/system audio in LIVE Studio. SQLite is local and excluded from Git; stop the old backend and copy the database directory (including any remaining WAL/SHM) if retaining existing data. Never overwrite an existing database without a backup. Do not broadcast or connect a real account automatically. Windows desktop voice/WebGL/LIVE Studio and actual TikTok LIVE still need P4.6 validation.

## P4.6 — LIVE-only operator dashboard (2026-12-31)

P4.6 operator change: Tarot Dashboard now accepts live TikTok input only. Removed the simulated comment form and gift buttons; kept manual reading controls, AUTO, real event feed, queue fairness and SQLite. Runtime rejects old simulated Tarot socket requests with SIMULATION_DISABLED (even while disconnected). Internal integration tests can explicitly opt in via createGameServer({ enableTarotSimulationForTests: true }); that test-only option is not exposed through the runtime, UI or environment and is blocked while the TikTok connection is not DISCONNECTED. Existing database entries are deliberately preserved; use a separate test database if needed. Boss Battle simulation and branch main remain unchanged.

### Smart Vietnamese comment parser (P4.6)

Natural Vietnamese requests no longer require colon or pipe syntax. Recognizes nine topics (LOVE, CAREER, MONEY, FAMILY, SELF, FUTURE, STUDY, FRIENDSHIP, GENERAL), including common abbreviations and name/date prefixes. Specific topics outrank broad time wording; first specific mention wins. Explicit legacy commands remain valid. Recognizable profile prefixes, dates and contact numbers are stripped from the queued question; dates are not used for readings. Raw incoming chat may remain in the operator-only transient event feed; name removal is heuristic and cannot guarantee anonymization of arbitrary text. Ordinary chat and room logistics are ignored; unsupported high-stakes prediction requests are rejected. Study and friendship have contextual spreads and card lenses; GENERAL uses broad future lenses with its own spread. Existing gift mapping, five-second cooldown, distinct valid ticket policy, and SQLite unchanged. Rules are local and heuristic, not an LLM or universal semantic recognition. Real-room validation pending.
