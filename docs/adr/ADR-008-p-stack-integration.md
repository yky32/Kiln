# ADR-008: p-stack integration — verification files, rules ladder, auto-merge lane, spec traceability

**Date:** 2026-12-23  
**Status:** Accepted  
**Context:** Kiln's human gate (ADR-002) sits in tension with p-stack's trust pyramid, which ranks human review as the lowest-leverage layer. Wayne chose to adopt four p-stack mechanisms. This ADR records how each lands in Kiln and where the human gate moves as a result.

## The tension, stated plainly

p-stack (Lauren Tan, @poteto) says: make the environment strong enough that humans do not need to review every PR. Ship 1,000+ PRs/month.

Kiln (ADR-002) says: only a human merges.

Both are right about different things. Human review of *code correctness* is low-leverage — static analysis should catch most of it. Human *judgment on decisions* — which option, which trade-off, whether this is the right build — is irreducible. No gate catches it because it is not a correctness question.

**Kiln's human gate moves from "review every PR" to "decide every decision."** This is the reconciliation.

## 1. Verification file — required before review

A PR without a verification file does not enter `review`. It stays in `building` with `blocker: verification-missing`.

- File path: `verifications/{pr-number}.md` on the PR branch
- Must contain, at minimum: a **Checked** section and a **Could not verify** section (p-stack: say what could NOT be verified, never silently omit)
- Kiln checks presence via the connector (read-only). It does not judge content quality in v1 — the AI reviewer does that.
- Evidence entry: `type: 'diff'`, summary `verification-file present | missing`

Why hard-gate this: the verification file is the artifact that makes every later gate cheaper. Without it, review is the agent guessing what was tested.

## 2. Rules ladder — detect repeated review rules

p-stack ladder: a rule that fires repeatedly should be promoted prose → test assertion → build gate → type.

Kiln detects the "fires repeatedly" signal automatically:

- Every review comment is stored as evidence (`type: 'review'`) with a normalized `ruleKey` (v1: the comment's first sentence, lowercased, punctuation stripped; v2: AI-extracted intent)
- When the same `ruleKey` appears **3+ times** across any PRs in a 30-day window, Kiln emits a **ladder card**: *"This review rule has fired 3 times. Promote it?"* with options: `→ test assertion` / `→ build gate` / `→ type` / `→ dismiss`
- The card is a decision blocker on a synthetic work item (not attached to any PR) so it appears in the same queue as everything else

Why 3: Wayne's existing convention (`base-code-review` §Rules ladder) already uses 3+ firings as the promotion threshold. Kiln automates the counting, not the judgment.

## 3. Auto-merge lane — narrow, explicit, reversible

ADR-002 said "only a human merges." This ADR narrows that, deliberately.

A PR is **auto-merge eligible** only when **all** hold:

| Condition | Why |
|---|---|
| Verification file present with both sections | Evidence exists |
| CI green, no skipped required checks | Static layer passed |
| AI review approved, zero changes requested in final pass | Review layer passed |
| Diff ≤ 40 lines, ≤ 3 files | Small enough to be obviously correct |
| No sensitive path touched (auth, payments, secrets, migration, CI config) | Irreversible-risk areas stay human |
| Loop count ≤ 1 | Did not thrash |

Everything else stays human-gated. Auto-merge is **off by default** per repo (`AUTO_MERGE_ENABLED`), and every auto-merge is logged as `actorRole: 'system'` with `note: 'auto-merge lane'` so the board shows which merges were machine-decided.

ADR-002 is amended, not repealed: *a human merges, except when the environment has already proven the PR is small, verified, and reviewed — in which case the human's prior decision (enabling the lane) is the approval.*

## 4. Spec traceability — the Jira replacement

Work items link to specs. A spec is a markdown section (a `## heading` in any tracked `docs/` or `PRODUCT.md` file).

- Link syntax: PR body contains `Spec: path/to/file.md#heading-slug`
- Kiln parses it on `pr_opened`, stores `specRef` on the work item
- Board gains a **Specs view**: every tracked heading → its work items → their loop state. An empty spec section (no PR ever referenced it) is visible as unbuilt.
- v1: manual `Spec:` line. v2: intake creates the PR with the line pre-filled from the chosen spec.

This is what makes Jira unnecessary: the ticket *is* the spec section, the PR *is* the ticket's execution, and the loop state *is* the ticket's status.

## What this changes in existing docs

- `ROLES.md` — Human "merge when green" gains: "or has enabled the auto-merge lane for eligible PRs"
- `LOOP.md` — new blocker type `verification-missing` holds items in `building`; green evidence list gains "verification file present"
- `DATA_MODEL.md` — `WorkItem.specRef`, `Evidence.ruleKey`, `blockers: Blocker[]` where `Blocker = { type: 'decision' | 'verification-missing' | 'agent-blocked', cardId? }`
- `ARCHITECTURE.md` — new components: Verification Gate, Ladder Detector, Auto-Merge Lane, Spec Index

## What v1 does NOT do

- Auto-merge is not implemented in v1 (connector is read-only). The *eligibility* is computed and shown; the human still taps.
- Rule extraction is string-matching, not AI. Good enough to count; not good enough to trust blindly — which is why the card asks a human.
- Spec parsing is manual-line-based. No semantic matching.
