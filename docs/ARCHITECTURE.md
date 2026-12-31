# Architecture — Tarot LIVE

## Target flow

```text
Simulation Mode (current)     TikTok LIVE (future, disabled)
            \                    /
             -> Normalized Live Event
                         |
                   Queue Manager
                         |
                TarotDeck + ReadingEngine
                         |
              Authoritative Tarot Session
                         |
                     Socket.IO
                   /           \
            Admin Dashboard   9:16 Live Overlay
                                  |
                          3D host + deck + cards
                                  |
                            TikTok LIVE Studio
                            (capture only)
```

## Implemented domain modules

- `shared/tarot-types.ts`: topics, tiers, request/gift inputs, card definitions and reading output.
- `server/src/tarot/QueueManager.ts`: FREE FIFO, paid ordering, 2:1 fairness, gift upgrades, pending credits and unlimited requests.
- `server/src/tarot/TarotDeck.ts`: 78-card catalogue, local image paths, secure no-repeat draw and orientation. `RiderWaiteSmith.ts` supplies one Vietnamese reading and keyword set per card ID and orientation.
- `server/src/tarot/ReadingEngine.ts`: tier validation, topic-specific 3/5-card spreads, per-card interpretation and synthesis.
- `server/src/tarot/TarotReadingTopics.ts`: maps each card and orientation to a focused observation and action for the selected topic. The engine uses the question to recognize relationship outlook, reconnecting with an ex or meeting someone new.
- `public/assets/tarot/cards/`: 78 Rider–Waite–Smith 1910 Pamela-A faces served as local WebP images.

## Deck and reading rules

- 22 Major Arcana + 56 Minor Arcana, 14 cards per suit.
- Each card has stable ID, VI/EN names, suit, upright/reversed keywords and meanings, and local historical artwork.
- Node.js `crypto.randomInt` + partial Fisher–Yates prevents repeats in a spread.
- Orientation is independent of card selection and gift tier.
- FREE/PRIORITY: 3 cards; PREMIUM: 5 cards.
- Topic positions and interpretation lenses: LOVE, CAREER, MONEY, FAMILY, SELF, FUTURE.
- Reading output contains image path, name, orientation, keywords, general meaning, topic interpretation, summary, advice and disclaimer.
- ReadingEngine validates tier, card count and interpretation depth.

## Runtime status

## P2 runtime modules

- `server/src/tarot/TarotSession.ts`: owns QueueManager + ReadingEngine and controls the active reading, revealed-card count and last completed reading.
- `server/src/createGameServer.ts`: publishes `tarot:snapshot`, accepts comment/gift/admin Socket.IO events and exposes `GET /api/tarot/snapshot`.
- `src/tarot/TarotDashboard.tsx`: local comment/gift simulator, two queue lanes and Next/Reveal Next/Finish controls.
- `src/tarot/TarotLiveOverlay.tsx`: vertical 9:16 overlay. It renders only the first `revealedCardCount` cards from the authoritative reading snapshot. The overlay styles are in `src/tarot/tarot-live.css`. Both fonts are served locally with their license notices.

## Session contract

- Simulation comment input contains event ID, nickname, topic and question. The server derives a stable synthetic user ID from the nickname.
- Simulation gift input contains event ID, nickname, gift name, coin value and repeat count.
- QueueManager remains the source of truth for tier classification and queue fairness.
- ReadingEngine creates a reading only after the server selects the next ticket.
- `startNext()` creates one active reading; it does not start another while one is active.
- `revealNextCard()` advances exactly one card; the overlay never reveals future cards early.
- `finishActive()` completes the ticket and retains the last reading for the overlay.
- Gifts during an active reading apply to another waiting ticket or become pending credit; the active reading is not mutated.

The Tarot runtime is now wired for local Simulation Mode. It remains in-memory and does not connect to TikTok.

- PREMIUM card interpretations include extra per-position context and a more detailed reflective next-step prompt; FREE/PRIORITY use concise standard interpretations.


## Historical P3 host/dealing prototype

- `src/tarot/TarotHostStage.tsx` loads the available Hero_69 Spine 2D skeleton as a temporary character fallback.
- Current animation mapping is `idling` (idle), `standby` (start/shuffle placeholder) and `swipe` (deal placeholder). The source model has no purpose-built Tarot shuffle or card-deal clips.
- The deck prop, table and card objects use CSS perspective/3D transforms. A server reveal increment starts a deal motion; after the deal transition the corresponding card flips face-up.
- The server remains authoritative. `TarotSession.revealNextCard()` controls which card may be revealed; the client only animates that state.
- **Actual 3D host is not included yet.** No GLB/GLTF/FBX/VRM model exists in the current repository. See `public/assets/tarot/host/README.md` for the required asset contract.

## Current P3 host — Madame Luna

- The overlay and `/tarot-host-test` load the locally adapted Grab3D Mrs. Claus GLB. The preview plays and exports seven Tarot clips retargeted to the body skeleton. The original procedural host is the model-loading fallback.
- The active sequence greets, shuffles and deals each card authorized by the server. The HTML card flips during the prop turn and remains usable through the WebGL fallback.
- The adapted host uses weighted finger joints and a felt-supported turn. Local VAIS1000 narration plays after an operator enables audio, with lip movement driven by the playback clock. The voice route reads a spread after the server authorizes all its cards. TikTok LIVE Studio capture remains open.
- The shared narration script assigns a card index to each spoken sentence about a card. The overlay uses the index of the audio segment that starts playing to position the hand and highlight that card. The summary and advice carry no card index.
- Narration parts also carry their section. The capture panel displays the current sentence above the stage, and the matching card receives an outline on the table and in the on-screen spread. The full transcript stays below the 9:16 capture area.
- The spoken script presents the oriented meaning before the question interpretation for each card. The overlay and the 3D table resolve the same artwork from the server-authorized cards.

## P4.1 TikTok LIVE telemetry

- `server/src/adapters/TikTokLiveConnectorProvider.ts` dynamically imports the exact `tiktok-live-connector@2.4.0` runtime package. `processInitialData: false` prevents replay of the initial backlog.
- `server/src/adapters/TarotTikTokAdapter.ts` owns connect/disconnect, bounded reconnect, event normalization, event deduplication, recent viewer state and a bounded activity feed.
- `server/src/createGameServer.ts` creates the Tarot adapter, exposes `tarot:tiktok:connect` and `tarot:tiktok:disconnect`, and broadcasts `tarot:tiktok:snapshot`.
- `src/tarot/TarotDashboard.tsx` provides the username/URL input, connection state, viewer count, event counters and avatar-backed recent activity.
- P4.1 is telemetry-only. It does not call `TarotSession.addComment()` or `TarotSession.applyGift()`. P4.2/P4.3 own those business mappings.
- Platform IDs are normalized to strings. Avatar URLs are accepted only for HTTP(S). Missing profile fields are allowed.
- The connector's room-user statistic updates viewer count; member events indicate joins, not a complete viewer roster.
