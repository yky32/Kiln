# Kiln Harness SDK

Owned, customizable agent harness SDK for Kiln.

**Goal:** A self-built runtime that powers the Software Factory loop, with full control over model routing, permissions, isolation, and session management. Designed so Kiln's agent layer is not easily replaceable by an external SDK.

## Pattern Reference Only

The Claude Agent SDK is used **only as a pattern reference** (Agent Loop, permission pipeline order, hooks, sessions, subagents). Kiln does **not** depend on the Claude runtime or Claude models.

Any OpenAI-compatible or custom provider can be plugged in. First supported providers:

- **z.ai** (primary)
- **Grok** (via x-oauth)
- Local (Ollama) and other remote providers later

## Why Own It

| Requirement | Why external SDKs fall short |
|-------------|------------------------------|
| Switch LLM providers (z.ai, Grok, local, remote) | Most agent SDKs lock to one vendor |
| Control routing logic | Need per-role / per-task / cost / latency decisions |
| Deep Kiln integration | Evidence, roles, loop state, approval gates must be first-class |
| Not easily replaceable | Proprietary routing + Kiln-specific tools + session model |
| Hong Kong / regional constraints | Avoid vendor lock-in that may not be available |

## High-level Architecture

```
Kiln Dashboard / Loop Engine
         ↓
   Kiln Harness SDK
   ├─ Orchestrator          ← starts/stops threads, never calls models directly
   ├─ Agent Loop (evaluate → act → observe)
   ├─ Playbook Runner       ← enforces stage order + verification
   ├─ Model Router          ← you control which model runs
   ├─ Permission Pipeline   ← hooks → deny → ask → mode → allow → callback
   ├─ Confidence Evaluator  ← decides handoff vs proceed
   ├─ Reporter              ← streams stage, cost, evidence live
   ├─ Tools Registry
   ├─ Sessions / Resume
   ├─ Subagents (isolated context)
   └─ Isolation (worktree / sandbox)
         ↓
   LLM Providers (z.ai, Grok, local Ollama, others)
```

## Core Concepts

### 1. Orchestrator (never call agents directly)
The SDK owns an orchestration layer. Loop Engine talks only to the Orchestrator.

The Orchestrator:
- Starts, messages, and stops agent threads
- Assigns each thread its own worktree (or cloud sandbox)
- Routes model choice through the Model Router
- Enforces one writer per worktree
- Allows parallel jobs without interference

This is the equivalent of T3 Code's role in Marshal Factory. Direct model calls from the Loop Engine are forbidden.

### 2. Structured Playbooks
Every work item follows a playbook that defines stage order, required evidence, and when the agent must ask instead of guess.

See `docs/playbooks/factory.md` for the default playbook.

The Playbook Runner:
- Loads the playbook for the work item
- Blocks advancement until required evidence is present
- Injects the current stage constraints into the agent context
- Records stage transitions via the Reporter

Agents cannot skip stages. Project-specific playbooks can extend or override the default.

### 3. Agent Loop
Model decides next action; SDK executes tools and feeds results back until the model stops calling tools or the playbook ends the stage.

The loop is provider-agnostic. It only calls the Model Router, which returns a response from whichever provider is selected.

### 4. Permission Pipeline (fixed order)
1. Hooks (`PreToolUse` can hard-deny)
2. Deny rules
3. Ask rules
4. Permission mode (`default` / `acceptEdits` / `plan` / `dontAsk` / `bypassPermissions`)
5. Allow rules
6. `canUseTool` callback (final decision)

### 5. Model Router
Central place that chooses which model runs for a given turn or subagent.

**First providers:**
- z.ai (default for coding tasks)
- Grok (via x-oauth)

Example routing rules (configurable):
- Builder coding → z.ai or Grok
- Quick classification / summarisation → cheaper model or local
- Long context review → large-context model from available providers
- Cost / latency budget per role or work item

### 6. Confidence Evaluator
After the Verify stage, confidence is evaluated:

- Acceptance criteria fully met?
- All checks green at current head?
- Open questions or unresolved comments?
- Diff within expected blast radius?

**Outcomes:**
- High confidence + green + no blockers → eligible for the narrow auto-merge lane (v3, opt-in per repo)
- Otherwise → handoff to human with a clear summary and reason

Human remains the final merge authority unless the repo has explicitly enabled the auto-merge lane.

### 7. Reporter (real-time panel)
Streams live progress to the Loop Engine and Dashboard:

- Current stage
- Subagents in flight
- Token and cost usage (per turn and cumulative)
- Evidence artifacts
- Blockers and open questions
- Confidence score (when available)

Dashboard updates in real time. No manual refresh required.

### 8. Isolation (worktree / sandbox)
- Every work item receives its own git worktree (or cloud sandbox)
- Agents never write directly to the default branch
- Concurrent jobs cannot share mutable state unless explicitly coordinated
- Orchestrator is responsible for creating, cleaning up, and isolating worktrees
- Cloud sandbox support (similar to Modal) is optional but designed in from the start

### 9. Hooks
Lifecycle interception points:
- `PreToolUse` — routing decision, audit, block dangerous commands
- `PostToolUse` — log evidence, update loop state
- `UserPromptSubmit` — inject Kiln context (current work item, role, constraints, playbook stage)
- `Stop` / `SubagentStart` / `SubagentStop`

### 10. Sessions
- Session ID + resume / fork
- Persist enough state to continue an interrupted factory loop
- Subagents get fresh isolated context; only final result returns to parent

### 11. Tools
Built-in: `Read`, `Write`, `Edit`, `Bash`, `Glob`, `Grep`
Kiln-specific: update loop state, record evidence, request human approval, fetch work item context, report confidence, advance playbook stage

## Integration with Kiln

- SDK is the **only** place agents execute
- Loop Engine calls the Orchestrator only
- SDK reports back evidence, stage, confidence, and state changes via Reporter
- Role boundaries and approval gates are enforced inside the SDK
- Model routing decisions can be influenced by Kiln metadata (role, loop count, cost budget)
- Playbooks are loaded from the project (default: `docs/playbooks/factory.md`) and enforced by the Playbook Runner

## Non-goals (early versions)

- Full MCP compatibility (can be added later)
- Multi-tenant isolation beyond worktree/sandbox
- Broad auto-merge (only narrow, opt-in lane later)
- Dependency on Claude Agent SDK runtime

## Next Steps

1. Provider interface + z.ai adapter (first)
2. Grok (x-oauth) adapter
3. Minimal Agent Loop + Tool execution
4. Permission pipeline skeleton
5. Model Router (z.ai / Grok)
6. Orchestrator + worktree isolation
7. Reporter stubs (live stage + cost)
8. Playbook Runner (load + enforce `docs/playbooks/factory.md`)
9. Confidence Evaluator
10. Session persistence
11. Wire into Kiln Loop Engine
