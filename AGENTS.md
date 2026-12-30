# AGENTS.md — Kiln

This file is written for AI coding agents (Claude, Cursor, Hermes, Grok, etc.).

## Project Goal

Build **Kiln** — a visualization and control system for AI Software Factories. The product north star is `docs/PRODUCT.md` (not shipped scope).

Core idea: Factory-style delivery loops + harness engineering (constraints, isolation, approval gates, role boundaries).

The agent runtime is an **owned Harness SDK** (see `docs/SDK.md`) so model choice, routing, and enforcement stay under our control and are tightly integrated with Kiln. Patterns drawn from Marshal Factory (orchestrator layer, structured playbooks, confidence-based handoff, real-time reporter) are adapted into the owned SDK.

## Current Status

- v0 complete: dashboard with real factory metrics (mock data, labelled as mock)
- Design system locked: **Marshal Factory look**
- Docs reviewed and consistent
- **Focus: v1 control surface + Harness SDK foundation**

## Design System (locked)

**Marshal Factory look**

- Dark shell, left nav
- Inbox, Jobs board, job drawer, home composer
- Spend, Health, Repositories
- Inter type
- See `docs/DESIGN.md` and `web/src/app/globals.css`
- Do not change the design system without updating `docs/DESIGN.md`

## Recommended Tech Stack

| Layer | Choice | Notes |
|-------|--------|-------|
| Frontend | Next.js (React) + TypeScript + Tailwind CSS | Visual control UI: task tree, live logs, HITL approval, live preview. Lives in `web/`. |
| Styling | Tailwind CSS + Marshal Factory look | See DESIGN.md |
| Core | Current: Bun/Hono. Intended later: Python FastAPI + Pydantic v2 | API gateway and planner. The Python rewrite is not shipped. |
| Agent Runtime | Current: owned TypeScript on Node 22. Intended later: Pure Python + ARQ / Redis | Harness / worker. Orchestrator, playbooks, routing, permissions, confidence, reporter |
| LLM gateway | Intended later: LiteLLM Proxy, or FastAPI | Unified model proxy and billing. Current jobs use the z.ai adapter. |
| Sandbox | Intended later: Docker / MicroVM (Firecracker) | Isolated workshop and packager. Shell / Dockerfile + Go or Python. Current isolation is a git worktree. |
| Database | SQLite → PostgreSQL | Later |
| Deployment | Vercel (web) + Mac mini (core/agent) | |

## Core Concepts to Implement

1. **Factory Loop**
   - Building → CI Checks → AI Review → Green → Human Merge
   - Visualize loop count, status, blockers

2. **Roles**
   - Builder (can write code)
   - QA / Reviewer (can review)
   - Human (only can merge / approve high-risk actions)

3. **Harness SDK**
   - Orchestrator (never call agents directly)
   - Structured playbooks (stage order + evidence)
   - Agent loop
   - Permission pipeline
   - Model router (Grok / z.ai / local / remote)
   - Confidence Evaluator
   - Reporter (live stage / cost / evidence)
   - Isolation (worktrees / sandboxes)
   - Sessions + subagents

## Coding Conventions

- TypeScript strict mode
- Prefer server components where possible
- Small, focused components
- Meaningful commit messages
- Feature branches
- Keep the dark Marshal tokens consistent

## HTTP API

kiln-core's HTTP API follows RESTful standards: resources are named as nouns, routes use standard HTTP methods and status codes, representations are returned as JSON, and resource URLs identify the resource.

Every path segment that names a resource is a plural noun (for example `/boards`, not `/board` or `/getBoard`). Paths do not use verbs. HTTP methods carry the action.

Public hosting is `https://api.<domain>/...` with no `/api` suffix. New routes must not add a `/api` prefix.

Current routes may still differ until a separate change moves them. This note records the intended standard and does not itself move routes.

## Roadmap

Canonical roadmap is `docs/ROADMAP.md`.

## Important Files

- `README.md` — What Kiln is today
- `docs/PRODUCT.md` — Product north star (not shipped scope)
- `docs/SDK.md` — Owned Harness SDK design
- `docs/HARNESS.md` — Principles
- `docs/ARCHITECTURE.md` — System architecture
- `docs/DESIGN.md` — Design system
- `web/` — Frontend dashboard

## Safety / Boundaries

- Do not implement actual git merge or destructive operations without approval gates
- Agents run through the Harness SDK only (via Orchestrator)
- Human approval is always required for merge (except narrow opt-in auto-merge lane later)

---

Start by reading this file, `docs/SDK.md`, and `docs/DESIGN.md` before writing code.
