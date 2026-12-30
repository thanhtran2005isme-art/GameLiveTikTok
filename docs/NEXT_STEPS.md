# Next steps — Tarot LIVE

> Continue on `tiktok-live-game-2`. Keep `main` unchanged.

## Current baseline

- Queue: `server/src/tarot/QueueManager.ts`.
- Deck: `server/src/tarot/TarotDeck.ts`.
- Reading engine: `server/src/tarot/ReadingEngine.ts`.
- Shared types: `shared/tarot-types.ts`.
- Card art: `public/assets/tarot/cards/` (78 SVGs).
- CI must be checked against the current commit.

## P0 — Queue Manager complete

- [x] FREE FIFO, paid tier ordering and 2:1 fairness.
- [x] Gift upgrades, accumulation and pending credits.
- [x] Unlimited requests per viewer and event deduplication.
- [x] Active ticket lifecycle and tests.

## P1 — Tarot deck and ReadingEngine complete

- [x] 78 cards: 22 Major and 56 Minor Arcana (14 per suit).
- [x] Vietnamese/English names, upright/reversed keywords and meanings.
- [x] 78 original local SVG card faces.
- [x] Secure no-repeat draw and independent orientation.
- [x] FREE/PRIORITY 3-card and PREMIUM 5-card spreads.
- [x] Topic-specific positions and interpretation for LOVE, CAREER, MONEY, FAMILY, SELF and FUTURE.
- [x] Tests for deck count, asset presence, uniqueness, orientation and reading output.
- [x] Full CI: [run 52697659658](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/52697659658), 84/84 tests, typecheck, production build, startup smoke and Windows launcher smoke passed.

## P2 — Simulation Mode (next)

1. Add comment simulator with nickname, topic and question.
2. Add gift simulator with name, coin value and repeat count.
3. Wire QueueManager and ReadingEngine into a server-authoritative Tarot session.
4. Add Socket.IO events for requests, gifts, queue snapshots and reading lifecycle.
5. Show FREE/PRIORITY/PREMIUM lanes, tier, position and card count in Admin.
6. Start/finish a reading and publish the result to the live overlay.
7. Test gifts during active reading and repeat requests from the same viewer.

## P3 — Admin and LIVE overlay

- Controls: Next, Skip, Remove, Finish, Pause/Resume and gift thresholds.
- 9:16 overlay: host, current viewer, topic, question, cards and interpretation.
- Reveal cards one at a time from server-authoritative reading state.

## P4 — 3D host and dealing

- Rigged GLB with idle, shuffle, draw, deal and reveal animations.
- Animate cards from hand anchor to table positions.
- FREE/PRIORITY deals 3; PREMIUM deals 5.

## P5 — TikTok integration

Only after Simulation Mode acceptance and explicit owner approval. TikTok LIVE Studio is the capture layer, not the event API.

## Zorin OS

```bash
cd ~/GameLiveTikTok
git branch --show-current
git status --short
npm test
npm run typecheck
npm run build
```
