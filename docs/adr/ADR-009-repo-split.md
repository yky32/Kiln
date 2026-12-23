# ADR-009: Repo split — three repos, shared types in the design repo, all TypeScript

**Date:** 2026-12-23  
**Status:** Accepted  
**Context:** The Git Connector (PR #6, closed by author) put kiln-core inside `web/src/app/api/` as Next.js route handlers. Wayne rejected that: "the product is definitely not Next.js as backend." He then asked for SDK options for harness engineering, and for the repo layout not to be assumed. This ADR records three linked decisions: language, repo boundaries, and why Next.js is out.

## Decision 1 — Next.js is not the backend

Four structural reasons, each sufficient alone:

| Problem | Why it kills Next.js route handlers for kiln-core |
|---|---|
| **SQLite + Vercel** | Vercel's filesystem is ephemeral. Every deploy wipes `kiln.db`. The event log is Kiln's one non-rebuildable artifact (ADR-006); putting it on a filesystem that disappears is self-destruction. |
| **No long-lived process** | kiln-core needs a persistent process for the reconcile loop (5-min cron) and, in v2, the agent spawner (holds sessions, heartbeats, monitors progress). Serverless functions cannot do the third one. You end up with a daemon anyway. |
| **`git patch-id` needs git** | ADR-008 §4 requires `git patch-id` on the PR diff. That needs a git binary and a checkout. Doing it inside a Next.js route handler is a hack: spawn git, manage paths, no git in serverless. |
| **"Convenient" is not "designed"** | Next.js API routes were used because the dashboard was already there. kiln-core is now 7 files, 3 routes, a state machine, and a database. That is a service, not a sidecar. |

Next.js stays for **web only**. Web is a client of kiln-core's HTTP API.

## Decision 2 — All TypeScript, because the agent SDK forces it and nothing else argues otherwise

**The Claude Agent SDK exists only in TypeScript and Python.** Verified against source (`anthropics/claude-agent-sdk-typescript` v0.3.357, `claude-agent-sdk-python` v0.2.204). No Go, no Kotlin/Java.

This matters more than I first judged. Reading the SDK source, it has the **runtime primitives for every HARNESS.md principle**:

| HARNESS.md principle | SDK primitive | Hits in source |
|---|---|---|
| Approval gates | `canUseTool` — Kiln's state machine decides, per tool call, whether the agent may proceed | 27 |
| Isolation | `sandbox` | 29 |
| Least privilege | `allowedTools` / `disallowedTools` / `permissionMode` | 7 / 6 / 5 |
| Role boundaries | `subagents` — builder and reviewer are different agent configs | 24 |
| Evidence loops | `hooks: PreToolUse / PostToolUse` — every tool call emits an event Kiln receives | 11 / 4 |
| Visibility | `maxTurns` (maps to loop count), `maxBudgetUsd`, `forkSession` | 2 / 2 / 14 |

`canUseTool` is the one that changes the picture. ADR-004 said "v1 UI-enforced, v2 runtime enforcement." `canUseTool` **is** v2's runtime enforcement — kiln-core's approval gate hooks directly into the agent's execution loop. Shell-out-to-CLI cannot do this; the CLI has no seam for an external orchestrator.

So: the **agent** must be TS or Python. Given that:

- **Web is already TypeScript.** Dashboard `Board` type, agent `KilnEvent` type, core `WorkItem` type are one definition, imported three ways — not three copies that drift.
- **pstack is TypeScript.** Kiln is built around pstack. Same language means its primitives can be imported, not ported.
- **kiln-core does no ML, no data science.** It is HTTP + git + a state machine. Bun runs this faster than Python and `bun build --compile` produces a single binary; `bun:sqlite` is built in.
- **Go and Kotlin are out** unless the agent gives up `canUseTool` and hooks — which means giving up v2 runtime enforcement.

Python is a defensible second choice only if v3 wants the agent to share a process with Hermes. Nothing in v1–v2 needs that.

## Decision 3 — Three repos, not a monorepo

Monorepo's real argument was "shared types need one repo." That is false: TS shares types across repos via npm (GitHub Packages) or git dependencies. **Shared types do not require shared history.**

The actual decider is **deploy lifecycle and change frequency**:

| Component | Deploys to | Change frequency | Consumer |
|---|---|---|---|
| web | Vercel | medium — UI iteration | you, reading the board |
| core | Mac mini / VPS | medium — state machine | daemon |
| agent | Mac mini, same host as core | **high** — prompts, tools, hooks tuned daily | core spawns it |
| types | git ref (npm later) | low — contract changes are ADRs first | all three |

Agent changes most. If agent and core share a repo, every prompt tweak redeploys core. Separate repos let agent iterate alone. Web is already independently deployed. So three repos:

```
┌─────────────────────────────────────────────────────────┐
│  yky32/kiln                  (existing)                  │
│  • docs/ + docs/adr/         design source of truth      │
│  • packages/types/           @kiln/types                 │
│  • web/                      Next.js dashboard → Vercel  │
└──────────────────────────────┬──────────────────────────┘
                               │  "github:yky32/kiln#main"
                               │  (git dependency to start; GitHub Packages when a 3rd consumer exists)
               ┌───────────────┴───────────────┐
               ▼                               ▼
┌──────────────────────────────┐  ┌──────────────────────────────┐
│  yky32/kiln-core             │  │  yky32/kiln-agent            │
│  Bun + Hono, bun:sqlite      │  │  Claude Agent SDK (TS)       │
│  LoopEngine · GitConnector   │  │  builder · reviewer          │
│  reconcile cron · webhooks   │◄─┤  canUseTool → core HTTP      │
│  git ops (patch-id)          │  │  hooks → core evidence API   │
│  → Mac mini                  │  │  → Mac mini (same host)      │
└──────────────────────────────┘  └──────────────────────────────┘
```

**Why types stays in the design repo:** types are the design, compiled. `DATA_MODEL.md` changes and `types/index.ts` changes belong in the same PR as the ADR that motivated them. Design and contract do not separate.

**Why not a fourth repo for types:** low change frequency, and every change should be a design decision — ADR first. Sitting next to `docs/`, one PR covers ADR + type + data model and is reviewed once.

**What monorepo would have bought, and why it does not apply:** atomic cross-package commits, one CI, no publish step. Those are large-team problems. One person opens two PRs when needed; `npm publish` is one line; web already has its own CI and two more simple pipelines are not a burden.

## Direction of dependency

```
agent ──HTTP──▶ core ──▶ GitHub (read-only)
  │                │
  └── import ──────┴──▶ @kiln/types
web ──HTTP──▶ core
  └── import ────────▶ @kiln/types
```

- core never imports agent. core **spawns** agent as a process (v2).
- agent calls core's HTTP API for approval decisions (`canUseTool`) and to post evidence (hooks). Agent holds no GitHub credential beyond what core grants per task.
- web calls core's HTTP API. Web holds no credential.

## Consequences

- **PR #6's connector code does not merge as-is.** It is ported: engine, connector, store logic move to `kiln-core` as Hono routes; `store.ts` moves from `better-sqlite3` to `bun:sqlite`; types move to `packages/types`. Logic unchanged.
- **Three CI pipelines** (web, core, agent). Core and agent are simple: typecheck + test + build.
- **Version skew is possible.** Agent pins a types commit. A breaking types change is a major bump and an explicit agent update. Acceptable: contract changes are rare and deliberate.
- **Bun runtime risk.** The Claude Agent SDK targets Node; it runs under Bun's compat layer but is less proven there. Fallback: agent runs on Node + tsx, core stays Bun. This does not affect the repo split.
- **ARCHITECTURE.md** is updated to name the runtime (Bun) and the repo boundaries. The component list is unchanged.

## What this does not decide

- Database beyond SQLite. Postgres when core outgrows a single host, behind the same store interface.
- Where kiln-agent's prompts live (in-repo vs. a separate skill repo). v2 question.
- Whether web ever needs server-side rendering of core data. Today it is a pure client of the API.
