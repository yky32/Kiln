# Factory Loop

Every work item moves through a visible loop. Nothing ships until the loop is green and a human merges.

## States

```
Building → CI Checks → AI Review → Agent Fixes → (loop back)
                                      ↓
                                    Green → Human Merge
```

## Transitions

| From         | To           | Condition                              |
|--------------|--------------|----------------------------------------|
| Building     | CI Checks    | Code is pushed to branch               |
| CI Checks    | AI Review    | CI passes                              |
| CI Checks    | Agent Fixes  | CI fails                               |
| AI Review    | Agent Fixes  | Review requests changes                |
| AI Review    | Green        | Review approves + CI green             |
| Agent Fixes  | Building     | Fixes are pushed (loop count +1)       |
| Green        | Human Merge  | Human approves merge                   |
| Any          | Stopped      | Human stops the loop                   |

## Loop Count

- Starts at 0
- Increments every time the item returns to Building from Agent Fixes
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
- Last evidence (CI result, review comment)
- Blockers
- Who can act next
