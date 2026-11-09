# Instructions for contributors and AI agents

## Mandatory Git workflow — direct main only

The repository owner explicitly requires all future work to be done directly on `main`.

- Work on `main` only. Never create a feature, fix, hotfix, release, or temporary branch.
- Do not run `git checkout -b`, `git switch -c`, create a worktree branch, or create a pull request for routine project work.
- Commit scoped, validated changes directly to `main`. Do not use a PR as an intermediate workflow.
- When using GitHub file/tree APIs, target the existing `main` ref. Never create a branch.
- Never force-push, rewrite published history, run `git reset --hard`, or run destructive cleanup such as `git clean -fd`.
- Do not discard, overwrite, or auto-stash a dirty working tree. Inspect existing changes and preserve them; if their ownership or safety is unclear, stop and ask.
- Keep commits small and focused. Direct-to-main is the owner's workflow preference; it does not waive review, tests, or release discipline.

### Start every session

1. Read `git status --short`, `git branch --show-current`, and the latest commit.
2. Fetch `origin` and inspect the latest remote `main`.
3. If the working tree is clean and the current branch is not `main`, switch to the existing `main`; do not create a branch.
4. On `main`, fast-forward only with `git pull --ff-only origin main`.
5. If the working tree is dirty, inspect and preserve those changes before switching or pulling. Never resolve uncertainty by deleting work.
6. Re-read the current handoff and verify the repository state; this document's commit SHA is a snapshot, not a substitute for checking the live repository.

## Required reading before code changes

Read these in order:

1. `docs/NEXT_STEPS.md` — authoritative next task and acceptance checklist.
2. `docs/PROJECT_STATUS.md` — authoritative current implementation and verification status.
3. `docs/AI_HANDOFF_PROMPT.md` — reusable continuation prompt and engineering rules.
4. `docs/ARCHITECTURE.md` — module boundaries and data flow.
5. `docs/DECISIONS.md` — accepted product and technical decisions.
6. `docs/DEVELOPMENT_LOG.md` — historical work sessions; do not treat old entries as current state.
7. The relevant specialist document, especially `docs/MVP-2.6.md` or `docs/TIKTOK_INTEGRATION.md`.

## Project invariants and business rules

- Browser game runs on the streamer's PC. Dashboard is `/`; capture-only Game Display is `/game`.
- Game output is landscape 16:9 and is captured using TikTok LIVE Studio.
- MVP 2.6 is symmetric Player-vs-Boss PvP: both PLAYER and BOSS join as real Zoro fighters with equal HP and equivalent role/combat rules. Do not reintroduce the old 25k-HP attacking NPC or Boss-only spectator faction.
- Backend `GameEngine` is authoritative. Do not move HP, damage, cooldown, faction, Energy, or match-result decisions into React or Phaser.
- **Current runtime input:** `SimulationAdapter` is the only active input adapter and routes all simulated commands through `GameEngine`.
- If TikTok integration is explicitly resumed later, normalize platform events in a server-side adapter before they reach `GameEngine`; do not let platform payloads enter game rules directly.
- **Current runtime is Simulation Mode only.** Do not instantiate `TikTokAdapter`/`TikTokLiveConnectorProvider`, expose TikTok connect/disconnect UI or Socket.IO events, add TikTok credentials to `.env.example`, or auto-connect. TikTok adapter source and isolated tests may remain for future work, but activation requires an explicit new owner request.
- Do not treat TikTok LIVE Studio capture as a TikTok API connection: LIVE Studio may still be used only to capture the local `/game` window.
- TikTokAdapter source and isolated tests are retained but dormant. The optional `tiktok-live-connector@2.5.0` package is not installed; licensing/provider review and any real LIVE session are deferred until an explicit new owner request.
- LIKE milestones and completed GIFT streaks are telemetry only. Never grant real-gift Energy until an explicit per-gift mapping and balance table is approved.
- Never commit cookies, TikTok session IDs, access tokens, signing keys, or other secrets. Do not put secrets in Vite/client variables.
- Backend currently binds to `127.0.0.1` and has no admin authentication. Do not expose it to LAN/Internet before implementing and testing authentication and authorization.
- Match state is currently in memory; restarting the backend resets the match.
- Do not silently change accepted gameplay/business rules. If a requirement conflicts with an ADR or is ambiguous, explain the conflict and ask before changing behavior.

## Engineering workflow

- Inspect the real code, tests, types, call sites, and runtime flow before editing. Do not infer implementation from documentation alone.
- Define acceptance criteria and identify regression risks before making a change.
- Prefer a small vertical slice over broad refactors. Avoid duplicate logic, hidden fallbacks, fake success states, TODO-only implementations, and unnecessary dependencies.
- Preserve server-authoritative state and existing adapter boundaries.
- Validate untrusted inputs at the boundary; preserve stable platform IDs as strings; deduplicate events; keep queue/rate-limit/reconnect behavior bounded.
- Add or update unit/integration tests for every behavior change, including negative and boundary cases.
- Do not claim a manual browser, Spine/WebGL, GPU, Windows, or TikTok LIVE check passed unless it was actually performed and evidence is available.
- Do not install or accept a third-party license, change gift economy, expose network access, or add persistence semantics without explicit product/owner approval.

## End-of-session checklist

1. Run `npm test`.
2. Run `npm run typecheck`.
3. Run `npm run build`.
4. Perform relevant manual browser/Windows/LIVE Studio tests when possible.
5. Record exact pass/fail counts and separate automated CI evidence from manual acceptance.
6. Update `docs/PROJECT_STATUS.md`, `docs/NEXT_STEPS.md`, `docs/DEVELOPMENT_LOG.md`, `docs/CHANGELOG.md`, and specialist docs as applicable.
7. Update root `README.md` when product behavior, setup, or current status changes.
8. Commit directly to `main` with a clear conventional commit message. Do not create a branch or PR.
9. Report the commit SHA, tests, manual checks, unresolved risks, and the single highest-priority next task.

Use `docs/templates/SESSION_LOG_TEMPLATE.md` for new work-session entries.