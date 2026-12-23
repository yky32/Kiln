# Harness Engineering

A harness keeps agent power useful and safe.

## Principles

### Isolation
- Agents work in worktrees or sandboxes, never directly on main
- Each work item has its own branch
- No shared mutable state between concurrent agents without explicit coordination

### Approval Gates
- Dangerous or irreversible actions require human `/approve`
- Examples: merge, force push, config change, secret access, deploy to production
- Approval is explicit and logged

### Role Boundaries
- Builder can write
- QA can review
- Only Human can merge or approve high-risk actions
- Roles are enforced in the UI **and** in the Harness SDK runtime

### Evidence Loops
- Progress requires evidence: CI result, review comment, test output
- No silent advancement
- Failed evidence sends the item back into the loop

### Visibility
- Every action, state change, and loop count is visible on the board
- Humans can see what the agent did and why
- Blockers are surfaced immediately

### Least Privilege
- Agents only receive the tools and access needed for the current task
- No broad credentials by default
- Tokens are scoped and short-lived where possible

## Implementation

Enforcement lives in the **Kiln Harness SDK** (see `docs/SDK.md`).

- Permission pipeline (hooks → deny → ask → mode → allow → callback) runs on every tool call
- Model routing is controlled inside the SDK
- Isolation (worktree) is managed by the SDK
- Session resume allows interrupted loops to continue safely

UI boundaries remain for visibility; the SDK is the source of truth for what an agent is actually allowed to do.
