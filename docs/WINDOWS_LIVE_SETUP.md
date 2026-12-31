# Tarot LIVE — Windows setup

Primary operator platform: Windows + TikTok LIVE Studio. Linux remains supported for development.

## 1. Install prerequisites

- Git for Windows: https://git-scm.com/download/win
- Node.js 24 LTS (recommended) or Node 22.13+ (22.x): https://nodejs.org/
- Chrome or Edge, with hardware acceleration available.
- TikTok LIVE Studio from TikTok: https://www.tiktok.com/studio/download
- Git for Windows supplies GNU tar and bzip2. The voice installer prefers these tools automatically and passes relative paths; no manual TAR_OPTIONS is required.

Use a native Windows terminal, not WSL. Do not copy Linux node_modules.

## 2. Start the app

```powershell
git clone -b tiktok-live-game-2 --single-branch https://github.com/thanhtran2005isme-art/GameLiveTikTok.git
cd GameLiveTikTok
node -v
npm.cmd -v
npm.cmd install
npm.cmd run setup:luna-voice
.\run.bat
```

Voice setup is a one-time download; it is not automatically run by the launcher. If it fails, inspect the terminal output and verify Git for Windows tar/bzip2, network access and the native Sherpa-ONNX dependency. Subsequent launches can double-click run.bat. After pulling updates, run npm.cmd install to refresh dependencies. The existing dependency lock still needs full synchronization, so use npm install, not npm ci.

- Dashboard: http://127.0.0.1:5173/
- Portrait overlay: http://127.0.0.1:5173/tarot-live
- 3D preview: http://127.0.0.1:5173/tarot-host-test
- Health: http://127.0.0.1:3001/api/health
- SQLite history: http://127.0.0.1:3001/api/tarot/history

Keep the terminal running. Ctrl+C stops services. Check logs/dev-session.log for errors.

## 3. Retain data from Zorin OS if desired

Git does not contain data/tarot.sqlite, local voice models or .env. Stop the old backend, make a private backup of the entire data directory (including remaining WAL and SHM files), and copy that directory to the Windows repository before starting it. If Windows already has a database, back it up separately; do not merge or overwrite without reviewing. If no old data is needed, the backend creates a clean SQLite database on first start. Reinstall dependencies and voice model on Windows; do not transfer node_modules.

Keep HOST=127.0.0.1 and PORT=3001. Do not expose the unauthenticated dashboard publicly.

## 4. P4.6 manual verification

- Open Dashboard and a separate Chrome/Edge window for the overlay. Click Bật giọng Lu Na in the overlay.
- Run automated tests for FREE, PRIORITY and PREMIUM. For manual testing use a controlled LIVE with a separate test SQLite database; enable AUTO and verify greeting, three/five cards, speech and next customer.
- In TikTok LIVE Studio, create a portrait 9:16 scene, e.g. 720x1280 if the machine supports it. Add a window capture source for the overlay only; crop browser chrome if needed. Keep the Dashboard and personal information off stream.
- Add/verify audio capture for the browser or system output; avoid capturing the same audio twice. Disable microphone if not required. Verify preview, audio meters and performance before broadcasting. Source names and availability depend on the installed Studio version and account.
- When authorized and ready, start a controlled LIVE and manually connect its username in the Dashboard. Verify real comments, gift payloads, viewer count, queue upgrade and AUTO. Stop the connection after testing.
- Check reconnect and restart recovery without losing accepted tickets or gift credit.

Do not mark P4.6 complete until actual Windows WebGL/voice, LIVE Studio capture and real TikTok room tests have passed. CI does not test the LIVE Studio desktop app or a real account.

## P4.6 — LIVE-only operator dashboard (2026-12-31)

P4.6 operator change: Tarot Dashboard now accepts live TikTok input only. Removed the simulated comment form and gift buttons; kept manual reading controls, AUTO, real event feed, queue fairness and SQLite. Runtime rejects old simulated Tarot socket requests with SIMULATION_DISABLED (even while disconnected). Internal integration tests can explicitly opt in via createGameServer({ enableTarotSimulationForTests: true }); that test-only option is not exposed through the runtime, UI or environment and is blocked while the TikTok connection is not DISCONNECTED. Existing database entries are deliberately preserved; use a separate test database if needed. Boss Battle simulation and branch main remain unchanged.
