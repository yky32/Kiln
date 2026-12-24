# Harness Engineering

A harness keeps agent power useful and safe.

## Principles

### Isolation
- Agents work in worktrees or sandboxes, never directly on main
- Each work item has its own branch
- No shared mutable state between concurrent agents without explicit coordination
- Orchestrator owns thread lifecycle; agents never run outside it

### Approval Gates
- Dangerous or irreversible actions require human `/approve`
- Examples: merge, force push, config change, secret access, deploy to production
- Approval is explicit and logged
- Confidence evaluation can recommend handoff but cannot bypass the gate

### Role Boundaries
- Builder can write
- QA can review
- Only Human can merge or approve high-risk actions
- Roles are enforced in the UI **and** in the Harness SDK runtime

### Evidence Loops
- Progress requires evidence: CI result, review comment, test output, playbook stage completion
- No silent advancement
- Failed evidence sends the item back into the loop
- Structured playbooks define required evidence per stage

### Visibility
- Every action, state change, loop count, cost, and confidence score is visible on the board
- Reporter streams progress in real time
- Humans can see what the agent did and why
- Blockers are surfaced immediately

### Least Privilege
- Agents only receive the tools and access needed for the current task and stage
- No broad credentials by default
- Tokens are scoped and short-lived where possible
- Playbook + permission pipeline jointly limit what is possible at each step

## Implementation

Enforcement lives in the **Kiln Harness SDK** (see `docs/SDK.md`).

- Orchestrator starts and stops threads; Loop Engine never talks to models directly
- Playbook Runner enforces stage order and required evidence
  - Default playbook: `docs/playbooks/factory.md`
  - Project-specific playbooks can extend or override it
- Permission pipeline (hooks → deny → ask → mode → allow → callback) runs on every tool call
- Confidence Evaluator decides handoff vs eligible-for-merge recommendation
- Model routing is controlled inside the SDK
- Isolation (worktree / sandbox) is managed by the SDK
- Session resume allows interrupted loops to continue safely
- Reporter pushes live stage, cost, and evidence to the dashboard

UI boundaries remain for visibility; the SDK is the source of truth for what an agent is actually allowed to do.

## Related

- `docs/SDK.md` — full SDK design
- `docs/playbooks/factory.md` — default factory playbook (stage order, evidence, when to ask human)
