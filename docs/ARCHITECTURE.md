# Architecture

System architecture for Kiln. Sources of decision: ADR-001 through ADR-008 in `adr/`.

## High-level

```
                         ┌──────────────────────────────────────────┐
                         │  GitHub (source of truth — ADR-006)      │
                         │  PRs · check runs · reviews · merges     │
                         └──────────────┬───────────────▲───────────┘
                                        │ webhook        │ reconcile (poll)
                                        ▼                │ (read-only PAT)
                         ┌──────────────────────────────┴───────────┐
                         │  Git Connector (ADR-007)                 │
                         │  verify · parse · fetch snapshots         │
                         └──────────────┬───────────────────────────┘
                                        │ KilnEvent
                                        ▼
   ┌──────────────────┐    ┌─────────────────────────────────────┐
   │ Frontend         │    │  Loop Engine                         │
   │ Dashboard        │◄───┤  apply(event) · reconcile(snapshot)   │
   │ Specs view       │    │  computes green from evidence         │
   │ Decision cards   │    └───┬──────────┬──────────┬────────────┘
   │ Event log        │        │          │          │
   └────────▲─────────┘        ▼          ▼          ▼
            │            ┌──────────┐ ┌──────────┐ ┌──────────────┐
            │            │Verification│ │ Decision │ │  Green Aging │
            │            │  Gate     │ │  Blocker │ │  Tracker     │
            │            │ (ADR-008§1)│ │  Queue   │ │  (v1 display)│
            │            └────┬─────┘ └────┬─────┘ └──────────────┘
            │                 │            │
            │                 ▼            ▼
            │            ┌─────────────────────────────────────┐
            │            │  Data Store (SQLite, v1)            │
            │            │  work_items · loop_events (append)  │
            └────────────┤  evidence · approvals · decision_   │
                         │  cards · spec_index                  │
                         └─────────────────────────────────────┘

   v2 (not built): Rules Ladder Detector · Auto-Merge Lane · Agent Spawner (local daemon)
```

## Components

### Frontend Dashboard
- Shows factory loop status per work item
- Displays role-based actions
- Surfaces evidence and blockers
- **Specs view** — spec sections → work items → loop state; unbuilt sections visible (ADR-008 §4)
- **Decision cards** — option cards awaiting a human pick, inline on the work item
- Built with Next.js + Tailwind + shadcn

### Git Connector (ADR-007)
- One adapter per forge. GitHub first. Read-only.
- `verifyWebhook` — HMAC-SHA256 against shared secret
- `parseWebhook` — GitHub event → `KilnEvent`
- `fetchPullRequest` / `listOpenPullRequests` — full snapshots for reconcile
- Holds the only GitHub credential Kiln has: a read-only fine-grained PAT

### Loop Engine
- Tracks state transitions (Building → CI → Review → Green → Merged)
- Increments loop count and records `fixReason` on every loop-back
- Computes `green` from evidence — never from a role action
- **Will not advance to `review` while any blocker is open** (see Verification Gate, Decision Blocker)
- `reconcile(snapshot)` — projects a full PR snapshot; emits a correction event if status differs

### Verification Gate (ADR-008 §1)
- On `pr_synchronize` and on reconcile: fetch `verifications/{pr}.md` from the PR branch
- File must have a **Checked** section and a **Could not verify** section
- Missing or incomplete → blocker `verification-missing` → item stays in `building`
- Writes `Evidence{type: 'diff', summary: 'verification-file present|missing'}`
- v1 checks presence and section headings only; content quality is the AI reviewer's job

### Decision Blocker (option card gate)
- A decision is a structured question with 2–4 options, attached to a work item
- Created by: the builder agent (ambiguity it cannot resolve), the AI reviewer (escalation per ROLES.md), or the human (any time)
- While open: item holds in `building`, `blockers: [{type: 'decision', cardId}]`
- Human picks an option → card closed with `decidedBy: 'human'`, blocker cleared, agent receives the choice and resumes
- Cards are immutable once decided; a new question is a new card

### Green Aging
- Tracks how long each item has sat in `green` waiting for a human merge
- The board shows age per item and flags the oldest
- v1: display only. v2: notify after a configurable threshold. Never auto-merge to clear the queue

### Role Gate
- Enforces what each role can do
- Builder / QA / Human boundaries
- UI and (later) runtime checks

### Approval Service
- Handles human `/approve` for high-risk actions
- Logs approvals and rejections
- Required for merge and destructive operations

### Data Store
- SQLite v1: `work_items`, `loop_events` (append-only), `evidence`, `approvals`, `decision_cards`, `spec_index`
- Projection is disposable; event log is not (ADR-006)
- Postgres later behind the same repository interface

### v2 components (designed, not built)
- **Rules Ladder Detector** (ADR-008 §2) — same `ruleKey` on 3+ review comments in 30 days → synthetic work item with a ladder card
- **Auto-Merge Lane** (ADR-008 §3) — computes eligibility; per-repo opt-in; every merge logged `actorRole: 'system'`
- **Agent Spawner** (local daemon) — wakes builder/reviewer agents on loop transitions; holds agent git credentials, Kiln never does

## Principles

- Visibility first
- Evidence required to progress
- Human remains the merge authority except where the environment has already proven the PR (ADR-008 §3)
- Least privilege for agents — and for Kiln itself
