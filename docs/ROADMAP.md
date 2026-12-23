# Roadmap

## v0 — Visualization
- Scaffold Next.js app
- Dashboard showing factory loop stages
- Mock work items with status and loop count
- Role-based action buttons (UI only)
- Basic evidence display

## v1 — Control Surface + SDK Foundation
- Real state transitions
- Approval gates for merge
- Role enforcement in UI + backend checks
- Loop event log
- Blocker tracking
- **Branch-per-item convention**
- **Git Connector** (ADR-007)
- **Feature map / Verification checker / Decision index** (ADR-008)
- **Kiln Harness SDK v0** — minimal Agent Loop + Permission pipeline + Model Router interface

## v2 — Agent Integration
- Full Harness SDK: sessions, subagents, worktree isolation, hooks
- Connect real CI results
- AI review hooks
- Least-privilege tool access enforced in SDK
- Human approval service
- Model routing rules (per role / cost / latency)
- Journey runner
- Playbook enforcement
- Rules ladder detector

## v3 — Factory
- Multi-item board
- Concurrent agent coordination
- Metrics (loop count, time to green)
- Audit log
- Configurable harness rules
- Auto-merge lane (narrow, opt-in)

## Non-goals (early)
- Auto-merge
- Full multi-tenant auth
- Production deploy orchestration
- Replacing existing CI systems
