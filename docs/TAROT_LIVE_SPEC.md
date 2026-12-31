# Tarot LIVE — Product & Queue Specification

**Status:** Accepted product rules for the new project on branch `tiktok-live-game-2`.
**Platform:** Browser-based live overlay + admin dashboard; TikTok LIVE Studio captures the overlay.
**Current integration mode:** Real TikTok LIVE only in the operator Dashboard; simulation is internal-test-only.

## 1. Product goal

Create an interactive Tarot LIVE experience where a 3D host character visibly shuffles and deals cards one by one. Viewers join by commenting with a topic and question. Gifts improve queue priority and, at a higher tier, unlock a larger spread and a more detailed interpretation.

**Free viewers are always eligible.** Gifts must never be the only way to receive a reading.

Tarot is presented as entertainment and reflective guidance, not a guaranteed prediction or a replacement for professional medical, legal or financial advice.

## 2. Reading tiers

| Tier | Entry | Cards | Queue position | Interpretation |
|---|---|---:|---|---|
| FREE | Valid comment request; no gift required | 3 | FIFO free queue | Three concise card meanings, combined summary and practical reflection |
| PRIORITY | Gift value from 1 through 9 coins by default | 3 | Priority queue | Same three-card spread and same core reading quality as FREE; gift changes queue priority, not the truth or positivity of the result |
| PREMIUM | Gift value of 10 or more coins by default | 5 | Highest paid tier | Five-card spread, detailed meaning for each card, relationships between cards, overall synthesis and more extensive reflective advice |

The default thresholds are configurable in the Admin Dashboard. The initial mapping is 1–9 coins => PRIORITY and >=10 coins => PREMIUM. The 10-coin tier is not a separate chance of receiving a more positive result; it changes spread depth and interpretation detail only.

A gift's coin value is computed from the platform's reported gift coin price and valid repeat count. If multiple gifts are associated with the same waiting ticket, their value may accumulate toward the PREMIUM threshold. The exact aggregation rule must be configurable and visible to the operator.

All tiers use the same card deck and unbiased draw logic. Never manipulate card selection based on gift amount.

## 3. Queue policy — two paid readings, then one free

Maintain two logical queues:
- `priorityQueue`: PREMIUM and PRIORITY requests.
- `freeQueue`: FREE requests.

Within the paid queue:
1. PREMIUM is selected before PRIORITY.
2. Within the same paid tier, preserve FIFO order by the time a ticket enters that tier and its queue sequence. If a FREE ticket is upgraded to PRIORITY, or PRIORITY to PREMIUM, it joins the tail of the new tier.

Selection algorithm:
1. If both queues contain requests and two paid readings have been served consecutively, select the oldest FREE request and reset the paid streak to zero.
2. Otherwise, if the paid queue contains a request, select the highest paid tier (PREMIUM before PRIORITY), FIFO within that tier, and increment the paid streak.
3. If no paid request exists, select the oldest FREE request and reset the paid streak.
4. If no FREE request exists, continue serving paid requests; do not idle to reserve an empty free slot.
5. If both queues are empty, wait for a new request.

The fairness rule is therefore **at most two consecutive paid readings while a free request is waiting**. It does not block paid readings when the free queue is empty.

Examples:
- Paid, Paid, Free, Paid, Paid, Free.
- If there is no paid request: Free, Free, Free in FIFO order.
- If there is no free request: Paid requests continue; PREMIUM is ahead of PRIORITY.

## 4. Unlimited readings per viewer

- There is no per-user lifetime, daily or per-LIVE reading quota.
- A viewer may submit multiple valid requests, including while another request from the same viewer is waiting or being served.
- Each accepted request gets its own ticket, topic, question, tier, timestamps and reading result.
- A completed viewer may register again immediately.
- Repeated requests are not silently merged or discarded. P4.2 live input rejects rapid submissions within 5 seconds of the last accepted request with a visible cooldown outcome; it imposes no total reading quota.
- Event-ID idempotency prevents the same transport event from being processed twice; it is a technical duplicate safeguard, not a user quota.
- The Admin Dashboard may remove spam, skip a ticket or block abusive accounts manually. Moderation controls must not become an automatic reading-count limit.

## 5. Registration and comment format

A valid comment should be short. Recommended format:

`LOVE | Người ấy có thật lòng với mình không?`
`CAREER | Công việc hiện tại có nên tiếp tục không?`
`MONEY | Tài chính 3 tháng tới cần chú ý điều gì?`
`FAMILY | Làm sao cải thiện mối quan hệ trong gia đình?`
`SELF | Mình đang cần thay đổi điều gì?`
`FUTURE | Cơ hội nào nên chú ý trong thời gian tới?`

P4.2 also accepts `bói tình yêu: câu hỏi`, `bói sự nghiệp: câu hỏi`, `bói tài chính: câu hỏi`, `bói gia đình: câu hỏi`, `bói bản thân: câu hỏi`, `bói tương lai: câu hỏi` (with or without accents, case insensitive).

Supported topic aliases for MVP:
- `LOVE`, `EX`: love / relationships.
- `CAREER`, `WORK`: work / career.
- `MONEY`, `FINANCE`: financial reflection.
- `FAMILY`: family relationships.
- `SELF`, `GROWTH`: self-reflection.
- `FUTURE`: general direction.

TikTok supplies a platform user ID and display name when a real connector is added. Simulation Mode asks the tester for a nickname and uses a stable synthetic ID.

Do not require public full name, date of birth, phone number, address or other sensitive personal information. Tarot readings do not need these fields. If a future numerology feature needs a birth date, it must be optional, purpose-limited and collected privately rather than in public LIVE chat.

If a gift arrives without a pending request:
- If the gift has an explicitly configured topic mapping, create a request in that topic and prompt the viewer to add a question.
- Otherwise hold the gift value as pending credit and ask the viewer to comment with a topic and question; do not invent a personal question.
- If no waiting ticket exists and the gift includes explicit topic and question, a new ticket may be created directly.
- Gifts sent during an active reading do not change cards already drawn. Apply them to the viewer's oldest waiting ticket; if none waits, hold credit for the next request.

## 6. Spreads

FREE and PRIORITY use a three-card spread:
1. Current situation / context.
2. Main influence or challenge.
3. Advice / constructive next step.

PREMIUM uses a five-card spread:
1. Current situation.
2. Hidden influence / what may be overlooked.
3. Main challenge.
4. Opportunity / possible direction.
5. Advice / next step.

Topic-specific labels may refine the spread (for example, love: current dynamic / emotional need / advice), but the card count and tier rules remain unchanged.

Each card has upright or reversed orientation. Do not duplicate the same card within a single spread. The random draw must be unbiased and independent of queue tier, gift identity or viewer profile.

## 7. Reading presentation

For each card show:
- Card artwork and name.
- Upright / reversed orientation.
- A short keyword.
- The meaning for the drawn orientation, followed by the interpretation for the viewer's question and the card's position.

FREE and PRIORITY:
- Explain all three cards briefly.
- Connect them into one coherent summary.
- Give one practical reflective suggestion.

PREMIUM:
- Explain all five cards in more depth.
- Explain how the cards relate to each other.
- Summarize the overall pattern.
- Offer several reflective considerations or next steps.

Do not claim certainty about another person's private thoughts, future events, pregnancy, illness, death, legal outcomes or investment returns.

## 8. 3D host and dealing sequence

The live overlay uses a 3D character holding a deck of cards. The character's animation and card motion are synchronized to the reading state:

1. Idle / welcome.
2. Shuffle the deck.
3. Draw card 1 from the deck and place it in position 1.
4. Draw card 2 and place it in position 2.
5. Draw card 3 and place it in position 3.
6. For PREMIUM only, draw and place cards 4 and 5.
7. Flip cards in order, with a readable pause between reveals.
8. Display the interpretation.
9. Close the reading and transition to the next ticket.

The first MVP may animate the card objects separately from the character rig, but their start/end points must visually align with the character's hand and the table. The 3D character must not be required for queue logic or random card selection.

## 9. Dashboard requirements

- Start / pause / resume queue.
- Show active reading and both waiting queues.
- Show tier, gift coin value, topic, question, nickname, arrival time and queue position.
- Next, skip, remove, redraw (with audit confirmation) and finish reading.
- Configure coin thresholds, gift mappings, topic aliases and the 2-paid-to-1-free rule.
- Configure reading duration / animation pauses.
- See simulation comments and gift events with their processing result.
- Show current paid streak and explain why the next ticket was selected.
- No per-viewer reading limit setting in the default product policy.

## 10. Simulation Mode and future TikTok adapter

Simulation Mode must be fully usable without TikTok credentials:
- Create virtual viewers.
- Type comments with nicknames.
- Simulate gift events with a gift name and coin value.
- Verify FREE / PRIORITY / PREMIUM classification.
- Verify FIFO and 2-paid-to-1-free selection.
- Verify repeated requests from the same viewer are allowed.
- Verify 3-card and 5-card dealing sequences.

A future TikTok adapter should normalize real comments and gift events into the same internal request/event contract. TikTok LIVE Studio is only the video capture/broadcast layer; it is not the source of game events.

## 11. Acceptance tests for queue policy

1. Three FREE requests are selected in FIFO order when there are no paid requests.
2. With at least three FREE and two PRIORITY requests, the order is PRIORITY, PRIORITY, FREE.
3. With PREMIUM and PRIORITY both waiting, PREMIUM is selected first; FIFO is preserved within each tier.
4. After two paid readings, select FREE if one is waiting.
5. If FREE is empty, continue paid readings without an artificial pause.
6. If paid queues are empty, continue FREE in FIFO order.
7. A 1-coin gift upgrades/creates PRIORITY and still uses three cards.
8. A 10-coin gift upgrades/creates PREMIUM and uses five cards with detailed interpretation.
9. A viewer may submit and complete any number of requests in one LIVE session.
10. Multiple tickets from the same viewer remain distinct and retain their own question.
11. Duplicate transport event IDs are processed once.
12. A gift received during an active reading does not mutate cards already drawn.
13. A free request is never blocked just because the viewer has not sent a gift.

## 12. Implementation order

1. Replace the inherited Boss Battle README/runtime plan with the Tarot LIVE project contract on this branch.
2. Build shared types and deterministic queue manager with unit tests.
3. Build Tarot deck and reading/spread engine.
4. Build Simulation Mode for comments and coin-valued gifts.
5. Build Admin Dashboard and 9:16 live overlay.
6. Add 3D character, deck prop and synchronized one-by-one card dealing.
7. Only after Simulation Mode acceptance, evaluate a real TikTok LIVE adapter.



## 13. Tarot deck and ReadingEngine

- Canonical deck: 78 cards, 22 Major Arcana and 56 Minor Arcana (14 per suit).
- Every card has a stable ID/slug, Vietnamese and English name, suit/arcana, upright/reversed keywords and meanings, and a local image at `/assets/tarot/cards/<slug>.webp`.
- Each orientation has its own Vietnamese meaning and keywords. The readings adapt the Rider–Waite–Smith imagery and [Waite's *The Pictorial Key to the Tarot*, Part III](https://en.wikisource.org/wiki/The_Pictorial_Key_to_the_Tarot/Part_3), mainly sections 2 and 3. The Two of Cups reversal uses section 4. The text adapts the historical interpretations for a reflective live reading.
- Artwork comes from public-domain scans of the 1910 Rider–Waite–Smith Pamela-A edition. [Artwork sources](../public/assets/tarot/cards/README.md)
- Draw uses Node.js cryptographic `randomInt` and partial Fisher–Yates selection; no duplicate cards occur within a spread. Orientation is selected independently.
- FREE and PRIORITY use three cards; PREMIUM uses five. The engine validates tier/card-count/interpretation-depth consistency.
- Topic-specific spread positions and interpretation lenses support LOVE, CAREER, MONEY, FAMILY, SELF and FUTURE.
- Narration and on-screen explanations use the selected topic throughout. In an upcoming-love reading, the positions, outlook and practical advice focus on relationships. A love question about an ex or a new connection gets a corresponding summary and reflection.
- Results include image paths, names, orientation, keywords, general meaning, topic interpretation, synthesis, advice and a reflective-use disclaimer.
- Interpretation templates are deterministic and do not require an external AI/API.

- PREMIUM output includes additional per-position context and a more detailed reflective next-step prompt than FREE/PRIORITY.

## 14. P2 Simulation Mode runtime

- Dashboard route: `/`; live overlay route: `/tarot-live`; inherited Boss Battle dashboard is preserved at `/boss`.
- Comment input: event ID, nickname, topic and question. Server creates a FREE ticket and derives a stable synthetic viewer ID from the nickname.
- Gift input: event ID, nickname, gift name, coin value and repeat count. 1–9 coins classify as PRIORITY; 10+ coins classify as PREMIUM. Repeat gifts accumulate on the oldest waiting ticket.
- If the viewer has no waiting ticket, gift credit is held for their next comment. An active reading is never changed by a later gift.
- Socket.IO broadcasts the authoritative TarotSession snapshot after every operation.
- Admin actions: Next starts a reading; Reveal Next advances one card; Finish completes the active ticket.
- The overlay receives the same snapshot and shows only the first `revealedCardCount` cards. After completion it can show the last completed reading until the next one starts.
- Queue and session state persist in local SQLite at runtime.
- No TikTok API or account credentials are used. Gift coin values are test inputs, not a live gift catalog mapping.


## 15. Historical P3 host and dealing prototype

- The overlay host stage loads the existing Hero_69 Spine skeleton as a temporary 2D character fallback.
- Hero_69 is a Spine 3.8.75 2D skeleton (35 bones, 33 slots, 14 animations), not a 3D mesh.
- Current placeholder animation mapping: `idling` for idle, `standby` for start/shuffle and `swipe` for each deal.
- Deck prop, table and card objects use CSS perspective transforms. One server reveal increment starts one card travel/flip animation.
- FREE/PRIORITY display three card positions; PREMIUM displays five.
- A true 3D host requires an owned/licensed rigged GLB/GLTF model with hand/table anchors and Idle, Shuffle, Draw/Deal and Reveal clips. The required asset contract is in `public/assets/tarot/host/README.md`.

## Current P3 host — Madame Luna

- The overlay and `/tarot-host-test` load the locally adapted Grab3D Mrs. Claus GLB. The preview plays and exports seven Tarot clips retargeted to the body skeleton. The original procedural host is the model-loading fallback.
- The active sequence greets, shuffles and deals each card authorized by the server. The HTML card flips during the prop turn and remains usable through the WebGL fallback.
- The adapted host uses weighted finger joints and a felt-supported turn. Local VAIS1000 narration plays after an operator enables audio, with lip movement driven by the playback clock. The voice route reads a spread after the server authorizes all its cards. TikTok LIVE Studio capture remains open.
- During narration, Luna points at the card she is reading. The matching card in the overlay lights up until the next card starts or the summary begins.

## P4.3 — Live gift mapping (2026-12-31)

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
