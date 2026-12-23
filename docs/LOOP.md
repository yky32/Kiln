# Loop

Every work item moves through a visible loop. Nothing ships until the loop is green and a human merges.

States and transitions follow ADR-005. The human's place in the loop follows ADR-008: **the agent never blocks on a person; the person decides at the verdict.**

## States

Five states. `fixing` is not a separate state — it is a return to `building` with a recorded reason. The loop count already captures "this went back".

```
Building → CI Checks → AI Review → Green (= verdict) → Human Merge
   ▲           │            │
   └──fail─────┘            │
   └──────changes requested─┘
```

**Green is the verdict.** It means someone who did not write the code has proven the patch. It is not permission to merge — that is a separate, human, act.

## Blockers — rare by design

A blocker holds an item in `building` regardless of evidence. There are exactly two, and neither is "the agent wants to ask something":

| Blocker | Set when | Cleared when |
|---|---|---|
| `verification-missing` | A `feature` or `bug-fix` PR's head touched a mapped feature but no journey ran on the matching surface at that head | A journey run is recorded for the head |
| `agent-blocked` | The builder itself reports it cannot proceed — not a preference, a genuine inability (missing credential, unreachable dependency, contradictory spec) | Human intervenes or stops the loop |

**An ambiguity is not a blocker.** The agent picks the option it can best defend, writes the decision and the rejected alternatives under `## Tradeoffs` in the PR body, and proceeds. A human who disagrees leaves a review comment. That is one loop-back, which the loop count absorbs.

## Transitions

| From         | To           | Condition                              |
|--------------|--------------|----------------------------------------|
| Building     | CI Checks    | Code pushed **and no open blockers**   |
| CI Checks    | AI Review    | CI passes                               |
| CI Checks    | Building     | CI fails (`fixReason = 'ci'`, loop count +1) |
| AI Review    | Building     | Review requests changes (`fixReason = 'review'`, loop count +1) |
| AI Review    | Green        | Review approves + CI green + no open blockers + diff in scope + **verification not missing** |
| Green        | Human Merge  | Human approves merge                   |
| Any          | Stopped      | Human stops the loop                   |

### The patch-id rule

A rebase that does not change the patch is not a new patch. Kiln records the patch-id (`git patch-id`) at the head that reached green. A later `synchronize` whose patch-id is unchanged:

- re-runs CI (the base moved)
- does **not** loop-back to `building`
- does **not** increment loop count
- does **not** reset the review verdict

Only a changed patch resets the verdict. This stops rebases from inflating loop counts and re-triggering review for code that did not change.

## Fix Reason

When an item returns to `building`, the transition records why:

- `ci` — a check failed; the builder receives the failing output
- `review` — the reviewer requested changes; the builder receives the review comments. A review comment that says "pick B instead of A" is a `review` loop-back like any other — the decision record on the PR is updated, not the old one edited.

## Playbooks

Every work item declares a playbook (ADR-008 §3). The board shows the step so a skipped step is visible.

| Playbook | Loop shape |
|---|---|
| `feature` | building (architect → delegate) → ci → review → green |
| `bug-fix` | building (reproduce → fix) → ci → review → green |
| `refactoring` | building → ci → review → green |
| `investigation` | **no PR, no loop** — a note-producing item on the board |
| `prototype` | building only; PR opened only if the prototype wins |
| `babysit` | ci ↔ review on an existing item |
| `shipping` | green → merged |

v1: the step is declared in the PR body and displayed. v2: enforced — a `feature` PR cannot reach green without an architect artifact and a surface-matched verification.

## Loop Count

- Starts at 0
- Increments only on a genuine loop-back: CI failure, review changes, or a changed patch after rebase
- **Does not increment** on a rebase with unchanged patch-id
- High loop count is a signal, not a failure

## Evidence Required to Reach Green

- CI green at this head
- AI review (or escalated human review) approved
- No open blockers
- Diff within expected scope
- For `feature` / `bug-fix`: a journey ran on the matching surface at this head (v1: declared in `## Verification`; v2: artifact present)

## Visibility

The board must always show, in this order, so a verdict takes seconds:

1. **What was decided** — `## Tradeoffs` parsed into decision records
2. **What was proven** — journeys run at this head, pass/fail, artifacts
3. **What could break** — `## Blast Radius`
4. **Where in the playbook** — "feature, 4/8"
5. **Who verified** — AI reviewer, escalated or not
6. Current state, loop count, last fix reason, blockers, who acts next
