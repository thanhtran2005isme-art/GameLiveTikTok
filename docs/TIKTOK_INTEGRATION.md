# TikTok LIVE Integration — DEFERRED / NOT ACTIVE

> **Current owner decision (2026-11-09): do not connect TikTok LIVE yet.** The running application must use Simulation Mode only. This document is retained as technical research for a future phase; its connection/setup steps are not active instructions.

## Current runtime boundary

- The TikTokAdapter source and isolated unit tests remain in the repository for possible future use.
- The active server does **not** instantiate TikTokAdapter or import TikTokLiveConnectorProvider.
- There is no TikTok connect/disconnect UI, Socket.IO event, runtime status, auto-connect path or TikTok credential configuration.
- .env.example contains only local server HOST/PORT configuration.
- No TikTok connector package is installed.
- No real LIVE session is to be attempted in the current phase.
- SimulationAdapter is the only active input adapter and continues to route local comments and virtual viewers through the authoritative GameEngine.
- TikTok LIVE Studio may still capture the local /game window. Video capture is not a TikTok API connection.

## Existing implementation retained for future reference

The previously merged TikTokAdapter foundation contains code for:
- normalizing CHAT events into GameCommandRequest;
- LIKE total/milestone telemetry;
- completed GIFT streak telemetry;
- event deduplication and bounded reconnect behavior;
- safe connection status summaries.

These capabilities are not active in the runtime. Their unit tests exercise the adapter with fake connections only; they do not connect to TikTok.

## Licensing and provider research — future decision only

Candidate previously reviewed: https://github.com/zerodytrash/TikTok-Live-Connector

- Reviewed package version: 2.5.0.
- Package metadata declares AGPL-3.0-only.
- The package is not in package.json or package-lock.json.
- Do not install, vendor, dynamically load or distribute this connector unless the owner explicitly asks to resume TikTok integration and has reviewed the license obligations.
- This is an unofficial reverse-engineering client, not an official TikTok API or uptime-guaranteed production service.
- If integration is resumed, compare alternative providers and license/service terms before choosing an implementation.

## Security requirements if integration is resumed later

- Do not request or store TikTok cookies, session IDs or browser credentials.
- Keep signing keys server-side only; never expose them to Vite/client bundles.
- Do not commit .env or credentials.
- Do not log signed URLs, raw secrets or sensitive platform payloads.
- Keep backend loopback-only until admin authentication and deployment hardening exist.
- Normalize platform events at the adapter boundary; keep TikTok payload types out of GameEngine/domain rules.
- Preserve stable platform IDs as strings to avoid JavaScript precision loss.
- Preserve deduplication, bounded queues, rate limits and bounded reconnect.
- Do not map real likes or gifts to gameplay/Energy without an explicitly approved product rule and balance table.

## Resume checklist — only after a new explicit owner request

1. Confirm the owner wants TikTok integration resumed; do not infer approval from this document.
2. Review current TikTok platform constraints, connector/provider status, license and terms.
3. Present the proposed architecture and trade-offs before enabling runtime code.
4. Obtain explicit approval for any third-party license and dependency.
5. Add server-side wiring behind an explicit configuration gate; keep Simulation Mode as a fully working fallback.
6. Add tests for missing/invalid IDs, duplicate/reordered events, reconnect, offline/stream-end and simulation fallback.
7. Only test a controlled LIVE after approval; sanitize any fixtures and never commit secrets.
8. Keep real GIFT telemetry-only until an approved per-gift ID/value/streak/faction mapping exists.

## Historical references

- Connector repository: https://github.com/zerodytrash/TikTok-Live-Connector
- Connector releases: https://github.com/zerodytrash/TikTok-Live-Connector/releases
- Modern chat and audience payloads: https://ttlc.docs.isaackogan.com/events/chat-and-audience/
- Gift and streak handling: https://ttlc.docs.isaackogan.com/guides/gifts/
- Connection lifecycle: https://ttlc.docs.isaackogan.com/getting-started/connection/
- Control events: https://ttlc.docs.isaackogan.com/events/control/
- Troubleshooting: https://ttlc.docs.isaackogan.com/troubleshooting/