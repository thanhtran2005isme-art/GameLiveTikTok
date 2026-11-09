# TikTok LIVE Integration — MVP 3

## Current implementation status

The server-side TikTokAdapter foundation was merged into main via PR #2 (merge commit \`7f64399ff3631819434454e5969f0b8e2f52f152\`). Main CI run [42575258328](https://github.com/thanhtran2005isme-art/GameLiveTikTok/actions/runs/42575258328) passed 39/39 tests, TypeScript and production build. A controlled real LIVE session is still unverified.

- TikTok is an input adapter only. It does not own game rules or mutate match state directly.
- Recognized chat commands are normalized to GameCommandRequest and submitted to the existing GameEngine.
- SimulationAdapter remains independent and can continue while TikTok is disconnected.
- CHAT, LIKE and GIFT telemetry is deduplicated and exposed through Socket.IO + /api/health.
- LIKE count is aggregated into configurable milestones (TIKTOK_LIKE_MILESTONE, default 100); milestones currently have no gameplay effect.
- Streakable GIFT packets are counted only when repeatEnd === 1. Gift telemetry currently has no Energy mapping.
- Reconnect uses a single connection loop with bounded exponential backoff.
- No TikTok cookie/session token is required or accepted by this adapter.

**Not yet live-verified:** the optional connector package is not installed in this repository, and no controlled TikTok LIVE session has been tested.

## Connector review and licensing gate

Candidate: https://github.com/zerodytrash/TikTok-Live-Connector

- Reviewed package version: 2.5.0.
- Package engine requirement: Node.js >=20.0.0; this project already requires Node ^20.19.0 or >=22.12.0.
- Package license in package.json: AGPL-3.0-only.
- The project has no root LICENSE file declaring an AGPL-compatible project license. Do not add this package to dependencies or package-lock.json until the owner has reviewed and accepted the license obligations.
- The library is an unofficial reverse-engineering client, not an official TikTok API and not an uptime-guaranteed production API.
- Public-room reading normally requires no TikTok login. Signing is provided by Euler Stream by default; provider limits and service terms still apply.
- Do not enable authenticated WebSocket mode, pass TikTok session cookies, or put credentials in the browser.

If the owner approves the license, install the optional runtime package after the normal project install:

~~~bash
npm install
npm install --no-save --package-lock=false tiktok-live-connector@2.5.0
~~~

This intentionally does not change the project's manifest or lockfile. The package must be reinstalled after a clean dependency install. For a proprietary/commercial distribution, obtain legal review or choose a provider with terms compatible with the product.

## Configuration

Copy .env.example to .env and set:

~~~env
TIKTOK_LIVE_USERNAME=@your_channel
TIKTOK_LIVE_AUTO_CONNECT=false
SIGN_API_KEY=
TIKTOK_LIKE_MILESTONE=100
HOST=127.0.0.1
PORT=3001
~~~

- TIKTOK_LIVE_USERNAME: public creator handle; a @handle or TikTok LIVE URL is accepted.
- TIKTOK_LIVE_AUTO_CONNECT: optional startup connection. Default false; connect manually from Dashboard.
- SIGN_API_KEY: optional Euler Stream signing key, server-side only. Public rooms may connect without one subject to provider limits.
- TIKTOK_LIKE_MILESTONE: likes per displayed milestone. It does not grant Energy.
- Never commit .env, signing keys, TikTok cookies or session IDs.
- Keep the backend bound to 127.0.0.1. It has no admin authentication and must not be exposed to LAN/Internet.

## Event contract and normalization

Modern connector payloads are nested protobuf objects. Do not use old flattened fields such as data.comment, data.uniqueId or top-level userId.

| TikTok event | Modern payload fields | Current handling |
|---|---|---|
| CHAT | content, user.id, user.displayId, common.msgId | Parse PLAYER/P/JOIN, BOSS/B, A, S, H, D, GIFT; submit through GameEngine |
| LIKE | count, total, common.msgId | Deduplicate, maintain room like total and milestone counter |
| GIFT | giftId, gift.type, repeatCount, repeatEnd, groupId, user.id | Count only completed streaks once; telemetry only |
| MEMBER / FOLLOW / SHARE / ROOM_USER | Version-specific nested payloads | Not yet mapped to game actions |

Platform IDs remain strings to preserve 64-bit precision. Chat without a stable platform user ID or common.msgId is ignored rather than creating a nickname-based production identity.

### Faction and command behavior

- PLAYER, P, JOIN → Player faction fighter.
- BOSS, B → Boss faction fighter under the current symmetric PvP rules.
- A → ATTACK.
- S → SKILL.
- H → HEAL.
- D → DEFEND.
- GIFT in chat → the existing GameEngine GIFT action, subject to faction membership and game rules.

The GameEngine remains responsible for faction locks, role assignment, cooldowns, HP, shields, Energy and match outcome.

### LIKE policy

TikTok's count is a per-update delta and total is a cumulative value. The adapter uses total when present and falls back to the deduplicated delta. Likes are not unique viewers. Milestones are currently displayed telemetry only; no team-energy reward is assumed.

### GIFT policy

For streakable gifts (gift.type === 1), intermediate cumulative updates are ignored for accounting. Only repeatEnd === 1 is accepted, and repeatCount is counted once per groupId. Non-streak gifts use a stable message/group ID.

Do not treat diamond metadata as creator cash payout. Do not convert real gifts to the Simulation Mode's fixed +20 Energy rule. A separate per-gift ID/value/streak mapping and balance review is required before gameplay activation.

## Connection lifecycle

States: DISCONNECTED, CONNECTING, CONNECTED, RECONNECTING, ERROR.

- One connection instance and one reconnect timer are active at a time.
- Unexpected WebSocket close uses bounded exponential retry.
- Creator offline / stream end stops automatic retries; reconnect manually when LIVE starts.
- Signing rate limits respect provider retry hints where available.
- Connector errors are reduced to safe summaries. Signed URLs, raw payloads, cookies and keys are never sent to the browser or structured logs.
- Status broadcasts are throttled so busy chat/like streams do not flood the Dashboard.

## Validation plan

Automated adapter tests cover:
1. Username validation.
2. Stable TikTok user IDs and CHAT command normalization.
3. Faction joins and ATTACK through the authoritative GameEngine.
4. Duplicate chat rejection.
5. Ordinary chat ignored.
6. LIKE totals and configurable milestones.
7. Intermediate gift streak ignored; completed streak counted once.
8. Reconnect after unexpected WebSocket close.
9. Missing platform IDs / stable message IDs do not create game identities.
10. Gift telemetry does not grant Energy before an approved mapping exists.

Manual LIVE acceptance still required:
1. Review/accept connector license and install the optional package.
2. Start a LIVE controlled by the developer and connect from Dashboard using its public @username.
3. Confirm CHAT, LIKE and GIFT payloads with actual event data; verify no cookies or credentials are needed for public read-only access.
4. Test duplicate/reordered chat and gift streak packets; verify one accepted game command / one completed gift record.
5. Disconnect network, confirm bounded reconnect and visible status, then restore network.
6. Stop LIVE and confirm the adapter reports ended/offline without a retry storm.
7. Keep Simulation Mode running while TikTok disconnects and verify the game continues normally.
8. Only after a gift-value policy is approved, implement per-gift Energy mapping and test it separately.

## References

- Connector repository and README: https://github.com/zerodytrash/TikTok-Live-Connector
- Connector releases: https://github.com/zerodytrash/TikTok-Live-Connector/releases
- Modern chat and audience payloads: https://ttlc.docs.isaackogan.com/events/chat-and-audience/
- Gift and streak handling: https://ttlc.docs.isaackogan.com/guides/gifts/
- Connection lifecycle: https://ttlc.docs.isaackogan.com/getting-started/connection/
- Control events: https://ttlc.docs.isaackogan.com/events/control/
- Troubleshooting and signing rate limits: https://ttlc.docs.isaackogan.com/troubleshooting/