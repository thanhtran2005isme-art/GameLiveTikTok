# Next steps — Tarot LIVE

> Continue on `tiktok-live-game-2`. Keep `main` unchanged.

## Current baseline

- Queue: `server/src/tarot/QueueManager.ts`.
- Deck: `server/src/tarot/TarotDeck.ts`.
- Reading engine: `server/src/tarot/ReadingEngine.ts`.
- Session: `server/src/tarot/TarotSession.ts`.
- Dashboard: `src/tarot/TarotDashboard.tsx`.
- Live overlay: `src/tarot/TarotLiveOverlay.tsx`.
- Card art: `public/assets/tarot/cards/` (78 SVGs).
- Runtime is local Simulation Mode only; TikTok event integration is disabled.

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
- [x] Topic-specific positions and interpretation for six topics.

## P2 — Simulation Mode complete

- [x] Comment registration with nickname, topic and question.
- [x] Gift simulation with 1, 5, 10, 20 and 50 coin values plus repeat count.
- [x] Server maps gifts to tiers through QueueManager.
- [x] Stable synthetic user ID derived from nickname for simulation.
- [x] Server-authoritative TarotSession combines QueueManager and ReadingEngine.
- [x] Socket.IO events for comments, gifts, admin actions and snapshots.
- [x] Two queues shown separately in the Dashboard.
- [x] Next, Reveal Next and Finish controls.
- [x] 9:16 overlay receives snapshots and reveals only the cards authorized by the server.
- [x] Tests cover gift upgrades, pending credit, repeat gifts, active-reading immutability and reveal progression.
- [x] Full CI: [run 52700683366](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/52700683366), 96/96 tests, typecheck, production build, startup smoke and Windows launcher smoke passed.

## P3 — 3D host and synchronized dealing (next)

1. Add the 3D character scene to `/tarot-live` without changing the server session contract.
2. Load a rigged GLB and verify idle, shuffle, draw, deal and reveal animations.
3. Add a deck prop and card objects aligned to the character's hand/table anchors.
4. Trigger one draw/deal animation for each server reveal event.
5. FREE/PRIORITY reveal three cards; PREMIUM reveals five.
6. Preserve a non-3D fallback overlay when WebGL or model assets are unavailable.

## P4 — Production readiness

- Add persistence if the stream must survive server restarts.
- Add operator authentication before exposing dashboard controls outside localhost.
- Add gift catalog mapping and real platform user IDs only after selecting a supported TikTok event provider.
- Keep real TikTok integration disabled until explicitly approved.

## Zorin OS

```bash
cd ~/GameLiveTikTok
git branch --show-current
git status --short
npm test
npm run typecheck
npm run build
```
