# Tarot LIVE

TikTok LIVE Tarot experience. Viewers register through simulated comments, gifts improve queue priority and reading depth, and the live overlay reveals cards one by one.

**Repository:** https://github.com/thanhtran2005isme-art/GameLiveTikTok  
**Active branch:** `tiktok-live-game-2`  
**Development:** Zorin OS / Linux · Node.js 22  
**Current phase:** P3 original 3D host V1 implemented; visual verification pending. Real TikTok events remain disabled.

## Run

```bash
cd ~/GameLiveTikTok
npm ci
npm run dev
```

- Tarot Dashboard: http://127.0.0.1:5173/
- 9:16 live overlay: http://127.0.0.1:5173/tarot-live
- Legacy Boss Battle dashboard: http://127.0.0.1:5173/boss
- Legacy game display: http://127.0.0.1:5173/game

Capture the `/tarot-live` window in TikTok LIVE Studio. It is designed for a vertical 9:16 canvas.

## Product rules

| Tier | Entry | Cards | Interpretation | Queue |
|---|---|---:|---|---|
| FREE | Valid comment, no gift | 3 | Standard | FIFO free queue |
| PRIORITY | Gift 1–9 coins by default | 3 | Standard | Paid queue |
| PREMIUM | Gift >=10 coins by default | 5 | Detailed | Highest paid tier |

- PREMIUM before PRIORITY; FIFO within each tier.
- At most two paid readings while FREE is waiting, then one FREE.
- If one lane is empty, continue the other lane.
- Unlimited requests per viewer; each valid request is a separate ticket.
- Gifts upgrade the oldest waiting ticket. If none waits, gift credit is held for the next request.
- Gifts never mutate an active reading or bias card selection.

## P2 Simulation Mode

1. Enter nickname, topic and question, then submit a simulated comment.
2. Send simulated gifts worth 1, 5, 10, 20 or 50 coins; repeat count is configurable.
3. Backend classifies the ticket through QueueManager.
4. Dashboard shows FREE and paid queues, ticket details and the paid streak.
5. Admin clicks Next to start a reading, Reveal Next to flip one card, and Finish to complete it.
6. The 9:16 overlay receives server snapshots and only displays cards as the reveal count advances.

Simulation maps a nickname to a stable synthetic viewer ID. Two viewers using the same nickname share one simulated identity. A future TikTok adapter must use the platform user ID.

## Tarot deck and engine

- 78 cards: 22 Major Arcana + 56 Minor Arcana.
- Vietnamese/English names, upright/reversed keywords and meanings.
- 78 original local SVG card faces in `public/assets/tarot/cards/`.
- Secure no-repeat draw using Node.js crypto `randomInt` and partial Fisher–Yates.
- FREE/PRIORITY: 3 cards; PREMIUM: 5 cards.
- Topic spreads: LOVE, CAREER, MONEY, FAMILY, SELF and FUTURE.
- Deterministic interpretation; no external AI/API dependency.

## Main modules

- `server/src/tarot/QueueManager.ts` — queue priority and fairness.
- `server/src/tarot/TarotDeck.ts` — card catalogue and secure draw.
- `server/src/tarot/ReadingEngine.ts` — spread and interpretation generation.
- `server/src/tarot/TarotSession.ts` — server-authoritative reading lifecycle.
- `server/src/createGameServer.ts` — Socket.IO and HTTP integration.
- `src/tarot/TarotDashboard.tsx` — simulation/admin screen.
- `src/tarot/TarotLiveOverlay.tsx` — 9:16 live overlay.

## Verify

```bash
npm test
npm run typecheck
npm run build
```

Keep Tarot work on `tiktok-live-game-2`; keep `main` unchanged. Real TikTok LIVE integration is intentionally disabled.

CI validation: [run 52700683366](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/52700683366) passed **96/96 tests**, startup smoke, TypeScript typecheck, production build and Windows launcher smoke.


## P3 host and dealing prototype

- The overlay now includes an animated host stage and a perspective card table.
- The repository's `69/Hero_69.json` asset is a **2D Spine 3.8.75 skeleton** (35 bones, 33 slots, 14 animations), not a 3D model.
- Temporary host animation mapping: `idling` for idle, `standby` while starting/shuffling, and `swipe` for each deal. These are reused 2D clips, not purpose-built Tarot motions.
- Deck prop, card travel and card flips use CSS 3D transforms. FREE/PRIORITY show 3 positions; PREMIUM shows 5.
- A real 3D character is still pending. Add a licensed/owned rigged model at `public/assets/tarot/host/tarot-reader.glb` with animation clips for Idle, Shuffle, Draw/Deal and Reveal. See `public/assets/tarot/host/README.md`.
- The host stage remains a fallback presentation until that GLB asset is supplied; do not describe the current Spine character as 3D.

CI validation: [run 52713823473](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/52713823473) passed **96/96 tests**, startup smoke, TypeScript typecheck, production build and Windows launcher smoke. The host remains a 2D Spine fallback until a real GLB model is supplied.

## Original 3D host V1 — Madame Luna
- Replaces the Zoro placeholder with original procedural Three.js meshes, materials, articulated hands, a held deck and animated draw/deal/turn sequence. No external character assets.
- Preview: `/tarot-host-test` (Idle, Shuffle, five target positions, Draw/Deal/Reveal, export GLB). Export uses sampled transform animation clips, not a skinned armature; the exported file can be edited in Blender.
- The live overlay keeps server-authoritative reveal counts and CSS card faces; the 3D hand/card prop is visual only. WebGL failures retain the HTML card display.
- This is a stylized V1; browser visual approval, finger articulation, lip sync and production-grade sculpting are not complete. CI and visual verification must be reported separately.
