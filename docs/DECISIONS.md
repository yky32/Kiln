# Decisions

Record of important technical and product decisions.

**ADR-001 – ADR-006** are below. **ADR-007+** live in [`adr/`](./adr/) as individual files.

| ADR | Decision | File |
|-----|----------|------|
| 007 | Git Connector — GitHub → Kiln, read-only, webhook + reconcile | [`adr/ADR-007-git-connector.md`](./adr/ADR-007-git-connector.md) |
| 008 | p-stack integration — agents never block, humans decide at the verdict; feature map, decision records, playbooks, patch-id rule | [`adr/ADR-008-p-stack-integration.md`](./adr/ADR-008-p-stack-integration.md) |
| 009 | Repo split — three repos (kiln / kiln-core / kiln-agent), all TypeScript, types in the design repo; Next.js is web-only. **Amended 2026-12-28:** agent is an owned zero-dependency runtime, not the Claude Agent SDK. **Amended 2026-12-31:** later intended stack is TypeScript UI, Python FastAPI control plane, Python ARQ / Redis harness, LiteLLM Proxy or FastAPI for the model gateway, and Docker / Firecracker for the sandbox. Current runtimes stay Bun and Node until that rewrite. | [`adr/ADR-009-repo-split.md`](./adr/ADR-009-repo-split.md) |

ADR-008 does **not** amend ADR-002. The human remains the only merge authority; the auto-merge lane is deferred to v3. What it changes is *where* the human's attention goes: decisions, proof, and blast radius at verdict time — never a question mid-build.

---

## ADR-001: Next.js for frontend
**Date:** 2026-12-23  
**Status:** Accepted

**Context:** Need a fast way to build a dashboard with server components and API routes.

**Decision:** Use Next.js 15+ (App Router) + TypeScript + Tailwind + shadcn.

**Consequences:** Easy deployment on Vercel. Can start with mock data and grow into real backend.

---

## ADR-002: Human is the only merge authority
**Date:** 2026-12-23  
**Status:** Accepted

**Context:** Agents can write code quickly but must not ship without oversight.

**Decision:** Only the Human role can merge or approve high-risk actions.

**Consequences:** Slower final step, but safer. Aligns with harness principles.  
**Reinforced by ADR-008:** the human remains the only merge authority. What changes is when they are asked — at the verdict, never mid-build. Agents decide on ambiguity and record the decision under `## Tradeoffs`.

---

## ADR-003: Evidence required to reach green
**Date:** 2026-12-23  
**Status:** Accepted

**Context:** Prevent silent or unjustified progress through the loop.

**Decision:** CI green + review approval are required before a work item can reach green. Green is computed from evidence, not marked by any role (see ADR-005).

**Consequences:** More visible quality. Failed evidence sends the item back into the loop.

---

## ADR-004: Start with UI-enforced boundaries
**Date:** 2026-12-23  
**Status:** Accepted

**Context:** Runtime sandboxing and git hooks take longer to build.

**Decision:** Enforce roles and approvals in the UI first. Add runtime enforcement later.

**Consequences:** Faster to demonstrate the concept. Must not treat UI-only as final security.

---

## ADR-005: Five-state loop — `fixing` is not a state
**Date:** 2026-12-23  
**Status:** Accepted  
**Context:** The original loop listed `Agent Fixes` as a state between review and building. It had no entry or exit condition of its own — every path into it immediately went back to Building. A state that cannot be observed or blocked on is not a state.  
**Decision:** Reduce the loop to five states: `building → ci → review → green → merged` (plus `stopped`). Loop-backs return directly to `building` and record a `fixReason` (`ci` or `review`). Loop count already captures that the item went back.  
**Consequences:** Transition table drops from 8 to 7 rows and every state has a real exit condition. The board gains a visible fix reason, so CI failures and review rejections are distinguishable. `green` is explicitly system-computed — no role "marks" green.

---

## ADR-006: GitHub is the source of truth; Kiln is a projection and a gate
**Date:** 2026-12-23  
**Status:** Accepted  
**Context:** A loop tracker has to answer: when GitHub and the Kiln board disagree, which one is right? Without an answer, v1 webhook ingestion has no direction and the board becomes a second, drifting copy of GitHub.  
**Decision:** GitHub (pull requests, check runs, reviews, merges) is the source of truth for *what happened*. Kiln stores an append-only event log and a projection of the loop state derived from GitHub events. Kiln can always be rebuilt from GitHub. Kiln's authority is narrow and explicit: it is a **gate** — it decides whether a merge button in Kiln is enabled, and it records approvals. It does not claim authority over GitHub.  
**Consequences:**  
- A human who merges on GitHub without going through Kiln is detected (`merged_out_of_band`), surfaced on the board, and never silently rewritten. This is the visibility principle, not false authority.  
- Kiln never needs write access to merge. Read-only GitHub tokens are enough for v1. Least privilege falls out of the architecture rather than being bolted on.  
- Loop state is disposable; the event log is not. Losing the projection is a rebuild, not an incident.  
- "Diff is within expected scope" (LOOP.md) is the one evidence type GitHub does not provide. Kiln computes it and stores it as evidence with the PR number, so it stays attributable.
