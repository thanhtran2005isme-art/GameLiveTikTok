# Tarot LIVE

> TikTok LIVE Tarot experience: viewers register with comments, gifts improve queue priority and reading depth, and a 3D host shuffles and deals cards one by one.

**Branch:** `tiktok-live-game-2`  
**Development OS:** Zorin OS / Linux · Node.js 22  
**Current phase:** Queue Manager domain implemented; Tarot UI, deck and 3D host are not implemented yet.  
**Input:** Simulation Mode first; no real TikTok LIVE connection.

## Accepted reading tiers

| Tier | Entry | Cards | Interpretation | Queue |
|---|---|---:|---|---|
| FREE | Comment, no gift required | 3 | Standard | FIFO free queue |
| PRIORITY | Gift 1–9 coins by default | 3 | Standard | Paid priority |
| PREMIUM | Gift >=10 coins by default | 5 | Detailed | Highest paid tier |

- PREMIUM before PRIORITY; FIFO within each tier.
- At most two paid readings consecutively while FREE is waiting, then one FREE.
- If one lane is empty, continue the other lane.
- Unlimited requests per viewer; each valid request is a separate ticket.
- Gifts upgrade the viewer's oldest waiting ticket. If none waits, gift credit is held for their next request.
- A gift never mutates an active reading or biases card selection.

Full specification: [docs/TAROT_LIVE_SPEC.md](docs/TAROT_LIVE_SPEC.md).

## Queue Manager

- Types: `shared/tarot-types.ts`
- Engine: `server/src/tarot/QueueManager.ts`
- Tests: `server/src/tarot/QueueManager.test.ts`
- API: `addRequest()`, `applyGift()`, `startNext()`, `completeActive()`, `getSnapshot()`.

This is currently a tested domain module, not yet connected to Socket.IO or the Tarot UI.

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

- [Status](docs/PROJECT_STATUS.md)
- [Next steps](docs/NEXT_STEPS.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Decisions](docs/DECISIONS.md)
- [Development log](docs/DEVELOPMENT_LOG.md)
- [Changelog](docs/CHANGELOG.md)
