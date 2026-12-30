# Tarot LIVE

> A browser-based TikTok LIVE tarot experience. A 3D host shuffles and deals cards one by one while a realtime queue selects viewers from free and gift-priority lanes.

**Active branch:** `tiktok-live-game-2`  
**Development OS:** Zorin OS / Linux  
**Current phase:** Product specification accepted; Tarot runtime implementation has not started.  
**Input mode:** Local Simulation Mode first. TikTok LIVE API is not connected.

## Product rules

- Every viewer can request a FREE reading: 3 cards, FIFO.
- A gift worth 1–9 coins creates or upgrades a PRIORITY request: 3 cards, priority queue.
- A gift worth 10 or more coins creates or upgrades a PREMIUM request: 5 cards, detailed interpretation, highest paid priority.
- Queue fairness: two paid readings, then one FREE reading when a FREE request is waiting.
- If no paid request exists, serve FREE requests FIFO. If no FREE request exists, continue paid requests.
- No per-user reading limit. Every valid request is a separate ticket, including repeat requests from the same viewer.
- Gift tier changes queue position and reading depth, never the positivity or certainty of the card result.

Full accepted specification: [docs/TAROT_LIVE_SPEC.md](docs/TAROT_LIVE_SPEC.md).

## Viewer comment examples

```text
LOVE | Người ấy có thật lòng với mình không?
CAREER | Công việc hiện tại có nên tiếp tục không?
MONEY | Tài chính 3 tháng tới cần chú ý điều gì?
FAMILY | Làm sao cải thiện mối quan hệ trong gia đình?
SELF | Mình đang cần thay đổi điều gì?
FUTURE | Cơ hội nào nên chú ý trong thời gian tới?
```

Do not request full legal names, dates of birth, phone numbers or addresses in public chat. Nickname, topic and question are enough for Tarot.

## Technology direction

- Frontend: React + TypeScript + Vite.
- Backend: Node.js + TypeScript.
- Realtime: Socket.IO.
- 3D: Three.js / React Three Fiber.
- Live broadcast: TikTok LIVE Studio captures the browser overlay.
- Storage: start with SQLite or a durable local store; choose PostgreSQL if hosted multi-session operation is needed.

## Zorin OS quick start

This branch currently inherits the previous Boss Battle application shell. The Tarot UI and runtime are not implemented yet. Do not treat the old Boss Battle Dashboard or routes as the Tarot product.

Check the local environment:

```bash
node -v
npm -v
git branch --show-current
```

Expected branch: `tiktok-live-game-2`. The first implementation task is to create the Tarot queue domain and tests before wiring UI.

## Project handoff

- [Current status](docs/PROJECT_STATUS.md)
- [Next steps](docs/NEXT_STEPS.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Decisions](docs/DECISIONS.md)
- [Change history](docs/CHANGELOG.md)
- [Development log](docs/DEVELOPMENT_LOG.md)
