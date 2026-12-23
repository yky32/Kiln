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
- Tracks state transitions (Building → CI → Review → Fixes → Green)
- Increments loop count
- Requires evidence before advancing

### Role Gate
- Enforces what each role can do
- Builder / QA / Human boundaries
- UI and (later) runtime checks

### Approval Service
- Handles human `/approve` for high-risk actions
- Logs approvals and rejections
- Required for merge and destructive operations

### Data Store
- Work items, events, evidence, approvals
- Start with simple persistence; evolve to PostgreSQL

## Principles

- Visibility first
- Evidence required to progress
- Human remains the only merge authority
- Least privilege for agents
