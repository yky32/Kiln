# TECH_STACK.md — Kiln

## Frontend

- **Framework**: Next.js 15+ (App Router)
- **Language**: TypeScript (strict)
- **Styling**: Tailwind CSS v4
- **Components**: shadcn/ui
- **Icons**: Lucide React
- **State Management**: Zustand (client) + TanStack Query (server state)
- **Animation**: Framer Motion (for loop transitions)

## Intended language direction

Wayne set this on 31 Dec 2026. The table is the later stack. Current code is still the TypeScript runtimes named under it.

| Layer | Core piece | Language | Framework / tools |
|---|---|---|---|
| Visual control UI | Task tree, live logs, HITL approval, live preview | TypeScript | Next.js (React) + Tailwind CSS |
| Control plane | API gateway and planner (`kiln-api` / planner) | Python | FastAPI + Pydantic v2 |
| Execution plane | Agent harness (`kiln-harness` / worker) | Python | Pure Python + ARQ / Redis |
| LLM gateway | Unified model proxy and billing | Python, or an existing tool | LiteLLM Proxy, or FastAPI |
| Sandbox plane | Isolated workshop and packager | Shell / Dockerfile + Go or Python | Docker / MicroVM (Firecracker) |

Do not treat the Python, Redis, LiteLLM, or Firecracker rewrite as shipped.

## Backend / Core

- Current: kiln-core on Bun + Hono. Loop Engine, Git Connector, Data Store.
- Intended later: Python FastAPI + Pydantic v2 for the control plane and planner.

## Agent Runtime

- Current: owned TypeScript runtime on Node 22. See `docs/SDK.md`.
- Intended later: Python harness / worker with ARQ / Redis; LLM gateway and billing on LiteLLM Proxy or FastAPI; sandbox and packager on Docker / Firecracker.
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
