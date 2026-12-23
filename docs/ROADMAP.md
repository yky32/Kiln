# Roadmap

## v0 — Visualization
- Scaffold Next.js app
- Dashboard showing factory loop stages
- Mock work items with status and loop count
- Role-based action buttons (UI only)
- Basic evidence display

## v1 — Control Surface
- Real state transitions
- Approval gates for merge
- Role enforcement in UI + simple backend checks
- Loop event log
- Blocker tracking
- **Branch-per-item convention** — every work item has its own branch; the board shows the branch and flags any item whose commits land on the default branch. This is a convention, not yet runtime enforcement (that is v2). Without it, "real state transitions" in v1 would be tracking agents that work directly on main.
- **Git Connector** (ADR-007) — GitHub → Kiln, read-only, webhook + reconcile
- **Feature map index** (ADR-008 §1) — parse `verify-<app>/features/*.md`; show unmapped / unverified / stale / verified
- **Verification checker** (ADR-008 §1) — PR touches a mapped feature's paths, no journey at this head → blocker `verification-missing`
- **Decision index** (ADR-008 §2) — parse `## Tradeoffs` into decision records; board leads with them
- **Playbook display** (ADR-008 §3) — declared in PR body; board shows step N/M
- **Patch-id rule** (ADR-008 §4) — unchanged patch after rebase keeps the verdict, does not loop back

## v2 — Agent Integration
- Worktree / sandbox isolation (runtime enforcement of the v1 convention)
- Connect to real CI results
- AI review hooks
- Least-privilege tool access
- Human approval service
- Escalation to human review (ROLES.md triggers)
- Green aging notifications
- **Journey runner** — execute feature files' Driving steps, store artifacts; "declared verified" → "proven verified"
- **Playbook enforcement** — a `feature` PR cannot reach green without an architect artifact and a surface-matched journey
- **Rules ladder detector** — same `ruleKey` fires 3+ times in 30 days → board item proposing promotion

## v3 — Factory
- Multi-item board
- Concurrent agent coordination
- Metrics (loop count, time to green)
- Audit log
- Configurable harness rules
- **Auto-merge lane** — narrow eligibility, per-repo opt-in, off by default. Deferred from v2: decision records drop the verdict load enough that the lane's marginal value does not yet justify its risk

## Non-goals (early)
- Auto-merge
- Full multi-tenant auth
- Production deploy orchestration
- Replacing existing CI systems
