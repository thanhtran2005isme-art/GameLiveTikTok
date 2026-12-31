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

## P3 — Original 3D host V1 (visual verification pending)

1. [x] Add a host stage to `/tarot-live` without changing the server session contract.
2. [x] Reuse the existing Hero_69 Spine 2D model as a temporary character fallback; map idle/start/deal to existing clips.
3. [x] Add a perspective deck prop, table, card travel and 3D flip presentation using CSS transforms.
4. [x] Trigger one deal/flip sequence for each server reveal increment.
5. [x] FREE/PRIORITY render three cards; PREMIUM renders five.
6. [x] Preserve an illustrated fallback if the Spine assets fail to load.
7. [x] Create original Three.js character with articulated mesh joints and GLB export.
8. [x] Replace the Spine placeholder with Madame Luna; [ ] validate model scale, lighting, camera and animation timing.
9. [ ] Browser/WebGL visual check at 9:16 and TikTok LIVE Studio capture check.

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


## Original 3D host V1 — Madame Luna
- Replaces the Zoro placeholder with original procedural Three.js meshes, materials, articulated hands, a held deck and animated draw/deal/turn sequence. No external character assets.
- Preview: `/tarot-host-test` (Idle, Shuffle, five target positions, Draw/Deal/Reveal, export GLB). Export uses sampled transform animation clips, not a skinned armature; the exported file can be edited in Blender.
- The live overlay keeps server-authoritative reveal counts and CSS card faces; the 3D hand/card prop is visual only. WebGL failures retain the HTML card display.
- This is a stylized V1; browser visual approval, finger articulation, lip sync and production-grade sculpting are not complete. CI and visual verification must be reported separately.


### Madame Luna V1 details
- Source: `src/tarot/TarotReaderModel.js` (original procedural Three.js geometry and materials).
- React/WebGL wrapper: `src/tarot/TarotReaderCanvas.tsx`.
- Preview: `/tarot-host-test`.
- GLB export is available from the preview; it contains sampled node transforms, not a skinned skeleton.
