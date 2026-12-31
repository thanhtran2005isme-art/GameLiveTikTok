# TikTok LIVE Integration — P4.1 implemented

**Current scope:** P4.1 connects to a TikTok LIVE room and displays user, avatar, chat, gift, member-join and viewer-count telemetry in the Tarot Dashboard. P4.1 does not parse comments into Tarot tickets and does not apply gifts to QueueManager yet.

## Provider and license

- Package: `tiktok-live-connector@2.4.0`.
- Upstream: https://github.com/zerodytrash/TikTok-Live-Connector/tree/v2.4.0
- License: MIT (see the upstream tag's LICENSE).
- Node engine in upstream package: >=20.0.0; compatible with the project's Node 22 runtime.
- Pin exactly to `2.4.0`. Do not use a caret range or automatically upgrade. Later package versions changed licensing to AGPL-3.0-only.
- This is an unofficial client for TikTok's reverse-engineered Webcast protocol, not a TikTok official API. Events and connection behavior can change.
- The connector uses a signing route/provider to obtain a signed WebSocket URL. Provider availability, limits and terms are separate from TikTok; verify them before public/commercial deployment.

## Connect

1. Start the backend and Vite app with `npm run dev`.
2. Open the Dashboard at `http://127.0.0.1:5173/`.
3. In **Kết nối TikTok LIVE**, enter `@username` or a public LIVE URL.
4. Click **KẾT NỐI**. The account must be LIVE and publicly readable by the connector.
5. The Dashboard shows connection state, room ID, viewer count, comment count, gift count, member joins and a recent activity feed with avatars when TikTok supplies them.
6. Click **NGẮT KẾT NỐI** to stop. The server also stops the connection on shutdown.

No TikTok password, browser cookie, session ID or OAuth credential is requested or stored. The username is entered in the Dashboard and held in server memory for the active connection.

## Event mapping

| Connector event | P4.1 data | Current behavior |
|---|---|---|
| `chat` | user ID, uniqueId, nickname, avatar, comment, msgId | Add to live activity feed only |
| `gift` | user, gift ID/name, diamondCount, repeatCount, repeatEnd, groupId | Add completed gift to feed; no queue upgrade |
| `member` | joining user, nickname/avatar, memberCount | Add join activity |
| `roomUser` | viewerCount | Update viewer-count metric |
| `like` | user and like count | Update telemetry |
| `follow` | user | Add follow activity |
| `share` | user | Add share activity |

User IDs remain strings to avoid precision loss. Avatar extraction supports `profilePictureUrl`, `profilePicture` URL lists and avatar size variants. TikTok may omit avatars on some event types; the Dashboard then displays an initial.

The connector's `roomUser` event supplies a viewer-count statistic. `member` is a join notification, not a complete roster of everyone watching. The app does not claim to enumerate every viewer.

## Replay and gift-streak handling

- Provider option `processInitialData: false` prevents the initial connection batch from replaying old comments and gifts into the P4.1 feed.
- For streakable gifts (`giftType === 1`), intermediate packets are ignored. Only the final `repeatEnd` packet is recorded.
- Gift value is calculated only when `diamondCount` exists: `diamondCount * repeatCount`. Missing values remain unknown; the adapter never invents a coin value.
- Event IDs use room + message ID or gift group ID. A bounded in-memory dedupe window handles repeated deliveries.
- Reconnect uses bounded exponential backoff. A stream-end event stops retrying; the operator can connect again when a new LIVE starts.

## Runtime architecture

```
TikTok LIVE Webcast
  -> TikTokLiveConnectorProvider (pinned 2.4.0)
  -> TarotTikTokAdapter
  -> tarot:tiktok:snapshot (Socket.IO)
  -> Tarot Dashboard event feed
```

The existing `TarotSession`, `QueueManager` and `ReadingEngine` are unchanged. Simulation Mode remains available as a separate input path.

## Important P4.2/P4.3 boundary

P4.1 does **not** automatically create tickets from comments. It only displays the event stream. P4.2 will parse explicit commands such as `bói tình yêu: câu hỏi` and use the real TikTok user ID with `TarotSession.addComment()`.

P4.1 does **not** upgrade a queue ticket from a real gift. P4.3 will map the final gift payload to PRIORITY/PREMIUM after the actual payload has been verified on a controlled LIVE.

## Install and verify on Zorin OS

After pulling the P4.1 commit, run `npm install` once to resolve the exact dependency and refresh the local package lock. The repository's lockfile must be committed after this refresh; until then, do not use `npm ci`.

```bash
cd ~/GameLiveTikTok
npm install
npm test
npm run typecheck
npm run build
npm run dev
```

Fake-connection tests validate payload normalization, deduplication, gift streak handling, reconnect guards and Socket.IO broadcasting. They do not prove that TikTok will accept a real connection. Perform a controlled test only while the owner is actively LIVE.

## Security and operations

- Keep the backend bound to `127.0.0.1`; do not expose unauthenticated connect/disconnect controls to the public internet.
- Do not add cookies, session IDs or passwords to `.env`, source code, logs or Git.
- Event feeds and recent viewers are in memory and bounded; no TikTok profile data is persisted.
- The connector is unofficial and can break when TikTok changes Webcast or signing behavior.
- Do not treat viewer count as a unique-user roster or as a guaranteed exact real-time count.

## P4.1 CI evidence

[Run 52944405545](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/52944405545) passed 126/126 tests, typecheck, production build, startup smoke and Windows launcher smoke. The connection tests use fake event payloads; a controlled real LIVE room test is still required.
