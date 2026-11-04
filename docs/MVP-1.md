# MVP 1 — Local browser prototype

## Goal

Create the first playable browser scene and a separate 16:9 capture surface before adding a backend.

## Delivered in MVP 1

- React + Vite + TypeScript frontend.
- Phaser 3 embedded in React.
- Dashboard route /.
- Game Display route /game.
- Boss arena, Boss Azrael and placeholder avatars.
- Initial client-side simulation buttons for JOIN / ATTACK / HEAL / DEFEND / GIFT.
- Initial timer, Boss HP, activity feed and leaderboard.

## Superseded by MVP 2

The original MVP 1 used React state and BroadcastChannel to synchronize Dashboard and Game Display. MVP 2 replaces that transport with a Node.js authoritative backend and Socket.IO. Do not reintroduce BroadcastChannel for the active game-state flow.

The original client-side demo rules were moved into server-side rules and are no longer the source of truth.

## Current run path

Use the root README or [MVP-2.md](MVP-2.md). The current npm run dev command starts both Vite and the Node backend.

## Historical scope

MVP 1 verified the game display and interaction concept. Backend rules, multi-client synchronization and Boss attacks belong to MVP 2.
