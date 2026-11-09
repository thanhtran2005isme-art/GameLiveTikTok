# Project Documentation

This folder is the project's working memory: product direction, current status, history, decisions and handoff instructions.

> Current runtime is **Simulation Mode only**. TikTok LIVE API integration is deferred until an explicit owner request; see ADR-017 in DECISIONS.md and TIKTOK_INTEGRATION.md.

## MVP 2.6 active game contract

- [MVP-2.6.md](MVP-2.6.md) — symmetric Player/Boss combat, role stats and verification checklist. Earlier Boss-raid notes are historical.

## Start here

When opening the repository or continuing after a context switch:
1. [NEXT_STEPS.md](NEXT_STEPS.md) — **read first**; authoritative next task and acceptance order.
2. [PROJECT_STATUS.md](PROJECT_STATUS.md) — authoritative current implementation and verification status.
3. [AI_HANDOFF_PROMPT.md](AI_HANDOFF_PROMPT.md) — reusable prompt for the next GPT/agent.
4. [DEVELOPMENT_LOG.md](DEVELOPMENT_LOG.md) — chronological work sessions.
5. [CHANGELOG.md](CHANGELOG.md) — notable changes by date/commit.
6. [DECISIONS.md](DECISIONS.md) — accepted decisions.
7. [ARCHITECTURE.md](ARCHITECTURE.md) — code boundaries and data flow.
8. [MVP-2.md](MVP-2.md) — backend/realtime implementation and test guide.
9. Read the relevant specialist document, especially [TIKTOK_INTEGRATION.md](TIKTOK_INTEGRATION.md).

## Folder structure

~~~text
docs/
├── README.md
├── NEXT_STEPS.md
├── PROJECT_STATUS.md
├── AI_HANDOFF_PROMPT.md
├── ROADMAP.md
├── CHANGELOG.md
├── DEVELOPMENT_LOG.md
├── DECISIONS.md
├── ARCHITECTURE.md
├── GAME_DESIGN.md
├── UI_LAYOUT.md
├── TIKTOK_INTEGRATION.md
├── MVP-1.md
├── MVP-2.md
├── MVP-2.6.md
└── templates/
    └── SESSION_LOG_TEMPLATE.md
~~~

## What belongs where?

| File | Update when |
|---|---|
| NEXT_STEPS | At the end of every meaningful session; authoritative next task |
| PROJECT_STATUS | Feature, test or environment status changes; authoritative current state |
| AI_HANDOFF_PROMPT | Continuation instructions or engineering workflow change |
| ROADMAP | MVP scope or milestone order changes |
| CHANGELOG | A meaningful change has been committed |
| DEVELOPMENT_LOG | Every development session |
| DECISIONS | A product/technical decision is made or reversed |
| ARCHITECTURE | Module boundaries or data flow change |
| GAME_DESIGN | Boss rules, player roles or match loop change |
| UI_LAYOUT | Game/Dashboard layout or capture changes |
| TIKTOK_INTEGRATION | Connector or event mapping changes |
| MVP-1 / MVP-2 / MVP-2.6 | The relevant milestone scope or verification changes |

## Avoid conflicting documentation

- PROJECT_STATUS is the source of truth for what exists now.
- NEXT_STEPS is the source of truth for what should happen next.
- CHANGELOG and DEVELOPMENT_LOG are historical; append new entries rather than rewriting old work.
- Root README introduces the product and links to docs.
- Root AGENTS.md defines mandatory AI-agent rules, including the direct-to-main-only workflow.
- Use dates in YYYY-MM-DD format and Asia/Ho_Chi_Minh for local timestamps.
- Link completed work to commits or CI evidence.