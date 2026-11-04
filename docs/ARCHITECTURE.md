# Architecture

## Current implementation

~~~text
Browser
├── / Dashboard (React)
│   ├── demo game state
│   ├── timer and demo action buttons
│   └── BroadcastChannel publisher
└── /game Game Display (React)
    ├── BroadcastChannel subscriber
    ├── HUD overlay
    └── Phaser Game
        └── BossArenaScene
~~~

### Current data flow
1. Dashboard keeps GameSnapshot in React state.
2. Each snapshot update is broadcast on channel boss-battle-live:v1.
3. /game receives the snapshot and updates its overlay and Phaser scene.
4. Both windows must use the same browser and origin.

This is a local prototype mechanism, not a multi-device backend.

## Current module responsibilities

| File | Responsibility |
|---|---|
| src/App.tsx | Dashboard, Game Display and React orchestration |
| src/types.ts | GameSnapshot, ArenaPlayer, FeedItem and shared types |
| src/game/demoEngine.ts | Demo JOIN/ATTACK/HEAL/DEFEND/GIFT rules |
| src/game/GameCanvas.tsx | Phaser lifecycle inside React |
| src/game/BossArenaScene.ts | Draw arena, Boss, avatars and action effects |
| src/index.css | Dashboard and Game Display styles |
| docs/ | Product, architecture and handoff documentation |

## Target architecture

~~~mermaid
flowchart TD
  T["TikTok LIVE"] --> A["TikTok Adapter"]
  S["Simulation Adapter"] --> N["Internal Event Normalizer"]
  A --> N
  N --> Q["Queue / Dedupe / Rate Limit"]
  Q --> R["Game Rules Engine"]
  R --> M["Authoritative Match State"]
  M --> W["Socket.IO"]
  W --> UI["React Dashboard + Game Display"]
  UI --> P["Phaser Renderer"]
  OP["Streamer Controls"] --> W
  P --> LIVE["TikTok LIVE Studio"]
  LIVE --> VIEW["Audience"]
~~~

## Target module boundaries
- **Adapters:** parse outside events and normalize them. No damage calculation here.
- **Event pipeline:** validation, deduplication, rate limit, queue and logs.
- **Game rules:** JOIN, ATTACK, HEAL, DEFEND, gift effects, cooldown and match transitions. Keep this module unit-testable.
- **Match state:** roster, Boss, HP, timer and leaderboard.
- **Realtime transport:** Socket.IO publishes state/events to Dashboard and Game Display.
- **Renderer:** Phaser draws sprites, scene and effects from state/events.
- **Dashboard:** streamer configuration and controls; never included in capture.

## Internal event contract (target)

~~~ts
type InternalEventType =
  | 'CHAT_COMMAND'
  | 'LIKE_PROGRESS'
  | 'GIFT_RECEIVED'
  | 'FOLLOW_RECEIVED'
  | 'VIEWER_COUNT'
  | 'MEMBER_JOINED';

interface InternalEvent<TPayload = unknown> {
  eventId: string;
  source: 'simulation' | 'tiktok';
  type: InternalEventType;
  roomId?: string;
  userId?: string;
  displayName?: string;
  receivedAt: string;
  payload: TPayload;
}
~~~

This contract is a design target, not implemented backend code.

## State rules
- Backend authoritative when MVP 2 is implemented.
- Commands request an action; snapshots describe current state.
- Dedupe with event IDs where available.
- Cooldowns and action validation must run server-side.
- Client renders results; it must not decide real match outcomes.
- Reloading a client must not reset a server-owned match.
- Keep Simulation Adapter independent from TikTok connector.
