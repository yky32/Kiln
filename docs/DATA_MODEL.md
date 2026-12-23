# Data Model

Early data model sketch.

## WorkItem

```ts
type WorkItem = {
  id: string
  title: string
  description?: string
  status: 'building' | 'ci' | 'review' | 'fixing' | 'green' | 'merged' | 'stopped'
  loopCount: number
  branch: string
  assigneeRole: 'builder' | 'qa' | 'human'
  blockers: string[]
  createdAt: string
  updatedAt: string
}
```

## LoopEvent

```ts
type LoopEvent = {
  id: string
  workItemId: string
  fromStatus: string
  toStatus: string
  actorRole: 'builder' | 'qa' | 'human'
  evidenceId?: string
  createdAt: string
}
```

## Evidence

```ts
type Evidence = {
  id: string
  workItemId: string
  type: 'ci' | 'review' | 'test' | 'diff'
  status: 'pass' | 'fail' | 'pending'
  summary: string
  link?: string
  createdAt: string
}
```

## Approval

```ts
type Approval = {
  id: string
  workItemId: string
  action: 'merge' | 'deploy' | 'config-change' | 'force-push'
  approvedBy: string // human
  status: 'approved' | 'rejected'
  reason?: string
  createdAt: string
}
```

## Notes

- Keep models simple at first
- Prefer append-only events for auditability
- Evidence is required before status can reach green
