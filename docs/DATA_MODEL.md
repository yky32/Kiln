# Data Model

Early data model sketch.

## WorkItem

```ts
/**
 * Five loop states plus two terminal exceptions:
 * - `stopped` — a human halted the loop
 * - `merged_out_of_band` — merged on GitHub without Kiln observing green first (ADR-006)
 */
type WorkItemStatus =
  | 'building' | 'ci' | 'review' | 'green' | 'merged'
  | 'stopped' | 'merged_out_of_band'

type FixReason = 'ci' | 'review'

type WorkItem = {
  id: string
  title: string
  description?: string
  status: WorkItemStatus
  loopCount: number
  /** Why the item last returned to building. Null until the first loop-back. */
  lastFixReason: FixReason | null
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
  fromStatus: WorkItemStatus
  toStatus: WorkItemStatus
  actorRole: 'builder' | 'qa' | 'human' | 'system'
  /** Set when toStatus is 'building' (a loop-back). */
  fixReason?: FixReason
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
