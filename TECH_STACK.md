# TECH_STACK.md — Kiln

## Frontend

- **Framework**: Next.js 15+ (App Router)
- **Language**: TypeScript (strict)
- **Styling**: Tailwind CSS v4
- **Components**: shadcn/ui
- **Icons**: Lucide React
- **State Management**: Zustand (client) + TanStack Query (server state)
- **Animation**: Framer Motion (for loop transitions)

## Backend / Core

- kiln-core: Bun + Hono (or Node)
- Loop Engine, Git Connector, Data Store

## Agent Runtime

- **Kiln Harness SDK** (owned) — see `docs/SDK.md`
- Model-agnostic: Grok, z.ai, local (Ollama), other remote providers
- Controllable routing logic
- Permission pipeline + hooks + sessions + isolation

## Database

- SQLite v1 (kiln-core)
- PostgreSQL later

## Deployment

- Web: Vercel
- Core + Agent: Mac mini (or equivalent)

## Key Design Principles

- **Visibility first**: Every stage of the factory loop must be visible
- **Role boundaries**: Enforced in UI and in the Harness SDK
- **Evidence-based progress**: Nothing moves to "Green" without CI + review evidence
- **Human in control**: Merge / high-risk actions always require human approval
- **Minimal privilege**: Agents only see/do what their role allows
- **Model freedom**: Easy switch between providers; routing is ours

## Non-goals (for now)

- Full multi-tenant auth
- Production deploy orchestration
- Replacing existing CI systems
