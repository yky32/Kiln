# Decisions

Record of important technical and product decisions.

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

---

## ADR-003: Evidence required to reach green
**Date:** 2026-12-23  
**Status:** Accepted

**Context:** Prevent silent or unjustified progress through the loop.

**Decision:** CI green + review approval are required before a work item can be marked green.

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
