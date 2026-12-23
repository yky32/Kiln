# Kiln Harness SDK

Owned, customizable agent harness SDK for Kiln.

**Goal:** A self-built runtime that powers the Software Factory loop, with full control over model routing, permissions, isolation, and session management. Designed so Kiln's agent layer is not easily replaceable by an external SDK.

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
   ├─ Agent Loop (evaluate → act → observe)
   ├─ Model Router          ← you control which model runs
   ├─ Permission Pipeline   ← hooks → deny → ask → mode → allow → callback
   ├─ Tools Registry
   ├─ Sessions / Resume
   ├─ Subagents (isolated context)
   └─ Isolation (worktree / sandbox)
         ↓
   LLM Providers (Grok, z.ai, local Ollama, others)
```

## Core Concepts (inspired by Claude Agent SDK patterns, fully owned)

### 1. Agent Loop
Model decides next action; SDK executes tools and feeds results back until the model stops calling tools.

### 2. Permission Pipeline (fixed order)
1. Hooks (`PreToolUse` can hard-deny)
2. Deny rules
3. Ask rules
4. Permission mode (`default` / `acceptEdits` / `plan` / `dontAsk` / `bypassPermissions`)
5. Allow rules
6. `canUseTool` callback (final decision)

### 3. Model Router
Central place that chooses which model runs for a given turn or subagent.

Example routing rules (configurable):
- Builder coding → strong remote model (Grok / z.ai)
- Quick classification / summarisation → cheap / local model
- Long context review → large-context model
- Cost / latency budget per role or work item

### 4. Hooks
Lifecycle interception points:
- `PreToolUse` — routing decision, audit, block dangerous commands
- `PostToolUse` — log evidence, update loop state
- `UserPromptSubmit` — inject Kiln context (current work item, role, constraints)
- `Stop` / `SubagentStart` / `SubagentStop`

### 5. Sessions
- Session ID + resume / fork
- Persist enough state to continue an interrupted factory loop
- Subagents get fresh isolated context; only final result returns to parent

### 6. Tools
Built-in: `Read`, `Write`, `Edit`, `Bash`, `Glob`, `Grep`
Kiln-specific: update loop state, record evidence, request human approval, fetch work item context

## Integration with Kiln

- SDK is the **only** place agents execute
- Loop Engine calls the SDK; SDK reports back evidence and state changes
- Role boundaries and approval gates are enforced inside the SDK (not only in the UI)
- Model routing decisions can be influenced by Kiln metadata (role, loop count, cost budget)

## Non-goals (early versions)

- Full MCP compatibility (can be added later)
- Multi-tenant isolation beyond worktree/sandbox
- Auto-merge

## Next Steps

1. Minimal Agent Loop + Tool execution
2. Permission pipeline skeleton
3. Model Router interface (pluggable providers)
4. Session persistence
5. Wire into Kiln Loop Engine
