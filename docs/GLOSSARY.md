# Glossary

**Factory Loop**  
The visible cycle a work item moves through: Building → CI → Review → Green → Human Merge. Failures loop back to Building with a fix reason.

**Green**  
The state where CI has passed, review has approved, the verification file is present, no blockers are open, and the diff is in scope. Ready for human merge. Computed by the system; never declared.

**Harness**  
The set of constraints that keep agents useful and safe: isolation, approval gates, role boundaries, evidence requirements, least privilege.

**Work Item**  
A unit of work moving through the factory loop. One pull request.

**Loop Count**  
Number of times a work item has returned to Building after fixes.

**Evidence**  
Proof that a stage succeeded: CI result, review comment, test output, diff summary, verification file.

**Verification File**  
`verifications/{pr}.md` on the PR branch. Must contain a **Checked** section and a **Could not verify** section. Missing or incomplete → the item cannot enter review. Adopted from p-stack: say what could NOT be verified, never silently omit.

**Blocker**  
An open reason a work item cannot advance. Types: `verification-missing`, `decision`, `agent-blocked`. Any open blocker holds the item in Building regardless of evidence.

**Decision Card**  
A structured question attached to a work item: 2–4 options, each with its consequence written so a human can decide without reading the diff. Raised by the builder, the reviewer, or the human. Only the human decides. Immutable once decided.

**Approval Gate**  
A point where a human must explicitly approve a high-risk action (e.g. merge). Distinct from a decision card: a card is *during* the build, an approval is *after* green.

**Spec**  
A `##` heading in a tracked markdown file (`docs/`, `PRODUCT.md`). The unit of *what to build*. A PR links to one with a `Spec: path#slug` line in its body.

**Spec Reference**  
The `path/to/file.md#heading-slug` value on a work item. The link between what was asked for and what was built.

**Unbuilt Spec**  
A spec heading no work item has ever referenced. Surfaced explicitly in the Specs view — this is the backlog, for free.

**Rules Ladder**  
p-stack promotion path for a repeated review rule: prose → test assertion → build gate → type. Kiln (v2) detects when the same rule fires 3+ times in 30 days and raises a ladder card.

**Auto-Merge Lane**  
v2. A narrow, per-repo, off-by-default path where PRs meeting every eligibility condition (verification file, CI green, review approved, ≤40 lines, no sensitive path, loop ≤1) merge without a tap. Every lane merge is logged as a system action.

**Merged Out of Band**  
A work item merged on GitHub without Kiln observing green first. Surfaced on the board as-is; never rewritten. GitHub is the source of truth (ADR-006), so this is a visibility signal, not an error.

**Git Connector**  
The adapter between a forge (GitHub first) and Kiln. Read-only. Holds Kiln's only GitHub credential: a fine-grained PAT with no write scope.

**Worktree**  
An isolated git working copy used so agents do not touch main directly.

**Builder**  
Role that writes and revises code. Usually an AI agent. Can raise decision cards; cannot decide them.

**QA / Reviewer**  
Role that reviews quality and requests changes. AI first pass; human on escalation. Can raise decision cards; cannot decide them.

**Human**  
Role that decides cards and merges. Asked questions, not diffs.
