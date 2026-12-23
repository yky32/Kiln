# Data Model

Mirrors `docs/adr/ADR-005` (five-state loop), `ADR-006` (GitHub is truth), `ADR-008` (p-stack integration).

## WorkItem

```ts
type WorkItemStatus =
  | 'building' | 'ci' | 'review' | 'green' | 'merged'
  | 'stopped' | 'merged_out_of_band'

type FixReason = 'ci' | 'review'

type BlockerType = 'verification-missing' | 'decision' | 'agent-blocked'

type Blocker = {
  type: BlockerType
  /** Present when type === 'decision'. Links to the card awaiting a pick. */
  cardId?: string
  /** Free text for agent-blocked; the agent's own words about why it cannot proceed. */
  note?: string
  openedAt: string
}

type WorkItem = {
  id: string
  repo: string
  prNumber: number
  title: string
  branch: string
  status: WorkItemStatus
  loopCount: number
  lastFixReason: FixReason | null
  /** Non-empty blockers hold the item in `building`. Checked before every forward transition. */
  blockers: Blocker[]
  /** `path/to/file.md#heading-slug` from a `Spec:` line in the PR body. Null if unlinked. */
  specRef: string | null
  createdAt: string
  updatedAt: string
  greenAt: string | null
}
```

## LoopEvent

```ts
type LoopEvent = {
  id: string
  workItemId: string
  fromStatus: WorkItemStatus | null
  toStatus: WorkItemStatus
  actorRole: 'builder' | 'qa' | 'human' | 'system'
  fixReason?: FixReason
  evidenceId?: string
  note?: string
  createdAt: string
}
```

## Evidence

```ts
type EvidenceType = 'ci' | 'review' | 'test' | 'diff' | 'verification'

type Evidence = {
  id: string
  workItemId: string
  type: EvidenceType
  status: 'pass' | 'fail' | 'pending'
  summary: string
  link?: string
  /**
   * For type === 'review': a normalized key for the rule the comment expresses.
   * v1: first sentence, lowercased, punctuation stripped. v2: AI-extracted intent.
   * Used by the Rules Ladder Detector (ADR-008 §2, v2) — not read in v1.
   */
  ruleKey?: string
  createdAt: string
}
```

## DecisionCard

```ts
type DecisionOption = {
  id: string
  label: string
  /** What the builder will do if this is picked — written so a human can decide without reading the diff. */
  consequence: string
}

type DecisionCard = {
  id: string
  workItemId: string
  question: string
  /** 2–4 options. One pick. */
  options: DecisionOption[]
  /** Who raised it and why. */
  raisedBy: 'builder' | 'qa' | 'human'
  context: string
  status: 'open' | 'decided' | 'withdrawn'
  decidedOptionId?: string
  decidedBy?: 'human'
  decidedAt?: string
  createdAt: string
}
```

Cards are immutable once `decided`. A follow-up question is a new card, so the history of *what was asked and what was chosen* is never edited.

## SpecIndex

```ts
type SpecEntry = {
  /** `path/to/file.md#heading-slug` — the key. */
  ref: string
  filePath: string
  heading: string
  /** Heading text as written, for display. */
  title: string
  lastSeenAt: string
}

type SpecLink = {
  specRef: string
  workItemId: string
}
```

`SpecEntry` rows exist for every `##` heading in tracked doc files, whether or not any PR references them. `SpecLink` rows connect a work item's `specRef` to its spec. **A `SpecEntry` with zero `SpecLink`s is an unbuilt spec** — the Specs view surfaces these explicitly.

## Approval

```ts
type Approval = {
  id: string
  workItemId: string
  action: 'merge' | 'deploy' | 'config-change' | 'force-push'
  approvedBy: string
  status: 'approved' | 'rejected'
  reason?: string
  createdAt: string
}
```

## Notes

- Keep models simple at first
- Prefer append-only events for auditability
- Evidence is required before status can reach green
- **A non-empty `blockers` array overrides evidence.** Green is unreachable while any blocker is open, no matter what CI or review said.
- Decision cards and approvals are both "a human decided" — but a card is *during* the build and an approval is *after* green. Do not merge the two concepts.
