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

## Blockers hold the loop

A work item with any open blocker **cannot advance** past `building`, whatever the evidence says. Blockers are first-class; the loop engine checks them before every forward transition.

| Blocker type | Set by | Cleared by |
|---|---|---|
| `verification-missing` | Verification Gate — PR branch has no `verifications/{pr}.md` with both sections | Builder pushes the file; next `synchronize` or reconcile re-checks |
| `decision` | Builder agent (ambiguity), AI reviewer (escalation), or human | Human picks an option on the card |
| `agent-blocked` | Builder agent explicitly reports it cannot proceed | Human intervenes or stops the loop |

## Transitions

| From         | To           | Condition                              |
|--------------|--------------|----------------------------------------|
| Building     | CI Checks    | Code pushed **and no open blockers**   |
| CI Checks    | AI Review    | CI passes **and verification file present** |
| CI Checks    | Building     | CI fails (`fixReason = 'ci'`, loop count +1) |
| AI Review    | Building     | Review requests changes (`fixReason = 'review'`, loop count +1) |
| AI Review    | Green        | Review approves + CI green + no open blockers + diff in scope |
| Green        | Human Merge  | Human approves merge |
| Any          | Stopped      | Human stops the loop                   |

`Green` is system-computed, never manually set.

## Fix Reason

When an item returns to `building`, the transition records why:

- `ci` — a check failed; the builder receives the failing output
- `review` — the reviewer requested changes; the builder receives the review comments

## Decision cards

A decision card is a structured question with 2–4 options, attached to a work item. It is the mechanism for **human-in-the-loop at build time** — not at merge time.

- The builder agent creates one when it hits an ambiguity it cannot resolve from the spec
- The AI reviewer creates one when escalating (ROLES.md: two consecutive changes-requested, sensitive path, loop ≥ 3)
- While open, the item is held in `building` with `blocker: decision`
- The human picks; the card closes `decidedBy: 'human'`; the builder receives the chosen option verbatim and resumes
- Cards are immutable once decided. A follow-up question is a new card.

Why this is a blocker and not a status: the item has not moved. It is still being built. What changed is *who must act next* — and the board must show that it is a person.

## Loop Count

- Starts at 0
- Increments every time the item returns to Building (from CI failure or review changes)
- High loop count is a signal, not a failure

## Evidence Required to Reach Green

- Verification file present with both sections
- CI green
- AI review (or escalated human review) approved
- No open blockers
- Diff is within expected scope

## Visibility

The board must always show:
- Current state
- Open blockers (and who must act on them)
- Loop count
- Last fix reason (if any)
- Last evidence (CI result, review comment, verification file)
- Spec reference (if any)
- Who can act next
