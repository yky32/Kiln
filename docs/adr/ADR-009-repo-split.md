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

## Decision 2 — All TypeScript

**Amended 2026-12-28.** The original argument for TypeScript was that the Claude Agent SDK exists only in TS and Python, and its `canUseTool` + `hooks` were the only way to get runtime enforcement. That premise no longer holds: **kiln-agent is now an owned runtime with zero npm dependencies**, using a `Provider` interface with z.ai as the first adapter (see `docs/SDK.md`). The Claude Agent SDK is a pattern reference only, not a dependency.

What survives from the original reasoning:

- **Web is already TypeScript.** Dashboard `Board` type, agent `KilnEvent` type, core `WorkItem` type are one definition, imported three ways — not three copies that drift.
- **pstack is TypeScript.** Kiln is built around pstack. Same language means its patterns can be read directly.
- **kiln-core does no ML, no data science.** It is HTTP + git + a state machine. Bun runs this well and `bun build --compile` produces a single binary; `bun:sqlite` is built in.
- **kiln-agent is plain TypeScript on Node 22** (`--experimental-strip-types`). No SDK, no runtime dependency.

### Why the agent stopped depending on the Claude Agent SDK

1. **Regional availability.** Claude is not available in Hong Kong. A runtime that depends on it cannot run where its owner lives.
2. **The permission pipeline is fixed in the SDK.** ADR-ROLES needs role-level policy (QA cannot write) evaluated before mode. The SDK's order — hooks → deny → ask → mode → allow → `canUseTool` — has no slot for that. Owning the loop means owning the order.
3. **Model routing is the point.** Kiln's router picks per role (z.ai for coding, Grok via x-oauth later). A vendor SDK that routes to one vendor defeats the purpose.

What Kiln keeps from the SDK — as pattern, not code: the agent loop shape (model decides, SDK executes), the permission evaluation order, `PreToolUse`/`PostToolUse` hooks, session resume, and subagent context isolation. `docs/SDK.md` is the design; `kiln-agent/src/core/loop.ts` is the implementation.

**Amended 2026-12-31.** Wayne revised the intended language direction. The running code is unchanged: web stays TypeScript / Next.js / Tailwind; kiln-core stays Bun + Hono; kiln-agent stays Node 22 TypeScript. The later intended stack is:

| Layer | Core piece | Language | Framework / tools |
|---|---|---|---|
| Visual control UI | Task tree, live logs, HITL approval, live preview | TypeScript | Next.js (React) + Tailwind CSS |
| Control plane | API gateway and planner (`kiln-api` / planner) | Python | FastAPI + Pydantic v2 |
| Execution plane | Agent harness (`kiln-harness` / worker) | Python | Pure Python + ARQ / Redis |
| LLM gateway | Unified model proxy and billing | Python, or an existing tool | LiteLLM Proxy, or FastAPI |
| Sandbox plane | Isolated workshop and packager | Shell / Dockerfile + Go or Python | Docker / MicroVM (Firecracker) |

That rewrite is not this ADR's current runtime. Until it lands, the TypeScript split above is what runs.

The 2026-12-28 note that "Python is no longer under consideration for any layer" is superseded as a future direction. It still describes the code that exists today.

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
│  Bun + Hono, bun:sqlite      │  │  Owned runtime (TS, Node 22) │
│  LoopEngine · GitConnector   │  │  zero npm dependencies       │
│  reconcile cron · webhooks   │◄─┤  Provider interface → z.ai   │
│  git ops (patch-id)          │  │  tools · loop · sessions     │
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

- core never imports agent. core **spawns** agent as a process.
- agent calls core's HTTP API to read the use case, report stage events, and post evidence. It holds no GitHub credential beyond what core grants per task (`KILN_AGENT_SECRET`).
- Permission evaluation (hooks → deny → ask → role → mode → allow → callback) lives **inside** kiln-agent. The role layer is why the SDK is owned — see Decision 2.
- web calls core's HTTP API. Web holds no credential.

## Consequences

- **PR #6's connector code does not merge as-is.** It is ported: engine, connector, store logic move to `kiln-core` as Hono routes; `store.ts` moves from `better-sqlite3` to `bun:sqlite`; types move to `packages/types`. Logic unchanged.
- **Three CI pipelines** (web, core, agent). Core and agent are simple: typecheck + test + build.
- **Version skew is possible.** Agent pins a types commit. A breaking types change is a major bump and an explicit agent update. Acceptable: contract changes are rare and deliberate.
- **Two runtimes, one language.** core on Bun, agent on Node 22. The split is deliberate: agent runs where the Provider adapters are proven (Node), core runs where `bun:sqlite` and single-binary compile matter. Both are TypeScript; `@kiln/types` is shared unchanged.
- **Zero-dependency agent is a feature.** `kiln-agent/package.json` has `dependencies: {}`. Every harness rule — loop, permission order, hooks, sessions — is code in this repo, not a vendor's. Replacing it means rewriting, not swapping a package.
- **ARCHITECTURE.md** is updated to name the runtime (Bun) and the repo boundaries. The component list is unchanged.

## What this does not decide

- Database beyond SQLite. Postgres when core outgrows a single host, behind the same store interface.
- Where kiln-agent's prompts live (in-repo vs. a separate skill repo). v2 question.
- Whether web ever needs server-side rendering of core data. Today it is a pure client of the API.
