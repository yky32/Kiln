# Roles

Kiln has three roles. Boundaries are strict by design.

## Builder

Usually an AI agent.

**Can:**
- Create and modify code in a worktree / branch
- Propose changes
- Respond to review feedback
- Trigger CI

**Cannot:**
- Merge to main
- Approve high-risk actions
- Modify harness configuration
- Bypass review requirements

## QA / Reviewer

First pass is an AI reviewer. A human review is an escalation, not the default — triggered by the cases below.

**Can:**
- Review code for quality, patterns, risks
- Request changes
- Send a loop back to building (`fixReason = 'review'`)
- Comment on evidence (CI, tests, diffs)

**Cannot:**
- Merge to main
- Approve final merge
- Change role permissions
- Directly modify production config

**When a human reviews instead of the AI:**
- The AI reviewer requests changes twice in a row on the same item (it may be missing context the task author has)
- The diff touches a path the harness marks as sensitive (auth, payments, secrets, migration)
- The builder flags the item as blocked
- Any loop reaches the escalation threshold (v2: configurable per repo; v1: 3)

A human review is recorded with `actorRole: 'human'` so the board shows which items needed a person, not just which ones took longer.

## Human

Final decision maker.

**Can:**
- Merge when the loop is green
- Approve high-risk / destructive actions
- Override or stop a loop
- Adjust harness settings
- Assign roles

**Cannot:**
- Be bypassed for merge
- Be required to write every line of code
- Mark an item green by hand (green is computed from evidence, not declared)

## Summary

| Action                    | Builder | QA | Human | System |
|---------------------------|---------|----|-------|--------|
| Write / edit code         | Yes     | No | Yes   | No     |
| Request changes           | No      | Yes| Yes   | No     |
| Reach green               | —       | —  | —     | Automatic (evidence-based) |
| Merge                     | No      | No | Yes   | No     |
| Approve high-risk action  | No      | No | Yes   | No     |
| Change harness config     | No      | No | Yes   | No     |

**Green is not a role action.** No one marks a work item green. The system computes it when CI passes, review approves, blockers are clear, and the diff is in scope (see LOOP.md and ADR-005). Humans decide what happens *after* green — the merge.
