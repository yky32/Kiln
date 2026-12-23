# Loop

Every work item moves through a visible loop. Nothing ships until the loop is green and a human merges.

## States

Five states. `fixing` is not a separate state — it is a return to `building` with a recorded reason. The loop count already captures "this went back".

```
Building → CI Checks → AI Review → Green → Human Merge
   ▲           │            │
   └──fail─────┘            │
   └──────changes requested─┘
```

## Transitions

| From         | To           | Condition                              |
|--------------|--------------|----------------------------------------|
| Building     | CI Checks    | Code is pushed to branch               |
| CI Checks    | AI Review    | CI passes                              |
| CI Checks    | Building     | CI fails (`fixReason = 'ci'`, loop count +1) |
| AI Review    | Building     | Review requests changes (`fixReason = 'review'`, loop count +1) |
| AI Review    | Green        | Review approves + CI green             |
| Green        | Human Merge  | Human approves merge                   |
| Any          | Stopped      | Human stops the loop                   |

`Green` is system-computed, never manually set: it is reached only when the evidence conditions below are all met.

## Fix Reason

When an item returns to `building`, the transition records why:

- `ci` — a check failed; the builder receives the failing output
- `review` — the reviewer requested changes; the builder receives the review comments

The reason drives what the builder agent is told next, and lets the board distinguish "failing tests" from "failing review" at a glance.

## Loop Count

- Starts at 0
- Increments every time the item returns to Building (from CI failure or review changes)
- High loop count is a signal, not a failure

## Evidence Required to Reach Green

- CI green
- AI review (or human review) approved
- No open blockers
- Diff is within expected scope

## Visibility

The board must always show:
- Current state
- Loop count
- Last fix reason (if any)
- Last evidence (CI result, review comment)
- Blockers
- Who can act next
