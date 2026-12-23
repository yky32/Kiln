# AGENTS.md — Kiln

This file is written for AI coding agents (Claude, Cursor, Hermes, Grok, etc.).

## Project Goal

Build **Kiln** — a visualization and control system for AI Software Factories.

Core idea: Factory-style delivery loops + harness engineering (constraints, isolation, approval gates, role boundaries).

## Current Status

- Early stage
- README + branding assets exist
- No application code yet
- Focus: PR Review Loop visualization + basic harness controls

## Recommended Tech Stack

| Layer | Choice | Notes |
|-------|--------|-------|
| Frontend | Next.js 15+ (App Router) + TypeScript | Primary UI |
| Styling | Tailwind CSS + shadcn/ui | Consistent, fast |
| State | Zustand or TanStack Query | Keep simple |
| Backend | Next.js API Routes or separate Node service | Start simple |
| Database | PostgreSQL (via Prisma or Drizzle) | Later |
| Auth | Clerk or NextAuth | Later |
| Deployment | Vercel | Easy start |

## Core Concepts to Implement

1. **Factory Loop**
   - Building → CI Checks → AI Review → Agent Fixes → Green → Human Merge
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

## First Tasks (suggested order)

1. Scaffold Next.js app with Tailwind + shadcn
2. Create a simple dashboard showing the factory loop stages
3. Add mock data for a few "work items" moving through the loop
4. Implement role-based action visibility (UI only first)
5. Add basic status indicators (green / blocked / in-progress)

## Important Files

- `README.md` — Product overview + diagrams
- `TECH_STACK.md` — Detailed technical decisions
- `docs/` — Additional design notes (to be added)

## Safety / Boundaries

- Do not implement actual git merge or destructive operations yet
- Keep agents sandboxed in the UI concept for now
- Human approval is always required for merge in the design

---

Start by reading this file + README.md, then propose the first concrete step before writing code.
