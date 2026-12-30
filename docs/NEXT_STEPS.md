# Next steps — Tarot LIVE

> Read this file first when resuming the Tarot branch. Do not follow the old Boss Battle handoff.

## Current baseline

- Project: Tarot LIVE.
- Repository: https://github.com/thanhtran2005isme-art/GameLiveTikTok.
- Required branch: `tiktok-live-game-2`.
- Development OS: Zorin OS / Linux.
- Product specification: [TAROT_LIVE_SPEC.md](TAROT_LIVE_SPEC.md).
- Current state: specification is documented; application runtime still contains inherited Boss Battle code. Tarot features are not implemented yet.
- Keep `main` unchanged. Do not merge this branch into main without explicit instruction.

## Accepted business rules

1. FREE is always available: 3 cards, FIFO.
2. PRIORITY: gifts worth 1–9 coins by default; 3 cards.
3. PREMIUM: gifts worth at least 10 coins by default; 5 cards and detailed interpretation.
4. Paid queue order: PREMIUM before PRIORITY; FIFO inside each tier.
5. Fairness: after two paid readings, serve one FREE request if one is waiting.
6. If paid queue is empty, serve FREE FIFO. If free queue is empty, continue paid.
7. No per-user reading count limit. Each valid request is a separate ticket, including repeated requests from the same viewer.
8. Duplicate transport event IDs are idempotent; this is not a user quota.
9. Comment chooses topic and question. Gift value chooses tier. Optional gift-to-topic mapping may be configured but must not override an explicit comment topic.
10. Never ask for legal full name or birth date in public chat.

## Implementation plan — do this in order

### P0 — Tarot domain and queue engine
- Add shared Tarot types: viewer, topic, question, tier, ticket, gift event, reading result.
- Implement deterministic QueueManager with two queues and paid streak counter.
- Implement FREE / PRIORITY / PREMIUM classification from gift coin value.
- Implement upgrades when gifts arrive for a viewer's oldest waiting ticket.
- Preserve unlimited distinct requests per viewer.
- Add unit tests for all queue acceptance cases in TAROT_LIVE_SPEC.md.

### P1 — Tarot deck and reading engine
- Add 78-card deck data (or stage 22 Major Arcana first if asset/content licensing requires it).
- Define upright/reversed meanings and topic-specific spread labels.
- Draw without replacement within each spread using unbiased randomness.
- FREE / PRIORITY draw 3; PREMIUM draw 5.
- Generate structured interpretation data, independent of gift tier except depth/number of cards.

### P2 — Simulation Mode
- Add a TikTok-like comment simulator with nickname, comment, and timestamp.
- Add gift simulator with configurable gift name and coin value.
- Test a 1-coin gift, 10-coin gift, cumulative gift upgrade, and gifts while a reading is active.
- Show queue lane, tier, queue position and the reason for selection.

### P3 — Admin and LIVE overlay
- Admin: queue controls, Next, Skip, Remove, Finish, Pause/Resume, tier/gift configuration.
- Live overlay: 9:16 portrait scene, 3D host, deck, table, current viewer/topic/question, cards and interpretation.
- Synchronize shuffle, one-by-one draw, placement, flip and interpretation with a server-authoritative reading state.

### P4 — 3D character and card dealing
- Select/import a rigged GLB character with idle, shuffle, draw, deal, reveal and idle animations.
- Attach deck/card motion to hand/table anchors.
- Cards are separate objects so FREE/PRIORITY deal three and PREMIUM deals five.
- Ensure 16:9/9:16 capture options and browser performance on Zorin OS.

### P5 — TikTok integration (later)
- Only evaluate real TikTok LIVE event integration after Simulation Mode passes all acceptance tests.
- TikTok LIVE Studio is the capture/broadcast application; it does not itself provide comment/gift events to the web app.

## Local development — Zorin OS

```bash
cd ~/GameLiveTikTok
git status
git branch --show-current
node -v
npm -v
```

Expected branch: `tiktok-live-game-2`. Do not pull `main` into this branch.

