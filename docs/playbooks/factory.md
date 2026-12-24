# Factory Playbook (example)

Default playbook every Kiln work item follows.
The Playbook Runner enforces this order. Agents cannot skip stages.

## Stages

### 1. Triage
**Goal:** Understand the request and classify it.

- Read the work item title + description
- Identify type: feature / bug / refactor / docs
- List acceptance criteria (or ask if missing)
- Estimate blast radius (files / services likely touched)

**Must ask human if:**
- Acceptance criteria are ambiguous or missing
- Request conflicts with existing architecture or open decisions

**Evidence required to advance:** triage summary written to the work item.

### 2. Investigate
**Goal:** Gather context before writing code.

- Read relevant existing code and patterns
- Check recent related PRs / decisions
- Confirm which shared libraries or gold-standard services to follow
- Identify tests that must pass

**Must ask human if:**
- Multiple valid approaches exist and the choice has significant trade-offs
- Required context (API keys, external services, design decisions) is missing

**Evidence required:** investigation notes + proposed approach.

### 3. Implement
**Goal:** Make the change on a dedicated branch / worktree.

- Work only inside the assigned worktree
- Follow existing patterns (no new layering unless explicitly approved)
- Keep changes minimal and focused
- Write or update tests alongside code

**Must ask human if:**
- Need to modify shared libraries or public contracts
- Estimated diff size exceeds a configured threshold
- About to introduce a new dependency

**Evidence required:** commits on the worktree branch + local test results.

### 4. Verify
**Goal:** Prove the change works.

- Run the project's test suite (or relevant subset)
- Execute any declared journeys / acceptance checks
- Confirm CI would pass (or run equivalent checks)
- Self-review for obvious issues

**Must ask human if:**
- Tests fail and the agent cannot determine a safe fix
- Verification requires manual steps the agent cannot perform

**Evidence required:** test output / journey artifacts attached to the work item.

### 5. PR / CI
**Goal:** Open a pull request and wait for checks.

- Push the branch
- Open PR with clear title, description, tradeoffs, and verification notes
- Wait for CI results
- Address review comments if any

**Must ask human if:**
- CI fails and root cause is unclear
- Reviewer requests significant redesign

**Evidence required:** open PR URL + CI status.

### 6. Confidence Evaluation
**Goal:** Decide whether to hand off or recommend merge.

The agent (or a dedicated Confidence Evaluator) scores:
- Does the change fully satisfy the acceptance criteria?
- Are all checks green at the current head?
- Are there open questions or unresolved review comments?
- Is the diff within expected blast radius?

**Outcomes:**
- **High confidence** + green checks + no open blockers → eligible for auto-merge lane (if the repo has opted in)
- **Anything else** → handoff to human with a clear reason and summary

Human remains the final merge authority unless the narrow auto-merge lane is explicitly enabled.

## Global Rules

- Never work directly on the default branch
- Never skip a stage
- Prefer asking over guessing when criteria or context are incomplete
- Report stage transitions and evidence via the Reporter
- Respect role boundaries and permission pipeline at every tool call
