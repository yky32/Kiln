# AGENTS.md — Kiln

This file is written for AI coding agents (Claude, Cursor, Hermes, Grok, etc.).

## Project Goal

Build **Kiln** — a visualization and control system for AI Software Factories.

Core idea: Factory-style delivery loops + harness engineering (constraints, isolation, approval gates, role boundaries).

## Current Status

- Early stage
- Docs and branding exist
- Frontend scaffold exists in `web/`
- Design system locked: **Glassmorphism**
- Focus: PR Review Loop visualization + basic harness controls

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

## First Tasks (suggested order)

1. Continue from existing `web/` scaffold
2. Expand dashboard: sidebar, evidence panel, role-based actions
3. Add more realistic mock data
4. Implement role-based action visibility (UI only first)
5. Add basic status indicators and loop transitions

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
