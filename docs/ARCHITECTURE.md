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
- `server/src/tarot/TarotDeck.ts`: 78-card catalogue, local image paths, secure no-repeat draw and orientation.
- `server/src/tarot/ReadingEngine.ts`: tier validation, topic-specific 3/5-card spreads, per-card interpretation and synthesis.
- `public/assets/tarot/cards/`: 78 original symbolic SVG card fronts.

## Deck and reading rules

- 22 Major Arcana + 56 Minor Arcana, 14 cards per suit.
- Each card has stable ID, VI/EN names, suit, upright/reversed keywords and meanings, and local SVG artwork.
- SVGs are original symbolic art, not copied commercial deck scans.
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
- `src/tarot/TarotLiveOverlay.tsx`: vertical 9:16 overlay. It renders only the first `revealedCardCount` cards from the authoritative reading snapshot.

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


## P3 host/dealing prototype

- `src/tarot/TarotHostStage.tsx` loads the available Hero_69 Spine 2D skeleton as a temporary character fallback.
- Current animation mapping is `idling` (idle), `standby` (start/shuffle placeholder) and `swipe` (deal placeholder). The source model has no purpose-built Tarot shuffle or card-deal clips.
- The deck prop, table and card objects use CSS perspective/3D transforms. A server reveal increment starts a deal motion; after the deal transition the corresponding card flips face-up.
- The server remains authoritative. `TarotSession.revealNextCard()` controls which card may be revealed; the client only animates that state.
- **Actual 3D host is not included yet.** No GLB/GLTF/FBX/VRM model exists in the current repository. See `public/assets/tarot/host/README.md` for the required asset contract.

## Original 3D host V1 — Madame Luna
- Replaces the Zoro placeholder with original procedural Three.js meshes, materials, articulated hands, a held deck and animated draw/deal/turn sequence. No external character assets.
- Preview: `/tarot-host-test` (Idle, Shuffle, five target positions, Draw/Deal/Reveal, export GLB). Export uses sampled transform animation clips, not a skinned armature; the exported file can be edited in Blender.
- The live overlay keeps server-authoritative reveal counts and CSS card faces; the 3D hand/card prop is visual only. WebGL failures retain the HTML card display.
- This is a stylized V1; browser visual approval, finger articulation, lip sync and production-grade sculpting are not complete. CI and visual verification must be reported separately.
