# Architecture

System architecture for Kiln. Sources of decision: ADR-001 through ADR-009 in `adr/`.

## High-level

```
                         ┌─────────────────────────────────────────┐
                         │  GitHub (source of truth)           │
                         │  PRs · check runs · reviews · merges  │
                         └────────────────────────┬────────────────┘
                                        │ webhook        ▲ reconcile
                                        ▼                │
                         ┌────────────────────────┴───────────────┐
                         │  Git Connector                       │
                         └────────────────────────┬───────────────┘
                                        │ KilnEvent
                                        ▼
   ┌──────────────────┐    ┌────────────────────────────────────┐
   │ Frontend         │    │  Loop Engine                         │
   │ Dashboard        │◄───│  apply(event) · reconcile            │
   │ Feature map view │    │  green verdict · patch-id rule      │
   │ Decision index   │    └────────────────────────────────────┘
   └──────────────────┘                    │
                                        ▼
                         ┌─────────────────────────────────────────┐
                         │  Kiln Harness SDK (owned)            │
                         │  Orchestrator · Playbook Runner       │
                         │  Agent Loop · Permission Pipeline    │
                         │  Model Router · Confidence Evaluator │
                         │  Reporter · Tools · Sessions         │
                         │  Isolation · Subagents                │
                         └─────────────────────────────────────────┘
                                        │
                                        ▼
                         LLM Providers (Grok, z.ai, local, remote)
```

## Components

### Frontend Dashboard
- Shows factory loop status per work item
- Displays role-based actions
- Feature map view, Decision index
- Real-time updates from Reporter (stage, cost, subagents, confidence)
- Built with Next.js + Tailwind + the Marshal Factory look

### Git Connector
- Read-only GitHub adapter
- Webhook + reconcile

### Loop Engine
- State transitions, loop count, green verdict, patch-id rule
- Calls the Orchestrator when agents need to act
- Receives live updates via Reporter

### Kiln Harness SDK
- Owned agent runtime (see `docs/SDK.md`)
- Orchestrator, Playbook Runner, Agent Loop, Permission Pipeline
- Model Router, Confidence Evaluator, Reporter
- Tools, sessions, subagents, isolation
- Reports evidence, stage, confidence, and state changes back to the Loop Engine

### Data Store
- SQLite v1: work_items, loop_events, evidence, decision_records, feature_map, approvals

## Runtime and repo boundaries

| Repo | Holds |
|------|-------|
| `yky32/Kiln` | docs, web, packages/types |
| `yky32/kiln-core` | Loop Engine, Git Connector, Data Store |
| `yky32/kiln-agent` (or inside core) | Kiln Harness SDK |

## Principles

- Visibility first (real-time via Reporter)
- Evidence required to progress (playbook-enforced)
- Agents never block on a human. The human decides at the verdict.
- Human remains the merge authority
- Least privilege for agents
- Model choice and routing stay under our control
- Orchestrator is the only entry point to agents
