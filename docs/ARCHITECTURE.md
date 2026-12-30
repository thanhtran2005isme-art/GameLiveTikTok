# Architecture — Tarot LIVE

## Target architecture

```text
TikTok LIVE (future event source)       Simulation Mode (current event source)
                \                         /
                 \                       /
                  -> Normalized Live Event Adapter
                              |
                       Queue Manager
                              |
                    Tarot Reading Engine
                              |
                    Authoritative Session State
                              |
                         Socket.IO
                       /           \
              Admin Dashboard    9:16 Live Overlay
                                     |
                             3D host + deck + cards
                                     |
                               TikTok LIVE Studio
                               (capture only)
```

## Modules

- `shared/tarot-types.ts`: topic, tier, queue ticket, gift, reading and socket contracts.
- `server/src/tarot/QueueManager.ts`: FIFO lanes, paid tier ordering and 2-paid-to-1-free fairness.
- `server/src/tarot/TarotDeck.ts`: unbiased card selection, upright/reversed orientation.
- `server/src/tarot/ReadingEngine.ts`: 3-card and 5-card spreads plus structured interpretations.
- `server/src/adapters/SimulationAdapter.ts`: local comments and simulated gifts.
- Future `server/src/adapters/TikTokAdapter.ts`: normalize real platform comments/gifts to the same contracts; not implemented or active.
- `src/tarot-admin/`: queue and session control dashboard.
- `src/tarot-live/`: portrait live overlay and 3D host scene.

## Queue contract

See [TAROT_LIVE_SPEC.md](TAROT_LIVE_SPEC.md). Queue selection is deterministic:
- paid order: PREMIUM, then PRIORITY, FIFO within tier;
- at most two consecutive paid tickets while a FREE ticket is waiting;
- choose FREE after two paid tickets;
- fallback to whichever lane is non-empty;
- no user reading quota.

A queue ticket is immutable in identity and question. Gift upgrades can change tier while the ticket is waiting, but never after its reading has started. A gift received during an active reading applies to the viewer's oldest waiting ticket, or creates a separate request if there is no waiting ticket and enough topic/question context is available.

## Reading contract

- FREE / PRIORITY: 3 unique cards.
- PREMIUM: 5 unique cards.
- Cards and orientation are selected independently of gift value.
- The server owns the selected spread and publishes the reveal sequence; clients only animate the authoritative sequence.
- Interpretations are structured data, not arbitrary UI strings.

## Runtime status

This branch is currently at specification stage. The inherited Boss Battle runtime must be replaced or isolated as the Tarot application is implemented. Do not present this architecture as already running.
