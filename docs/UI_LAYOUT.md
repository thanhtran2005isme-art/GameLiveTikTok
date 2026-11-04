# UI Layout — Game Display and Dashboard

## Display contract
- Dashboard route: /.
- Capture-only route: /game.
- Orientation: landscape.
- Aspect ratio: 16:9.
- Current Phaser world: 1600 × 900.
- 1920 × 1080 is a possible capture target, not the current Phaser world size.
- Capture /game with Window Capture in TikTok LIVE Studio; do not capture Dashboard.

## Game Display regions
1. Top-left: game brand and round.
2. Top-center: Boss name, level and HP bar.
3. Top-right: match status and timer.
4. Center: Boss, arena and avatars.
5. Lower-middle: Lobby/Battle/Victory/Defeat prompt.
6. Bottom: team HP, energy and command hints.

## UI rules
- Boss is the visual focus.
- HP and timer must remain readable when video is scaled down on a phone.
- Keep labels short; prefer JOIN/A/H/D.
- Do not cover the Boss with long chat lists.
- Gift effects should be brief and must not obscure the arena.
- Keep safe margins from video edges and TikTok controls.
- Keep Dashboard controls out of capture.

## Dashboard regions
- Current match status and metrics.
- Start/reset controls.
- Demo event simulator.
- Command reference.
- Recent event feed.
- Party leaderboard.
- Stream setup instructions.

Future connector status should include connection state, last event time, queue length and safe error messages. Never show cookies or tokens.

## Mobile audience validation
Although the stream is landscape, many viewers hold phones vertically. Test:
- Boss remains recognisable.
- HP and timer remain readable.
- Nicknames are not too small.
- Avatar count does not make the arena noisy.
- JOIN and action prompts are easy to notice.
- Consider LIVE Studio dual layout later, but it is not required for MVP 1.

## Capture checklist
- [ ] Open /game in its own browser window.
- [ ] Add the correct window as Window Capture.
- [ ] Keep 16:9; do not stretch the image.
- [ ] Check crop/fit.
- [ ] Ensure Dashboard is not visible.
- [ ] Preview text at phone-sized scale.
- [ ] Prevent desktop notifications/browser chrome from appearing in LIVE.
