# TECH_STACK.md — Kiln

## Frontend

- **Framework**: Next.js 15+ (App Router)
- **Language**: TypeScript (strict)
- **Styling**: Tailwind CSS v4
- **Components**: shadcn/ui
- **Icons**: Lucide React
- **State Management**: Zustand (client) + TanStack Query (server state)
- **Animation**: Framer Motion (for loop transitions)

## Backend (initial)

- Next.js Route Handlers / Server Actions
- Later: separate service if needed

## Database (planned)

- PostgreSQL
- ORM: Drizzle or Prisma

## Authentication (planned)

- Clerk or NextAuth.js

## Deployment

- Vercel (frontend + API)
- Later: separate backend if required

## Key Design Principles

- **Visibility first**: Every stage of the factory loop must be visible
- **Role boundaries**: UI must reflect what each role can do
- **Evidence-based progress**: Nothing moves to "Green" without CI + review evidence
- **Human in control**: Merge / high-risk actions always require human approval
- **Minimal privilege**: Agents only see/do what their role allows

## Data Model (early sketch)

```ts
type WorkItem = {
  id: string
  title: string
  status: 'building' | 'ci' | 'review' | 'fixing' | 'green' | 'merged'
  loopCount: number
  blockers: string[]
  assigneeRole: 'builder' | 'qa' | 'human'
}
```

## Non-goals (for now)

- Actual git integration / auto-merge
- Real CI webhook processing
- Multi-tenant auth
- Full agent orchestration runtime

These come after the visualization and control surface is clear.
