# Next steps — Tarot LIVE

> Continue on `tiktok-live-game-2`. Keep `main` unchanged.

## Current baseline

- Queue domain: `shared/tarot-types.ts`, `server/src/tarot/QueueManager.ts`.
- Tests: `server/src/tarot/QueueManager.test.ts`.
- Latest implementation commit: `3b47b01a8b9efba85b6b71506fdb9611ad08bc24`.
- [CI run 52694276117](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/52694276117): 67/67 tests, typecheck, build and Windows launcher smoke passed.
- Queue Manager is not wired into server/Socket.IO/UI yet.

## Accepted rules

1. FREE: 3 cards, FIFO.
2. PRIORITY: 1–9 gift coins, 3 cards.
3. PREMIUM: 10+ gift coins, 5 cards and detailed interpretation.
4. PREMIUM before PRIORITY; FIFO within a tier.
5. Two paid readings then one FREE if FREE is waiting.
6. If paid is empty, serve FREE FIFO. If FREE is empty, continue paid.
7. No per-user reading quota; each valid request is a separate ticket.
8. Gift upgrades the viewer's oldest waiting ticket; if none waits, hold gift credit for the next request.
9. A gift never mutates an active reading.
10. Event ID deduplication prevents duplicate transport events, not repeat user requests.

## P0 — Queue Manager complete

- [x] Shared Tarot domain types.
- [x] FREE / PRIORITY / PREMIUM classification and card-count policy.
- [x] FREE FIFO and paid-tier ordering.
- [x] Two-paid-to-one-free fairness and empty-lane fallback.
- [x] Gift upgrades, accumulation and pending gift credits.
- [x] Unlimited requests per viewer.
- [x] Duplicate event-ID protection.
- [x] Active ticket lifecycle and immutability.
- [x] 23 targeted unit tests.
- [x] Full CI.

## P1 — Tarot deck and reading engine

1. Define 78 card records (or start with 22 Major Arcana if art/content licensing requires).
2. Add stable IDs, Vietnamese/English names, suit/arcana, keywords and upright/reversed meanings.
3. Implement unbiased draw without replacement inside each spread.
4. Define topic-specific three-card positions for FREE/PRIORITY.
5. Define five-card PREMIUM spread and detailed interpretation data.
6. Test uniqueness, orientation, card count and independence from gift tier.

## P2 — Simulation Mode

- Simulated comments with nickname, topic and question.
- Simulated gifts with gift name, coin value and repeat count.
- Exercise 1, 9, 10 coins, repeat gift accumulation and gift during active reading.
- Show queue lane, tier, position and selection reason.

## P3 — Server, Admin and LIVE overlay

- Wire QueueManager into a server-authoritative Tarot session.
- Socket.IO events for comment, gift, queue snapshot and reading lifecycle.
- Admin: Next, Skip, Remove, Finish, Pause/Resume and gift threshold settings.
- 9:16 portrait overlay with viewer, topic, question, cards and interpretation.

## P4 — 3D host and dealing

- Rigged GLB character with idle, shuffle, draw, deal and reveal animations.
- Animate cards from hand anchor to table positions.
- FREE/PRIORITY deals 3; PREMIUM deals 5.
- Keep animation separate from authoritative queue/deck state.

## P5 — TikTok event integration

Only after Simulation Mode acceptance and explicit owner approval. TikTok LIVE Studio is the capture/broadcast layer, not the event API.

## Zorin OS

```bash
cd ~/GameLiveTikTok
git branch --show-current
git status --short
npm test
npm run typecheck
npm run build
```
