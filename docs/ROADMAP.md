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
- **Verification gate** (ADR-008 §1) — PR without `verifications/{pr}.md` stays in `building`; does not enter review
- **Spec traceability** (ADR-008 §4) — `Spec:` line in PR body links work item to a markdown heading; Specs view shows built vs unbuilt
- **Decision blocker** — `blocker: decision` holds an item in `building` while an option card awaits a human pick

## v2 — Agent Integration
- Worktree / sandbox isolation (runtime enforcement of the v1 convention)
- Connect to real CI results
- AI review hooks
- Least-privilege tool access
- Human approval service
- Escalation to human review (ROLES.md triggers)
- Green aging notifications
- **Rules ladder detector** (ADR-008 §2) — same review rule fires 3+ times in 30 days → ladder card
- **Auto-merge lane** (ADR-008 §3) — narrow eligibility, per-repo opt-in, off by default, every merge logged as system

## v3 — Factory
- Multi-item board
- Concurrent agent coordination
- Metrics (loop count, time to green)
- Audit log
- Configurable harness rules

## Non-goals (early)
- Auto-merge
- Full multi-tenant auth
- Production deploy orchestration
- Replacing existing CI systems
