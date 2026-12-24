# Kiln Harness SDK

Owned, customizable agent harness SDK for Kiln.

**Goal:** A self-built runtime that powers the Software Factory loop, with full control over model routing, permissions, isolation, and session management. Designed so Kiln's agent layer is not easily replaceable by an external SDK.

Inspired by patterns from Marshal Factory (T3 Code orchestrator + PStack playbooks) and Claude Agent SDK, but fully owned and model-agnostic.

## Why Own It

| Requirement | Why external SDKs fall short |
|-------------|------------------------------|
| Switch LLM providers (Grok, z.ai, local, remote) | Most agent SDKs lock to one vendor |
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
   LLM Providers (Grok, z.ai, local Ollama, others)
```

## Core Concepts

### 1. Orchestrator (never call agents directly)
The SDK owns an orchestration layer. Loop Engine talks only to the Orchestrator. The Orchestrator starts, messages, and stops agent threads (local or sandbox). This enables:
- Parallel jobs without interference
- Clean isolation (each thread gets its own worktree)
- Uniform control regardless of which model is underneath

### 2. Structured Playbooks
Every work item follows a playbook that defines:
- Stage order: triage → investigate → implement → verify → PR / CI → (handoff or merge)
- Required evidence at each stage
- When the agent must ask instead of guess
- Confidence criteria for handoff

Playbooks are versioned and project-specific. The SDK enforces them; agents cannot skip stages.

### 3. Agent Loop
Model decides next action; SDK executes tools and feeds results back until the model stops calling tools or the playbook ends the stage.

### 4. Permission Pipeline (fixed order)
1. Hooks (`PreToolUse` can hard-deny)
2. Deny rules
3. Ask rules
4. Permission mode (`default` / `acceptEdits` / `plan` / `dontAsk` / `bypassPermissions`)
5. Allow rules
6. `canUseTool` callback (final decision)

### 5. Model Router
Central place that chooses which model runs for a given turn or subagent.

Example routing rules (configurable):
- Builder coding → strong remote model (Grok / z.ai)
- Quick classification / summarisation → cheap / local model
- Long context review → large-context model
- Cost / latency budget per role or work item

### 6. Confidence Evaluator
After verification, the agent (or a dedicated evaluator) reports confidence:
- High confidence + green checks + no blockers → eligible for auto-merge lane (v3, opt-in)
- Low confidence, open questions, or policy violation → handoff to human with clear reason

The human always remains the final merge authority unless the repo explicitly opts into the narrow auto-merge lane.

### 7. Reporter
Streams live progress to the Loop Engine / Dashboard:
- Current stage
- Subagents in flight
- Token / cost usage
- Evidence artifacts
- Blockers

Dashboard updates in real time without page reload.

### 8. Hooks
Lifecycle interception points:
- `PreToolUse` — routing decision, audit, block dangerous commands
- `PostToolUse` — log evidence, update loop state
- `UserPromptSubmit` — inject Kiln context (current work item, role, constraints, playbook)
- `Stop` / `SubagentStart` / `SubagentStop`

### 9. Sessions
- Session ID + resume / fork
- Persist enough state to continue an interrupted factory loop
- Subagents get fresh isolated context; only final result returns to parent

### 10. Tools
Built-in: `Read`, `Write`, `Edit`, `Bash`, `Glob`, `Grep`
Kiln-specific: update loop state, record evidence, request human approval, fetch work item context, report confidence

## Integration with Kiln

- SDK is the **only** place agents execute
- Loop Engine calls the Orchestrator; SDK reports back evidence, stage, confidence, and state changes via Reporter
- Role boundaries and approval gates are enforced inside the SDK (not only in the UI)
- Model routing decisions can be influenced by Kiln metadata (role, loop count, cost budget)
- Playbooks are loaded from the project and enforced by the Playbook Runner

## Non-goals (early versions)

- Full MCP compatibility (can be added later)
- Multi-tenant isolation beyond worktree/sandbox
- Broad auto-merge (only narrow, opt-in lane later)

## Next Steps

1. Minimal Agent Loop + Tool execution
2. Permission pipeline skeleton
3. Model Router interface (pluggable providers)
4. Orchestrator + Reporter stubs
5. Playbook Runner (stage enforcement)
6. Session persistence
7. Wire into Kiln Loop Engine
