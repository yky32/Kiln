# Glossary

**Factory Loop**  
The visible cycle a work item moves through: Building → CI → Review → Fixes → Green → Human Merge.

**Green**  
The state where CI has passed and review has approved. Ready for human merge.

**Harness**  
The set of constraints that keep agents useful and safe: isolation, approval gates, role boundaries, evidence requirements, least privilege.

**Work Item**  
A unit of work moving through the factory loop (usually a feature or fix).

**Loop Count**  
Number of times a work item has returned to Building after fixes.

**Evidence**  
Proof that a stage succeeded (CI result, review comment, test output, diff summary).

**Approval Gate**  
A point where a human must explicitly approve a high-risk action (e.g. merge).

**Worktree**  
An isolated git working copy used so agents do not touch main directly.

**Builder**  
Role that writes and revises code. Usually an AI agent.

**QA / Reviewer**  
Role that reviews quality and requests changes.

**Human**  
Role that can merge and approve high-risk actions.
