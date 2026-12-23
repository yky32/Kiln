# Roles

Kiln has three roles. Boundaries are strict by design.

## Builder

Usually an AI agent.

**Can:**
- Create and modify code in a worktree / branch
- Propose changes
- Respond to review feedback
- Trigger CI
- **Raise a decision card** when the spec is ambiguous or two implementations are defensible — write the question and 2–4 options with their consequences so a human can decide without reading the diff
- **Declare itself blocked** (`blocker: agent-blocked`) with the reason in its own words

**Cannot:**
- Merge to main
- Approve high-risk actions
- Modify harness configuration
- Bypass review requirements
- Decide its own card

## QA / Reviewer

First pass is an AI reviewer. A human review is an escalation, not the default — triggered by the cases below.

**Can:**
- Review code for quality, patterns, risks
- Request changes
- Send a loop back to building (`fixReason = 'review'`)
- Comment on evidence (CI, tests, diffs)
- **Raise a decision card** as an escalation — when the disagreement with the builder is about *what to build*, not *how*, a card is cheaper than another loop

**Cannot:**
- Merge to main
- Approve final merge
- Change role permissions
- Directly modify production config
- Decide a card it raised

**When a human reviews instead of the AI:**
- The AI reviewer requests changes twice in a row on the same item (it may be missing context the task author has)
- The diff touches a path the harness marks as sensitive (auth, payments, secrets, migration)
- The builder flags the item as blocked
- Any loop reaches the escalation threshold (v2: configurable per repo; v1: 3)

A human review is recorded with `actorRole: 'human'` so the board shows which items needed a person, not just which ones took longer.

## Human

Final decision maker.

**Can:**
- **Decide open decision cards** — pick an option, unblock the builder. This is the human's primary role *during* a build, not after it.
- Merge when the loop is green
- Approve high-risk / destructive actions
- Raise a decision card at any time
- Override or stop a loop
- Adjust harness settings
- Assign roles
- Enable the auto-merge lane per repo (v2, ADR-008 §3) — a prior decision that stands in for the per-PR tap on eligible PRs

**Cannot:**
- Be bypassed for merge, except on PRs the auto-merge lane has proven eligible (v2)
- Be required to write every line of code
- Mark an item green by hand (green is computed from evidence, not declared)
- Edit a decided card — a follow-up question is a new card

## Summary

| Action                    | Builder | QA | Human | System |
|---------------------------|---------|----|-------|--------|
| Write / edit code         | Yes     | No | Yes   | No     |
| Request changes           | No      | Yes| Yes   | No     |
| Raise a decision card     | Yes     | Yes| Yes   | No     |
| Decide a decision card    | No      | No | Yes   | No     |
| Reach green               | —       | —  | —     | Automatic (evidence-based) |
| Merge                     | No      | No | Yes   | v2: lane, eligible PRs only |
| Approve high-risk action  | No      | No | Yes   | No     |
| Change harness config     | No      | No | Yes   | No     |

**Green is not a role action.** No one marks a work item green. The system computes it when CI passes, review approves, blockers are clear, and the diff is in scope (see LOOP.md and ADR-005).

**The human's attention moves up the stack.** Reviewing code for correctness is low-leverage — gates and static analysis should catch it (ADR-008). Deciding between options is irreducible: no gate can answer "which build do we want." So the human is asked *questions*, not *diffs*. The merge tap remains as the final gate until the auto-merge lane earns trust.
