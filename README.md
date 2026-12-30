# Tarot LIVE

> TikTok LIVE Tarot experience: viewers register with comments, gifts improve queue priority and reading depth, and a 3D host will shuffle and deal cards one by one.

**Branch:** `tiktok-live-game-2`  
**Development OS:** Zorin OS / Linux · Node.js 22  
**Current phase:** Queue Manager, 78-card Tarot deck and ReadingEngine domain implemented. Simulation UI, live overlay and 3D host are next.  
**Input:** Local Simulation Mode first; no real TikTok LIVE connection.

## Reading tiers

| Tier | Entry | Cards | Interpretation | Queue |
|---|---|---:|---|---|
| FREE | Comment, no gift | 3 | Standard | FIFO |
| PRIORITY | Gift 1–9 coins | 3 | Standard | Paid priority |
| PREMIUM | Gift 10+ coins | 5 | Detailed | Highest paid tier |

- PREMIUM before PRIORITY; FIFO within each tier.
- At most two paid readings while FREE is waiting, then one FREE.
- If one lane is empty, continue the other.
- Unlimited requests per viewer; each request is a separate ticket.
- Gifts upgrade the oldest waiting ticket; if none waits, credit is held for the next request.
- Gifts never mutate an active reading or bias card selection.

## Tarot deck and ReadingEngine

- 78 cards: 22 Major Arcana + 56 Minor Arcana.
- Vietnamese/English names, upright/reversed keywords and meanings.
- 78 original local SVG card faces in `public/assets/tarot/cards/`.
- Secure draw using Node.js crypto `randomInt` and partial Fisher–Yates; no repeats within one spread.
- FREE/PRIORITY: 3 cards; PREMIUM: 5 cards.
- Topic spreads and interpretation lenses: LOVE, CAREER, MONEY, FAMILY, SELF and FUTURE.
- Deterministic interpretation; no external AI/API dependency.

Code: `server/src/tarot/QueueManager.ts`, `TarotDeck.ts`, `ReadingEngine.ts`, `shared/tarot-types.ts`.

## Zorin OS

```bash
cd ~/GameLiveTikTok
git branch --show-current
npm ci
npm test
npm run typecheck
npm run build
```

Keep work on `tiktok-live-game-2`; keep `main` unchanged.

## Handoff

See [docs/NEXT_STEPS.md](docs/NEXT_STEPS.md), [docs/PROJECT_STATUS.md](docs/PROJECT_STATUS.md), [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and [docs/TAROT_LIVE_SPEC.md](docs/TAROT_LIVE_SPEC.md).

CI validation: [GitHub Actions run 52697659658](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/52697659658) on commit `dfeaa962` passed **84/84 tests**, startup smoke, TypeScript typecheck, production build and Windows launcher smoke.
