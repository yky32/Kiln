# Glossary

**Factory Loop**  
The visible cycle a work item moves through: Building → CI → Review → Green → Human Merge. Failures loop back to Building with a fix reason.

**Green**  
The **verdict**. The state where CI passed at this head, review approved, no blockers are open, verification is not missing, and the diff is in scope. It means someone who did not write the code has proven the patch. It is not permission to merge. Computed by the system; never declared.

**Harness**  
The set of constraints that keep agents useful and safe: isolation, approval gates, role boundaries, evidence requirements, least privilege.

**Work Item**  
A unit of work moving through the factory loop. One pull request.

**Loop Count**  
Number of genuine loop-backs: CI failure, review changes, or a changed patch after rebase. Does not increment on a rebase with unchanged patch-id.

**Evidence**  
Proof that a stage succeeded, always at a specific head: CI result, review comment, test output, diff summary, journey run.

**Playbook**  
The shape of the work: `feature`, `bug-fix`, `refactoring`, `investigation`, `prototype`, `babysit`, `shipping`. Declared on every work item. The board shows the step so a skipped step is visible. `investigation` has no PR and never enters the loop.

**Blocker**  
An open reason a work item cannot advance past Building. Exactly two types: `verification-missing` and `agent-blocked`. Neither is a question. Any open blocker holds the item regardless of evidence.

**Agent-Blocked**  
The builder itself reports it cannot proceed — a missing credential, an unreachable dependency, a contradictory spec. Not a preference, not an ambiguity. The only blocker an agent opens on itself.

**Verification-Missing**  
The PR's head touched a mapped feature's paths but no journey ran on the matching surface at that head. Cleared when a journey run is recorded.

**Decision Record**  
A fact about a call the agent already made. Written under `## Tradeoffs` in the PR body: what it chose, what it rejected, why. Not a request — nothing is pending. The human reads it at verdict time; disagreement is a review comment that produces a new record on the new head. Both stay in history.

**Ambiguity Is Not a Blocker**  
The rule. When the spec is unclear or two designs are defensible, the agent picks the one it can best defend, records it, and proceeds. A wrong pick costs one loop. Blocking costs the whole factory.

**Feature Map**  
Adopted from pstack `create-verification-skill`. One file per user-facing feature under `verify-<app>/features/`, with four H2s: Sub-features, How to get to it (user POV), Driving it with `<harness>`, Gotchas. The Driving section is the journey.

**Journey**  
The numbered steps in a feature file's Driving section. Each step: what the user does, the exact command that drives it, the observable end state that proves it. A journey is what turns "it compiles" into "it works."

**Feature States**  
Derived, not stored: **unmapped** (no journey steps), **unverified** (journey exists, never ran), **stale** (ran at an older head than the latest touch), **verified** (passed at the current head).

**Patch-Id Rule**  
A rebase that does not change the patch-id is not a new patch. Re-runs CI; keeps the verdict; does not loop back or increment the count. Only a changed patch resets green.

**Approval Gate**  
A point where a human must explicitly approve a high-risk action (e.g. merge). Distinct from a decision record: a record is written *during* the build by the agent; an approval is *after* green by the human.

**Verdict vs Merge**  
Green is the verdict — proof by someone who did not write the code. Merge is the human act that lands it. Green CI alone never authorizes a merge.

**Merged Out of Band**  
A work item merged on GitHub without Kiln observing green first. Surfaced on the board as-is; never rewritten. GitHub is the source of truth (ADR-006), so this is a visibility signal, not an error.

**Git Connector**  
The adapter between a forge (GitHub first) and Kiln. Read-only. Holds Kiln's only GitHub credential: a fine-grained PAT with no write scope.

**Worktree**  
An isolated git working copy used so agents do not touch main directly.

**Builder**  
Role that writes and revises code. Usually an AI agent. Decides on ambiguity and records the decision. Cannot merge, cannot edit a past decision record.

**QA / Reviewer**  
Role that reviews quality and requests changes. AI first pass; human on escalation. Reads `## Tradeoffs` first. Can override a decision via review comment.

**Human**  
Role that issues the verdict and merges. Reads decisions, proof, and blast radius — not diffs. Never asked a question mid-build.
