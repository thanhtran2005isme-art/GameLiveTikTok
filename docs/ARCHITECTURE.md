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

QueueManager, TarotDeck and ReadingEngine are domain modules. They are not yet wired into server runtime, Socket.IO or UI.

- PREMIUM card interpretations include extra per-position context and a more detailed reflective next-step prompt; FREE/PRIORITY use concise standard interpretations.
