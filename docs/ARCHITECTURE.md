# Architecture

Early system architecture for Kiln.

## High-level

```
[Frontend Dashboard]
        ↑
        │ (reads state, shows loop, roles, evidence)
        ↓
[API / Server Actions]
        ↑
        │
[Loop Engine] ←→ [Role Gate] ←→ [Approval Service]
        ↑
        │
[Data Store]
```

## Components

### Frontend Dashboard
- Shows factory loop status per work item
- Displays role-based actions
- Surfaces evidence and blockers
- Built with Next.js + Tailwind + shadcn

### Loop Engine
- Tracks state transitions (Building → CI → Review → Green → Merged)
- Increments loop count and records `fixReason` on every loop-back
- Requires evidence before advancing
- Computes `green` from evidence — never from a role action

### GitHub Ingestion (v1)
- Webhooks from GitHub are the input that drives transitions
- Pull request opened / synchronize → Building → CI
- Check run completed → CI pass/fail
- Review submitted → Review approve / changes
- Pull request merged → Merged (or `merged_out_of_band` if Kiln did not observe green first)
- GitHub is the source of truth; the Loop Engine is a projection (see ADR-006)

### Role Gate
- Enforces what each role can do
- Builder / QA / Human boundaries
- UI and (later) runtime checks

### Approval Service
- Handles human `/approve` for high-risk actions
- Logs approvals and rejections
- Required for merge and destructive operations

### Green Aging
- Tracks how long each item has sat in `green` waiting for a human merge
- The board shows age per item and flags the oldest
- A factory with items aging in green is waiting on a person, not on an agent — this is the one number a human on the dashboard can act on immediately
- v1: display only. v2: notify after a configurable threshold (default 24h). Never auto-merge to clear the queue — that is a non-goal

### Data Store
- Work items, events, evidence, approvals
- Start with simple persistence; evolve to PostgreSQL

## Principles

- Visibility first
- Evidence required to progress
- Human remains the only merge authority
- Least privilege for agents
