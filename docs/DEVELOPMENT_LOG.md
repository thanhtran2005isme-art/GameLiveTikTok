# Development Log

## 2026-12-30 — Session 01: Define Tarot LIVE queue and reading tiers

**User clarification:**
- FREE viewers must also receive three cards.
- A 1-coin gift should move the request into the priority queue.
- A 10-coin gift should unlock a higher tier: five cards and a more detailed explanation.
- There is no limit on how many times a viewer may receive a reading.
- Queue fairness is two priority readings followed by one free reading.
- If no priority requests are waiting, process free requests FIFO.

**Recorded specification:**
- FREE: 3 cards, FIFO.
- PRIORITY: 1–9 coins by default, 3 cards, priority lane.
- PREMIUM: >=10 coins by default, 5 cards, detailed reading, ahead of PRIORITY.
- Two paid tickets then one FREE if FREE is waiting; if one lane is empty, continue the other.
- Each request is a separate ticket; no per-user quota.
- Gift affects queue tier and spread depth only, never card draw bias.

**Current state:** product specification documented on `tiktok-live-game-2`. Queue manager and Tarot UI have not yet been implemented.

**Next:** implement QueueManager and acceptance tests before starting the 3D scene.


## 2026-12-30 — Session 02: Implement Tarot Queue Manager

**Implemented:**
- Shared Tarot types and tier metadata.
- FREE FIFO; paid queue PREMIUM → PRIORITY, FIFO within each tier.
- Two-paid-to-one-free fairness and empty-lane fallback.
- Gift accumulation on the oldest waiting request: 1–9 coins => PRIORITY / 3 cards; 10+ => PREMIUM / 5 cards / detailed interpretation.
- Pending gift credit if no request waits; explicit topic/question can create a ticket.
- Active tickets cannot be mutated by later gifts.
- Unlimited distinct requests per viewer; duplicate event IDs are rejected.
- Dedicated paid-tier sequence ensures upgrades join the tail of the new tier.
- 23 targeted QueueManager tests.

**Verification:** CI run [52694276117](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/52694276117) on commit `3b47b01` passed 67/67 tests, startup smoke, typecheck, production build and Windows launcher smoke.

**Next:** implement TarotDeck and ReadingEngine.


## 2026-12-30 — Session 03: Implement 78-card TarotDeck and ReadingEngine

- Added 78 cards: 22 Major Arcana and 56 Minor Arcana.
- Added Vietnamese/English names, upright/reversed keywords and meanings.
- Added 78 original local SVG card fronts.
- Implemented crypto.randomInt + partial Fisher–Yates no-repeat draw and independent orientation.
- Implemented FREE/PRIORITY 3-card and PREMIUM 5-card spreads.
- Added topic-specific positions and guidance for LOVE, CAREER, MONEY, FAMILY, SELF and FUTURE.
- Added tests for catalogue, SVG files, uniqueness, orientation, tier policy and reading output.
- CI pending; no browser/live UI exists for manual testing yet.

**Next:** build a server-authoritative Tarot Simulation Mode using QueueManager and ReadingEngine.

 
## 2026-12-30 — Session 04: Add PREMIUM interpretation depth

- Added `interpretationDepth` to the reading result contract.
- PREMIUM now adds a position-aware interpretation sentence for each card and a longer reflective next-step prompt; FREE/PRIORITY remain concise.
- Added a regression test proving PREMIUM text is more detailed than the standard tier.
- [CI run 52698191864](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/52698191864) on commit `15198bc` passed 85/85 tests, typecheck, production build, startup smoke and Windows launcher smoke.
- Browser rendering and live animation remain untested because the Tarot UI/3D host is not implemented yet.

## 2026-12-30 — Session 05: Implement P2 Tarot Simulation Mode

- Added `TarotSession` to coordinate QueueManager and ReadingEngine on the server.
- Added simulation comment intake using nickname, topic and question.
- Added simulated gifts with coin value and repeat count; QueueManager handles PRIORITY/PREMIUM upgrades and pending credit.
- Added Socket.IO comment, gift, Next, Reveal Next, Finish and snapshot events.
- Added `GET /api/tarot/snapshot`.
- Added `/` Dashboard with two queue lanes and operator controls.
- Added `/tarot-live` 9:16 overlay that only renders cards revealed by the server.
- Preserved the inherited Boss Battle dashboard at `/boss`; TikTok integration remains disabled.

**Verification:** [CI run 52700683366](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/52700683366) on commit `90d6852` passed 96/96 tests, startup smoke, typecheck, production build and Windows launcher smoke. Manual browser rendering and TikTok LIVE Studio capture have not been performed.

**Next:** build the 3D host and synchronized card dealing using the existing session/reveal contract.


## 2026-12-30 — Session 06: P3 host/dealing prototype

- Added `TarotHostStage` to the 9:16 overlay.
- Reused the existing Hero_69 Spine 2D skeleton as a temporary host fallback; idle/start/deal actions map to existing `idling`, `standby` and `swipe` clips.
- Added a perspective deck prop and table plus card travel and flip transitions using CSS 3D transforms.
- Each server reveal increment animates one card; the number of positions remains 3 for FREE/PRIORITY and 5 for PREMIUM.
- Confirmed the repository has no rigged 3D model. A real 3D host is blocked on a GLB/GLTF asset with hand/table anchors and dedicated animation clips.
- CI and browser/WebGL visual verification are pending.


**CI verification:** [run 52713823473](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/52713823473) on commit `68d0579` passed 96/96 tests, typecheck, production build, development startup smoke and Windows launcher smoke. Browser rendering and TikTok LIVE Studio capture remain unverified.

## Original 3D host V1 — Madame Luna
- Replaces the Zoro placeholder with original procedural Three.js meshes, materials, articulated hands, a held deck and animated draw/deal/turn sequence. No external character assets.
- Preview: `/tarot-host-test` (Idle, Shuffle, five target positions, Draw/Deal/Reveal, export GLB). Export uses sampled transform animation clips, not a skinned armature; the exported file can be edited in Blender.
- The live overlay keeps server-authoritative reveal counts and CSS card faces; the 3D hand/card prop is visual only. WebGL failures retain the HTML card display.
- This is a stylized V1; browser visual approval, finger articulation, lip sync and production-grade sculpting are not complete. CI and visual verification must be reported separately.

## P3 — Madame Luna sculpt and motion revision

- Reworked the face, swept silver hair, layered velvet clothing, lighting and set.
- Replaced segmented sleeves with skinned cloth, added finger joints and timed two-packet shuffling, card draw, placement and turn.
- Added greeting, presentation and closing cues. The DOM face flip follows the WebGL turn cue and the five-card spread fits in one row.
- Local verification: 99 tests, typecheck and production build, preview and 9:16 WebGL overlay in Chrome, and GLB containing two skins and seven motion clips. TikTok LIVE Studio capture remains pending.

## P3 — Hand contact, sleeve reach and facial expression

- Isolated the lifted card or packet at an overhanging edge, timed the thumb and fingers around its surfaces, and moved the hand away before the card settles.
- Added fixed-length two-bone arm IK, with a torso lean and reachable spread positions for the far row.
- Animated mouth shapes, brow and eyelids for concentration, greeting and presentation. GLB includes the mouth morph tracks.
- Added regressions for sampled hand/card mesh clearance, fixed-length reach and facial poses. Rechecked the preview, five deal positions, GLB export and portrait overlay in Chrome WebGL.

## P3 — Reading room and host redesign

- Rebuilt the preview and portrait overlay around an original candlelit room plate and a lit Three.js desk. The live canvas stays mounted across waiting, reading and completion.
- Resculpted the face at smaller proportions with layered silver hair, subtler eyes and a woven green coat. Synchronized cheek and jaw morphs with the lips and revised gaze, greeting timing and sleeve rotation.
- The GLB preserves the character, skins, materials and seven animation clips. The backdrop and desk belong to the web stage.
- Verified 103 tests, typecheck, build, five preview deal slots, GLB download, and FREE/PREMIUM reading transitions in a 9:16 Chrome WebGL viewport. LIVE Studio capture remains pending.

## P3 — Photographic Madame Luna

- Generated the original mature portrait and botanical brocade. Built a curved, textured 3D face and hair projection from offline facial landmarks, with mouth, eye and gaze morphs. The full body still uses the existing live hand and card rig.
- Added a close-up camera in the preview. The web player loads local assets, and the GLB embeds both textures and five facial morphs.
- Verified 104 tests, typecheck and build, close-up playback, all five deal slots, GLB export, and 9:16 FREE/PREMIUM playback in Chrome WebGL. Profile realism is outside the portrait's intended camera range. LIVE Studio capture remains pending.

## P3 — Grab3D Madame Luna

- Integrated the selected CC0 Mrs. Claus model locally on the LIVE and preview routes. Adapted the velvet to plum, added a crescent brooch, and animated a relaxed smile and head movement.
- Mapped the seven Tarot cues to the existing body skeleton. Calibrated props around the measured hand and sleeve geometry and eased the transition from the wrist to the table during the reveal.
- Added bundled-rig tests for expression, fixed arm lengths and smooth release across the three- and five-card spreads. The previous model remains available as a local fallback.
- Verified all 106 tests, typecheck and production build. Chrome WebGL played the seven cues and all five preview positions, exported a GLB with the body skin and smile track, and completed FREE and PREMIUM readings at 540 × 960. Blocking the GLB on the production preview confirmed the fallback. TikTok LIVE Studio capture remains pending.

## P3 — Finger contact, facial rig and dealing review

- Added 30 weighted finger bones to the existing Grab3D mesh, independent eyelid motion and four mouth shapes in addition to the relaxed smile. The preview offers a greeting with the browser's Vietnamese voice when available.
- Revised the shoulder, wrist and card paths throughout the seven cues. The fifth card follows a continuous path from the hand to its place on the felt. The deck is about 60% thinner and has distinct paper edges.
- Added pose sampling for hand, sleeve and card clearance across all cues and both valid spreads. The preview exports the chosen deal slot with the new finger and face tracks.
- Passed 108 tests, TypeScript typecheck and production build. Chrome WebGL played all seven cues and five deal positions, checked the fifth deal and blink at fixed times, exported the 54-joint GLB, completed both 9:16 spreads, and loaded the fallback with the GLB blocked. The test browser had no Vietnamese voice installed, so the greeting was checked visually. LIVE Studio capture remains pending.

## P3 — Hand-led turn and Vietnamese narration

- Separated pickup, placement, turn and release. The card settles face down first. Its opposite edge stays supported by the felt as the index and thumb guide the free edge. Added a regression test for the fifth slot's contact and hinge position, with the sampled reach and sleeve checks retained for both spreads.
- Added local VAIS1000 synthesis and Web Audio playback. The preview plays a greeting and a sample reading, and the overlay starts the revealed reading after the last deal. The server streams reading audio sentence by sentence while the scene drives the mouth from the sound envelope and Vietnamese syllable shapes.
- Verified 110 tests, TypeScript typecheck and build. Chrome played all seven actions and exported a 54-joint GLB. Chrome audio checks played the full greeting and sample, verified an authorized LIVE reading continued after the operator completed the ticket, and rejected audio requests before the spread was revealed. LIVE Studio capture remains pending.

## P3 — Palm support and three-pass riffle

- Fitted the held deck to sampled skinned palm vertices, and checked transfer clearance before the hands rotate over the deck.
- Replaced the single-packet shuffle with three tabletop riffles. Twelve individually posed papers preserve the interleaved order between passes. Their tracks are included in the Shuffle GLB clip.
- Kept the placed props on the felt after the deal, including both three- and five-card spreads.
- Passed 113 tests, TypeScript typecheck and the production build. Chrome checked the shuffle, draw grip and fifth slot, played all seven motions, and completed both live overlay spread sizes in a 9:16 viewport. The GLB export contained 54 bones and seven clips, with 12 animated papers in the shuffle clip. TikTok LIVE Studio capture remains pending.

## Rider–Waite–Smith readings in Vietnamese

- Wrote 156 card-specific interpretations and keyword sets for the 78-card deck, following [Waite's *The Pictorial Key to the Tarot*](https://en.wikisource.org/wiki/The_Pictorial_Key_to_the_Tarot/Part_3). The Minor Arcana now reads directly from the card catalogue.
- Added an expandable explanation for each revealed card in the portrait overlay. The full interpretation remains accessible when the caption is shortened to fit the card.
- Passed 116 tests, TypeScript typecheck and the production build. Tests cover all 156 distinct entries, representative reversals, and the exact card text and orientation used by Lu Na on both spread sizes.

## Pointing and card highlights during narration

- Tied the pointing gesture and highlighted card to the audio segment as it begins playback. Each card stays highlighted throughout its explanation. The highlight clears when the spoken summary starts.
- Used the existing arm rig and index finger joints to aim above the settled cards. Verified the pointing ray and arm lengths at all eight slot positions across the three- and five-card spreads.
- Passed 117 tests, TypeScript typecheck and the production build.

## Topic-focused spread narration

- Kept the complete Rider–Waite–Smith meanings in the reading result and used card-specific topic cues for the on-screen and spoken explanations.
- Recognized upcoming relationship questions, reconnecting with an ex and meeting someone new. The outlook and advice address the selected relationship topic and the question's focus.
- Passed 119 tests, TypeScript typecheck and the production build. Tests compare love and financial readings using the same cards and verify the relationship outlook and narration in both spread sizes.
- In Chrome Simulation Mode, submitted an upcoming-love question in the dashboard and completed three- and five-card readings. The overlay showed the relationship outlook and highlighted each card in sequence. Web Audio played the complete narration for both spreads, and the highlight cleared during the summary.

## Classic Rider–Waite–Smith artwork and spoken explanations

- Bundled all 78 faces from the public-domain 1910 Pamela-A edition as WebP files. The dashboard, overlay and the 3D card turn use the same card ID, artwork and orientation. [Individual artwork sources](../public/assets/tarot/cards/README.md)
- Lu Na reads the card's oriented meaning before the interpretation for the question. The overlay shows both while pointing to the card. The full text stays available after the reading.
- Expanded question-specific wording for relationship trust and conflict, career decisions, budgeting and debt, family connections, and personal habits.
- Passed 120 tests, typecheck and the production build. Chrome decoded all 78 local artwork files.
- On the production preview in Chrome Simulation Mode, completed a 3-card relationship reading and a 5-card career reading. Verified classic upright and reversed artwork in WebGL and on-screen cards, both explanation fields, complete voice playback, and synchronized highlighting through card five and the summary.

## Madame Luna live overlay refresh

- Redesigned the portrait overlay with a plum-and-gold frame, clearer reveal progress, and an expanded explanation panel that follows the spoken card. Cormorant Garamond and Be Vietnam Pro ship locally with Vietnamese glyphs and their license notices.
- Restarted the main local web app on port 5173. In Chrome at 540 × 960, completed a three-card relationship reading and a five-card career reading. The fifth card was pointed at, highlighted and narrated in order. Its full explanation fit in the capture. At 390 px, all five cards stayed in one row without horizontal overflow.
- Passed 120 tests, TypeScript typecheck and the production build. TikTok LIVE Studio capture remains pending.

## Single-scene layout for 9:16 capture

- Placed the question and current spoken sentence above Luna, with the three- or five-card spread at her table. The portrait scene reserves space at the top, right and bottom. The full reading remains available below the capture canvas.
- The spoken card index now drives a gold outline on the 3D table as well as the face in the overlay. Each spoken sentence retains its original audio index and carries its interpretation section.
- Checked the main site on port 5173 in Chrome at 540 × 960. In the five-card spread, all fifth-card captions stayed inside the panel, the index finger and both highlights identified the fifth card, and the simulated top, right and bottom masks left the card artwork and captions visible.
- Direct verification in TikTok LIVE Studio requires a machine with the application. The local verification used Chrome with simulated overlays on Zorin OS.

## Full-height mobile presentation

- Filled the phone viewport vertically and extended the room and table across the scene. Enlarged Luna and the caption text.
- Replaced the shared spread panel with separate card faces and captions. Each label sits below its artwork, and the card being read lifts and glows.
- Verified the main site on port 5173 at 390 × 844 in Chrome. Both spreads show larger, independent faces. The fifth card matched the spoken explanation and its position on the 3D table.

## 2026-12-31 — P4.1 TikTok LIVE connection

- Added exact `tiktok-live-connector@2.4.0` dependency (MIT; Node >=20) and updated the provider to disable initial backlog processing.
- Added TarotTikTokAdapter for connect/disconnect, CHAT, GIFT, MEMBER, ROOM_USER, LIKE, FOLLOW and SHARE.
- Normalized TikTok user IDs as strings, usernames, nicknames and avatar URLs.
- Added gift combo final-packet handling, event deduplication, bounded in-memory activity/viewer feeds and reconnect backoff.
- Added Dashboard TikTok connect/disconnect controls, viewer count and real-time activity feed.
- Kept P4.1 telemetry-only: real comments do not create Tarot tickets and real gifts do not modify queue tiers.
- Added adapter tests and Socket.IO integration test using fake connector events.
- Real TikTok LIVE room validation remains pending. Run `npm install` to refresh the local lockfile after pulling this commit.

**CI verification:** [run 52944405545](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/52944405545) on commit `a8ce7f5` passed 126/126 tests, typecheck, production build, startup smoke and Windows launcher smoke. Real TikTok LIVE room verification remains pending.


## 2026-12-31 — P4.2 TikTok comment parser

P4.2 accepts explicit Vietnamese commands (`bói tình yêu: câu hỏi`, `bói sự nghiệp: câu hỏi`, `bói tài chính: câu hỏi`, `bói gia đình: câu hỏi`, `bói bản thân: câu hỏi`, `bói tương lai: câu hỏi`) with or without accents, plus documented topic aliases such as `LOVE | câu hỏi`. Normal chat remains in the feed. Questions must contain a letter or digit, be nonempty and at most 500 characters. The adapter requires a stable platform user ID, message ID and room ID; nickname and username are not queue identities. Valid requests enter the existing server-authoritative queue as `tiktok:<platform ID>`. The adapter enforces a 5-second per-user interval between accepted live requests, not a lifetime or session quota; users may submit again after the interval. QueueManager deduplicates accepted event IDs across restarts when SQLite is enabled, including after adapter dedupe expiry/reconnect. Gifts remain telemetry-only until P4.3. Real-room validation is pending.

Added parser and adapter tests and expanded fake-connector Socket.IO integration. QueueManager and real gift behavior are unchanged.

P4.2 CI: [run 52973174376](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/52973174376) on `d4e36dc` passed 131/131 tests, TypeScript, production build, development startup smoke and Windows launcher smoke. Fake connector payloads only; real TikTok LIVE and browser UI validation remain pending.

## P4.3 — Live gift mapping (2026-12-31)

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

### Windows VAIS1000 installer fix

Use Git for Windows tar and bzip2 when available. Pass archive basename and relative output directory to tar with the temporary directory as the native working directory, avoiding Windows drive-letter/backslash interpretation. Ignore inherited TAR_OPTIONS. SHA-256 verification and cleanup remain unchanged. Added an actual small tar.bz2 extraction test to Linux tests and Windows launcher smoke; full VAIS1000 installation on the operator machine remains to be verified.

### P4.6 realtime diagnostics

Dashboard separates chat/gift/all feeds (80 each), labels session counters, counts completed valid gift items and reported diamond units separately from event count, and shows freshness/source of viewer statistics and last event age. Initial room data cannot overwrite a pushed viewer count received during connect. Viewer count follows TikTok roomUser packets, not join counts; a 30s stale label is a diagnostic threshold, not a guarantee of delivery. Combo credit still occurs only on final packets. Screenshots from a public room establish connectivity but not exact count parity or latency. No change to queue, database or connector version.

### P4.6 viewer count fallback

When the latest viewer statistic is at least 20 seconds old, the adapter calls the pinned connector's documented fetchRoomInfo(roomId) method, at most once per interval with exponential failure backoff up to 120 seconds. It accepts only current-viewer fields (not cumulative visits), rejects a mismatched room, ignores late results after disconnect or a newer WebSocket statistic, and does not count HTTP refreshes as live chat events. Dashboard labels WebSocket vs room-statistics source and keeps the last known value with a warning when polling fails. No reconnect or gift logic changes. Actual provider freshness and agreement with TikTok web remain to be verified in a live room.

## P4.6 — LIVE-only operator dashboard (2026-12-31)

P4.6 operator change: Tarot Dashboard now accepts live TikTok input only. Removed the simulated comment form and gift buttons; kept manual reading controls, AUTO, real event feed, queue fairness and SQLite. Runtime rejects old simulated Tarot socket requests with SIMULATION_DISABLED (even while disconnected). Internal integration tests can explicitly opt in via createGameServer({ enableTarotSimulationForTests: true }); that test-only option is not exposed through the runtime, UI or environment and is blocked while the TikTok connection is not DISCONNECTED. Existing database entries are deliberately preserved; use a separate test database if needed. Boss Battle simulation and branch main remain unchanged.

### Luna karaoke captions (P4.6)

Overlay and existing host voice preview highlight the currently spoken Vietnamese whitespace-delimited word/syllable in yellow, with earlier words gold. The caption uses decoded Web Audio playback time, existing sentence cues and approximate speech-activity/word-length boundaries. VAIS1000 does not expose exact word timestamps in the current API; this is estimated synchronization, not forced alignment. Caption clears at cancellation/end and does not control AUTO or reveal timing. Preview at /tarot-host-test via the sample voice button; no live comment simulation is reintroduced. Added pure timing/token tests; actual audio alignment and portrait capture still need operator validation.

### Smart Vietnamese comment parser (P4.6)

Natural Vietnamese requests no longer require colon or pipe syntax. Recognizes nine topics (LOVE, CAREER, MONEY, FAMILY, SELF, FUTURE, STUDY, FRIENDSHIP, GENERAL), including common abbreviations and name/date prefixes. Specific topics outrank broad time wording; first specific mention wins. Explicit legacy commands remain valid. Recognizable profile prefixes, dates and contact numbers are stripped from the queued question; dates are not used for readings. Raw incoming chat may remain in the operator-only transient event feed; name removal is heuristic and cannot guarantee anonymization of arbitrary text. Ordinary chat and room logistics are ignored; unsupported high-stakes prediction requests are rejected. Study and friendship have contextual spreads and card lenses; GENERAL uses broad future lenses with its own spread. Existing gift mapping, five-second cooldown, distinct valid ticket policy, and SQLite unchanged. Rules are local and heuristic, not an LLM or universal semantic recognition. Real-room validation pending.

### Vietnamese relationship shorthand regression

Normalize common breakup, reconnection, and dating shorthand (chtay, ctay, ch tay, qlai, iu nhau) through a shared helper used by both parser and ReadingEngine. Relationship-only requests map to GENERAL unless a more specific topic is present; coworkers/friends must not be automatically mapped to LOVE. Add synthetic two-profile/date fixture, live adapter/gift integration and relationship-stability advice tests. Birth dates are not used to predict a relationship outcome. Existing queue policy unchanged. Real-room coverage remains incomplete.
