# TikTok LIVE Integration

## Current status
**Not implemented.** The repository does not yet connect to TikTok LIVE or receive real chat, like, gift or viewer events.

JOIN / ATTACK / HEAL / DEFEND / GIFT buttons currently create local simulation events only.

## Target integration flow

~~~text
TikTok LIVE connector
        ↓
TikTok Adapter
        ↓
Internal Event Normalizer
        ↓
Validation / Dedupe / Rate Limit / Queue
        ↓
Game Rules Engine
        ↓
Authoritative Match State
        ↓
Socket.IO
        ↓
Dashboard + Game Display
~~~

Do not connect the browser frontend directly to a TikTok connector. Credentials and connector state belong server-side.

## Candidate library
[TikTok-Live-Connector](https://github.com/zerodytrash/TikTok-Live-Connector) is a community Node.js library to evaluate.

Before adoption:
- Check the current release and repository warnings.
- Read the exact LICENSE file and verify current terms.
- Validate event payloads for the version used.
- Treat it as unofficial and potentially changeable, not an official TikTok API or guaranteed SLA.
- Review TikTok terms and commercial-use implications before distribution.
- Never ask users to paste cookies/session credentials into chat.

## Event mapping target

| Source event | Internal event | Game behavior |
|---|---|---|
| Chat | CHAT_COMMAND | Parse JOIN/A/H/D |
| Like | LIKE_PROGRESS | Batch progress and milestones |
| Gift | GIFT_RECEIVED | Lookup mapping and process streak |
| Follow | FOLLOW_RECEIVED | Optional welcome effect |
| Member | MEMBER_JOINED | Optional welcome feed |
| Room user count | VIEWER_COUNT | Update room metric only |

Fields vary across connector versions. Validate optional fields and normalize before game rules.

## Event safety
- Deduplicate with stable event IDs when available.
- If no stable ID exists, use a conservative fingerprint/time window and document limitations.
- Rate-limit per user and globally.
- Bound queue length and define overflow policy.
- Batch likes; do not perform expensive actions for every like.
- Handle gift streak completion/count correctly to avoid double activation.
- Viewer count is not a list of player identities.
- JOIN, not viewer count, creates a combat profile.
- Sanitize comment text before rendering.

## Connection lifecycle
Target states: DISCONNECTED, CONNECTING, CONNECTED, RECONNECTING, ERROR.

Dashboard should show state, last event time and a safe error summary. Connector errors must not crash the game or disable Simulation Mode.

## Test plan
1. Unit-test normalizer with sanitized event fixtures.
2. Test command parser offline.
3. Test event bursts and cooldowns.
4. Test duplicate chat/gift events.
5. Test gift streak behavior.
6. Test against a LIVE session controlled by the developer.
7. Test disconnect/reconnect.
8. Verify no secrets appear in frontend bundles or logs.

Keep Simulation Mode usable even if the connector becomes unavailable.
