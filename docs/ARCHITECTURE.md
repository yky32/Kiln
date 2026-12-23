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
   │ Feature map view │    │  computes green (= verdict)           │
   │ Decision index   │    │  patch-id rule: unchanged patch       │
   │ Event log        │    │  keeps the verdict                    │
   └────────▲─────────┘    └───┬──────────┬──────────┬────────────┘
            │                    │          │          │
            │                    ▼          ▼          ▼
            │            ┌────────────┐ ┌──────────┐ ┌──────────────┐
            │            │Verification │ │ Decision │ │  Green Aging │
            │            │  Checker    │ │  Index   │ │  Tracker     │
            │            │ (ADR-008§1) │ │ (ADR-008§2)│ (v1 display) │
            │            └────┬─────┘ └────┬─────┘ └──────────────┘
            │                 │            │
            │                 ▼            ▼
            │            ┌─────────────────────────────────────┐
            │            │  Data Store (SQLite, v1)            │
            │            │  work_items · loop_events (append)  │
            └────────────┤  evidence · decision_records ·       │
                         │  feature_map · approvals              │
                         └─────────────────────────────────────┘

   v2/v3 (not built): Rules Ladder Detector · Auto-Merge Lane · Agent Spawner · journey runner
```

## Components

### Frontend Dashboard
- Shows factory loop status per work item
- Displays role-based actions
- **Leads with what the human needs to issue a verdict** (ADR-008 §5): decisions made → proof → blast radius → playbook step → who verified. The diff is a link, not the first thing.
- **Feature map view** — every feature file as unmapped / unverified / stale / verified, with its journeys and the PRs that touched it
- **Decision index** — all `## Tradeoffs` across open PRs, scannable in one place
- Built with Next.js + Tailwind + shadcn

### Git Connector (ADR-007)
- One adapter per forge. GitHub first. Read-only.
- `verifyWebhook` — HMAC-SHA256 against shared secret
- `parseWebhook` — GitHub event → `KilnEvent`
- `fetchPullRequest` / `listOpenPullRequests` — full snapshots for reconcile
- Also fetches PR body (for `## Tradeoffs`, `## Verification`, `## Blast Radius`), and `git patch-id` is computed locally from the diff
- Holds the only GitHub credential Kiln has: a read-only fine-grained PAT

### Loop Engine
- Tracks state transitions (Building → CI → Review → Green → Merged)
- Increments loop count and records `fixReason` on every genuine loop-back
- Computes `green` (the verdict) from evidence — never from a role action
- **Patch-id rule:** records `greenPatchId` at green. A `synchronize` with unchanged patch-id re-runs CI only — no loop-back, no count increment, no verdict reset
- Will not advance to `review` while any blocker is open (two types only: `verification-missing`, `agent-blocked`)
- `reconcile(snapshot)` — projects a full PR snapshot; emits a correction event if status differs

### Verification Checker (ADR-008 §1)
- On `synchronize`: compare the PR's touched paths against `FeatureEntry.paths`
- If a mapped feature is touched and no `journey` evidence exists at this head → blocker `verification-missing`
- v1 reads the PR body's `## Verification` section for the claim; v2 reads the verification skill's artifact directory
- Does not run journeys itself (v2: journey runner)

### Decision Index (ADR-008 §2)
- Parses `## Tradeoffs` from the PR body into `DecisionRecord`s
- Updates on every `synchronize`; old records stay, keyed by head SHA
- Never blocks anything. Its only job is to make the human's verdict faster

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
- SQLite v1 via `bun:sqlite` in kiln-core: `work_items`, `loop_events` (append-only), `evidence`, `decision_records`, `feature_map`, `approvals`
- Projection is disposable; event log is not (ADR-006)
- Postgres later behind the same repository interface

## Runtime and repo boundaries (ADR-009)

Kiln is **all TypeScript** and lives in **three repos**. The split follows deploy lifecycle, not shared types — types cross repos via a git dependency.

| Repo | Runtime | Deploys to | Holds |
|---|---|---|---|
| `yky32/kiln` | — | web → Vercel | `docs/`, `docs/adr/`, `packages/types`, `web/` |
| `yky32/kiln-core` | Bun + Hono | Mac mini | everything in "Components" above except the frontend |
| `yky32/kiln-agent` | Node (Claude Agent SDK) | Mac mini, same host | builder / reviewer agents; `canUseTool` → core HTTP; hooks → core evidence API |

**Direction of dependency:** agent → core → GitHub (read-only); web → core; agent and web import `@kiln/types`. Core never imports agent — it spawns it. Web and agent hold no GitHub credential.

**Why all TypeScript:** the Claude Agent SDK — whose `canUseTool` and `hooks` are how ADR-004's v2 runtime enforcement is actually built — exists only in TS and Python. Web is already TS. pstack is TS. kiln-core needs nothing Python has.

**Why not Next.js for core:** Vercel's ephemeral filesystem destroys the event log; serverless cannot hold the reconcile loop or the agent spawner; `git patch-id` needs a checkout. Next.js stays for web only.

### v2/v3 components (designed, not built)
- **Journey runner** — executes a feature file's `Driving` steps and stores artifacts; closes the loop from "declared verified" to "proven verified"
- **Rules Ladder Detector** — same `ruleKey` on 3+ review comments in 30 days → a board item proposing promotion
- **Auto-Merge Lane** — deferred to v3; decision records drop the verdict load enough that the lane's marginal value does not yet justify its risk
- **Agent Spawner** (local daemon) — wakes builder/reviewer agents on loop transitions; holds agent git credentials, Kiln never does

## Principles

- Visibility first
- Evidence required to progress
- **Agents never block on a human. The human decides at the verdict.** (ADR-008)
- Human remains the merge authority
- Least privilege for agents — and for Kiln itself
