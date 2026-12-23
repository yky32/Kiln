# Roles

Kiln has three roles. Boundaries are strict by design. The human's place follows ADR-008: **the agent never blocks on a person; the person decides at the verdict.**

## Builder

Usually an AI agent.

**Can:**
- Create and modify code in a worktree / branch
- Propose changes
- Respond to review feedback
- Trigger CI
- **Decide and proceed.** When the spec is ambiguous or two implementations are defensible, pick the one it can best defend, write the decision and the rejected alternatives under `## Tradeoffs` in the PR body, and keep going. Never open a question for a human to answer mid-build.
- **Declare itself blocked** (`blocker: agent-blocked`) only for genuine inability — a missing credential, an unreachable dependency, a contradictory spec. Not for a preference.
- Declare its playbook and step in the PR body

**Cannot:**
- Merge to main
- Approve high-risk actions
- Modify harness configuration
- Bypass review requirements
- Edit a decision record — an override produces a new record on a new head

## QA / Reviewer

First pass is an AI reviewer. A human review is an escalation, not the default — triggered by the cases below.

**Can:**
- Review code for quality, patterns, risks
- Request changes
- Send a loop back to building (`fixReason = 'review'`)
- Comment on evidence (CI, tests, journeys, diffs)
- **Override a decision record** by saying so in a review comment: "pick B instead of A, because X." That is a normal `review` loop-back, not a special mechanism.
- Read `## Tradeoffs` first — the decisions are the cheapest thing to review and the most expensive to get wrong

**Cannot:**
- Merge to main
- Approve final merge
- Change role permissions
- Directly modify production config

**When a human reviews instead of the AI:**
- The AI reviewer requests changes twice in a row on the same item (it may be missing context the task author has)
- The diff touches a path the harness marks as sensitive (auth, payments, secrets, migration)
- The builder has declared `agent-blocked`
- Any loop reaches the escalation threshold (v2: configurable per repo; v1: 3)

A human review is recorded with `actorRole: 'human'` so the board shows which items needed a person, not just which ones took longer.

## Human

Final decision maker. Asked questions *after* the work, never *during*.

**Can:**
- **Issue the verdict** on a green item: merge, or send back with a review comment
- **Override any decision record** via review comment — the agent writes a new record on the new head
- Approve high-risk / destructive actions
- Clear an `agent-blocked` item (provide the credential, fix the dependency, resolve the spec)
- Override or stop a loop
- Adjust harness settings
- Assign roles

**Cannot:**
- Be bypassed for merge (auto-merge lane deferred to v3)
- Be required to write every line of code
- Mark an item green by hand (green is computed from evidence, not declared)
- Be asked a question mid-build — the agent decides and records

## Summary

| Action                    | Builder | QA | Human | System |
|---------------------------|---------|----|-------|--------|
| Write / edit code         | Yes     | No | Yes   | No     |
| Make a call on ambiguity  | Yes — and record it | No | No (review only) | No |
| Request changes           | No      | Yes| Yes   | No     |
| Override a decision       | No      | Yes — via review comment | Yes | No |
| Reach green (= verdict)   | —       | —  | —     | Automatic (evidence-based) |
| Merge                     | No      | No | Yes   | No     |
| Approve high-risk action  | No      | No | Yes   | No     |
| Change harness config     | No      | No | Yes   | No     |

**Green is not a role action.** No one marks a work item green. The system computes it when CI passes, review approves, blockers are clear, verification is not missing, and the diff is in scope.

**The human reviews decisions, not diffs.** Correctness is the gates' job (ADR-008). Judgment — *which build do we want* — is the human's. So the board leads with `## Tradeoffs`, then proof, then blast radius. The diff is the last thing a human should need to open.
