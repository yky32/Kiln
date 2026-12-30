# Product

**Status: north star. Wayne confirmed this direction on 31 Dec 2026. Not a claim of what is shipped.**

This is the product Kiln is for. It does not amend an ADR, move the roadmap, or change the design system. What runs today is the thin factory slice in [FACTORY.md](./FACTORY.md). What is phased is [ROADMAP.md](./ROADMAP.md). What is decided is [DECISIONS.md](./DECISIONS.md).

Tagline stays **Code, refined until green.**

## Promise

Kiln is a cloud AI software factory.

A person describes the product in natural language and, when the software must talk to a system that already exists, supplies that system's API spec. Kiln designs the architecture, writes the code for the targets they asked for (web, mobile, desktop), tests it, and hands back something they can preview or download.

Progress is visible the whole way. A human can approve the plan before the first line, send it back, or stop the run. Cost is on the board, not in a surprise invoice.

## What it is not

ChatGPT and Copilot emit fragments. The person still opens the project, installs dependencies, wires the API, and debugs. Cross-platform work and external APIs die in field mismatches and environment errors. Nothing is proven by tests. The result looks finished and crashes on run.

Kiln is not a snippet tool. It is the line that delivers a product you can preview or package, already tested.

## Who it is for

- **Founder / PM.** No engineering team. Hours to a demo they can open in a browser or on a phone.
- **Internal team / integrator.** An existing API that needs a modern web admin, mobile client, or desktop workstation around it.
- **Senior engineer.** The factory does the scaffold and the API wiring. They keep the business logic.

## Three modules

### 1. Visual control

The control room is a glass workshop, not a chat box.

- **Plan before code.** Before the first line, Kiln shows the architecture, the data model, and the task list. The human tunes it, approves it, or sends it back. This is the intake gate. It happens once, before the loop starts.
- **Live build.** Files, commands, errors, and cost stream while the run is in progress.
- **Preview on the target.** Web in the page. Mobile as a QR the person's own iOS or Android phone scans. Desktop as a cloud stream in the browser.

The look of that room is [DESIGN.md](./DESIGN.md). This doc does not restyle it.

### 2. Spec engine

External systems are the hard part. The spec engine is how Kiln stops the platforms from drifting apart.

- Import an OpenAPI / Swagger file or an API document. Kiln reads the operations, the auth, and the shapes.
- **Contract first.** One API contract and one data model, whether the job is a single site or web admin + mobile client + desktop workstation together. Platforms share the contract. They do not invent their own fields.
- **DAG, not one giant prompt.** The job is split into small tasks with a real order, so a long project does not die when the context overflows.

### 3. Owned harness

The harness writes the code and refuses to hand it over while it is red. Design is [SDK.md](./SDK.md). Principles are [HARNESS.md](./HARNESS.md).

- **Self-heal in a sandbox.** Each module compiles, lints, and unit-tests in an isolated workspace. A failure goes back to the model with the log. The module is not done until those checks pass.
- **Route the model.** Fast model for scaffold and boilerplate. Flagship model for hard logic and deep debug. Quality stays up. Cost stays visible.
- **Snapshot every step.** Git snapshot per step. Roll back. Export the source, or a package (`.apk`, `.ipa`, `.exe`, `.dmg`), when that export exists.

## What the human does

Two moments. Not a question in the middle of the build.

1. **Intake, before the loop.** Approve or send back the architecture, the contract, and the task list. This is the plan. It is not a blocker inside `building`.
2. **Verdict, after the loop is green.** Read the decision records, the proof, and the blast radius. Merge is a human act. Green is not permission to merge. See [ROLES.md](./ROLES.md) and [ADR-008](./adr/ADR-008-p-stack-integration.md).

Ambiguity during the build is still not a question. The agent picks, writes a decision record, and proceeds. A wrong pick costs one loop. Stopping to ask costs the factory.

Unit tests passing is not the verdict. Green still means CI at this head, review approved, journey not missing, no blockers, diff in scope. See [LOOP.md](./LOOP.md).

## What is built

Honest scope, so this page is not used as a pitch for shipped features:

- A control room on the web, talking to kiln-core.
- A thin slice: sign in, submit a use case, spawn the owned agent, open a pull request, show the train. See [FACTORY.md](./FACTORY.md).
- An owned agent runtime (kiln-agent). The Claude Agent SDK is a pattern, not a dependency. See [ADR-009](./adr/ADR-009-repo-split.md).
- GitHub as source of truth. Kiln is the event log, the projection, and the gate.

First slice now in progress on the current factory path: optional API spec on intake, and an architecture plan a person approves or sends back before product code. Still not built: full OpenAPI ingest, contract-first multi-target codegen, mobile QR preview, desktop cloud stream, binary export, multi-tenant cloud auth. [ROADMAP.md](./ROADMAP.md) non-goals still hold, including broad auto-merge, full multi-tenant auth, and production deploy orchestration.

## Intended language direction

Wayne set this on 31 Dec 2026. The running factory is still TypeScript: web on Next.js, kiln-core on Bun + Hono, kiln-agent on Node 22. The rewrite below is the intended later direction, not the current code.

| Layer | Core piece | Language | Framework / tools |
|---|---|---|---|
| Visual control UI | Task tree, live logs, HITL approval, live preview | TypeScript | Next.js (React) + Tailwind CSS |
| Control plane | API gateway and planner (`kiln-api` / planner) | Python | FastAPI + Pydantic v2 |
| Execution plane | Agent harness (`kiln-harness` / worker) | Python | Pure Python + ARQ / Redis |
| LLM gateway | Unified model proxy and billing | Python, or an existing tool | LiteLLM Proxy, or FastAPI |
| Sandbox plane | Isolated workshop and packager | Shell / Dockerfile + Go or Python | Docker / MicroVM (Firecracker) |

## What this doc does not change

- ADR-001 through ADR-009, including the ADR-008 rule that the human is the verdict, not a mid-build gate.
- The roadmap phases and their non-goals.
- The design system in [DESIGN.md](./DESIGN.md).
- Repo boundaries in ADR-009: `yky32/kiln` (docs, types, web), `kiln-core`, `kiln-agent`. Current runtimes stay Bun and Node until a later language rewrite. The intended later languages are in the section above.
