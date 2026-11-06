# TikTok LIVE Integration

## Current status

**Not implemented.** The repository does not yet connect to TikTok LIVE or receive real chat, like, gift or viewer events.

MVP 2 provides a SimulationAdapter that sends demo commands through the exact same GameEngine and Socket.IO snapshot pipeline. This is not a TikTok connection. GIFT is a simulated energy event only.

## Target integration flow

~~~text
TikTok LIVE connector
        ↓
TikTok Adapter (not implemented)
        ↓
Normalize platform payload
        ↓
GameCommandRequest / internal event
        ↓
Validation / dedupe / rate limit / queue
        ↓
GameEngine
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

Fields vary by connector version. Validate optional fields and normalize before game rules. Do not use viewer count to create player identities; JOIN creates a combat profile.

## Existing server-side safeguards to reuse

- Stable event IDs should be deduplicated.
- Rate-limit per user and globally.
- Use the bounded serial queue.
- Batch likes rather than processing expensive actions for every like.
- Handle gift streak completion/count correctly to avoid double activation.
- Sanitize comment text before rendering.
- Connector failure must not crash the game or disable Simulation Mode.

## Connection lifecycle target

DISCONNECTED, CONNECTING, CONNECTED, RECONNECTING, ERROR.

Dashboard should show state, last event time and a safe error summary. Do not log secrets.

## Test plan

1. Unit-test normalizer with sanitized event fixtures.
2. Test command parser offline.
3. Test event bursts and cooldowns.
4. Test duplicate chat/gift events.
5. Test gift streak behavior.
6. Test against a LIVE session controlled by the developer.
7. Test disconnect and reconnect.
8. Verify no secrets appear in frontend bundles or logs.

Keep SimulationAdapter usable even if the TikTok connector becomes unavailable.


## Two-faction event normalization

- Normalize a chat command `PLAYER` / `P` / `JOIN` to Player-faction join, and `BOSS` / `B` to Boss-supporter join.
- The user identity must be stable across events so GameEngine can enforce one faction per round. Nickname-derived IDs are only for Simulation Mode; use the connector's stable user ID in production.
- A real GIFT event must resolve the viewer's already selected faction before changing Energy. Map gift ID/value and completed streak count to a validated Energy contribution; do not treat every packet in a gift streak as a separate gift unless the connector confirms that behavior.
- A user who has not selected a faction cannot add Energy. A user cannot switch factions during the round.
- Boss supporters are not combat fighters and must never be added to the Player roster. Only the Player faction receives fighter auto-combat and player HP/shield state.
- Current `+20 Energy` is a simulation placeholder only. Real gift-value mapping and balance must be configured after connector payloads and actual gift values are verified.
