# Architecture — Tarot LIVE

## Target flow

```text
Simulation Mode (current)     TikTok LIVE (future, disabled)
            \                    /
             -> Normalized Live Event
                         |
                   Queue Manager
                         |
                Tarot Reading Engine
                         |
              Authoritative Session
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

- `shared/tarot-types.ts`: topics, tiers, request/gift inputs, queue ticket, tier policy and snapshot.
- `server/src/tarot/QueueManager.ts`: FREE FIFO, paid tier ordering, 2:1 fairness, gift upgrades/accumulation, pending credits, unlimited requests and active ticket lifecycle.
- `server/src/tarot/QueueManager.test.ts`: 23 targeted acceptance/boundary tests.

## Planned modules

- `server/src/tarot/TarotDeck.ts`: unbiased draw and upright/reversed orientation.
- `server/src/tarot/ReadingEngine.ts`: 3-card and 5-card spreads with structured interpretations.
- Simulation adapter for local comments and coin-valued gifts.
- `src/tarot-admin/`: queue/session dashboard.
- `src/tarot-live/`: portrait live overlay and 3D host.

## Queue contract

QueueManager is a pure domain module, not yet wired into server or UI.

- FREE requests enter FIFO.
- PRIORITY (1–9 coins) and PREMIUM (10+ coins) enter the paid queue.
- PREMIUM is selected before PRIORITY; FIFO within each tier.
- Paid FIFO uses a dedicated queue sequence assigned when a ticket enters its current paid tier. Upgrading FREE → PRIORITY or PRIORITY → PREMIUM joins the tail of that tier.
- If FREE waits and two paid readings have been selected consecutively, FREE is selected next.
- If one lane is empty, continue the other.
- No per-user quota; every valid request is a separate ticket.
- Gift applies to the oldest waiting ticket. If none waits, hold credit for next request unless explicit topic/question create a ticket.
- Gift never mutates active ticket.

## Tier policy

| Tier | Gift coins | Cards | Interpretation |
|---|---:|---:|---|
| FREE | 0 | 3 | STANDARD |
| PRIORITY | 1–9 | 3 | STANDARD |
| PREMIUM | 10+ | 5 | DETAILED |

Defaults: priority threshold 1, premium threshold 10, max paid streak 2. Constructor options can override them.

## Runtime status

Queue domain and tests are implemented. TarotDeck, ReadingEngine, server wiring, Socket.IO, admin UI, live overlay and 3D host remain unimplemented.
