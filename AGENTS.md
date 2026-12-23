# AGENTS.md — Kiln

This file is written for AI coding agents (Claude, Cursor, Hermes, Grok, etc.).

## Project Goal

Build **Kiln** — a visualization and control system for AI Software Factories.

Core idea: Factory-style delivery loops + harness engineering (constraints, isolation, approval gates, role boundaries).

## Current Status

- v0 complete: dashboard with real factory metrics (mock data, labelled as mock)
- Design system locked: **Glassmorphism**
- Docs reviewed and consistent: five-state loop (ADR-005), GitHub as source of truth (ADR-006), metrics defined
- **Focus: v1 — GitHub webhook ingestion** so loop state derives from real PRs

## Design System (locked)

**Glassmorphism**

- Dark charcoal base
- Frosted glass cards
- Soft orange accent and glow
- See `docs/DESIGN.md` and `web/src/app/globals.css`
- Do not change the design system without updating `docs/DESIGN.md`

## Recommended Tech Stack

| Layer | Choice | Notes |
|-------|--------|-------|
| Frontend | Next.js (App Router) + TypeScript | Primary UI, lives in `web/` |
| Styling | Tailwind CSS + Glassmorphism | See DESIGN.md |
| State | Zustand or TanStack Query | Keep simple |
| Backend | Next.js API Routes or separate Node service | Start simple |
| Database | PostgreSQL (via Prisma or Drizzle) | Later |
| Auth | Clerk or NextAuth | Later |
| Deployment | Vercel | Easy start |

## Core Concepts to Implement

1. **Factory Loop**
   - Building → CI Checks → AI Review → Green → Human Merge
     (failures loop back to Building with a fixReason; `fixing` is not a state)
   - Visualize loop count, status, blockers

2. **Roles**
   - Builder (can write code)
   - QA / Reviewer (can review)
   - Human (only can merge / approve high-risk actions)

3. **Harness**
   - Isolation (worktrees / sandboxes)
   - Approval gates
   - Least privilege
   - Evidence required before progress

## Coding Conventions

- TypeScript strict mode
- Prefer server components where possible
- Small, focused components
- Meaningful commit messages
- Feature branches
- Keep Glassmorphism tokens consistent

## Roadmap

Canonical roadmap is `docs/ROADMAP.md` (v0 visualization → v1 control surface → v2 agent integration → v3 factory). Do not duplicate it here — update ROADMAP.md and this file stays a pointer.

**Current focus: v0 → v1.** The dashboard exists with mock data. The next real step is GitHub ingestion (ARCHITECTURE.md → GitHub Ingestion) so loop state is derived from real pull requests instead of mock values.

## Important Files

- `README.md` — Product overview + diagrams
- `TECH_STACK.md` — Technical decisions
- `docs/DESIGN.md` — Design system (Glassmorphism)
- `web/` — Frontend dashboard
- `docs/` — Architecture, roles, loop, harness, etc.

## Safety / Boundaries

- Do not implement actual git merge or destructive operations yet
- Keep agents sandboxed in the UI concept for now
- Human approval is always required for merge in the design

---

Start by reading this file, `docs/DESIGN.md`, and `web/README.md` before writing code.
