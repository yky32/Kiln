# ADR-008: p-stack integration — agents never block, humans decide at the verdict

**Date:** 2026-12-23 (revised same day after reading pstack source)  
**Status:** Accepted  
**Context:** Wayne asked to build Kiln "around p-stack tools." The first draft of this ADR made decision cards a *blocker* — the agent raises a question and holds until a human picks. That contradicts pstack's `principle-never-block-on-the-human` and `worker.md` §7: *"Never call a tool that shows a person a question. Make any choice you can undo, then say what you chose and why."* This revision corrects that and adopts three mechanisms the first draft missed.

## The human's place in pstack — read from source

pstack is not "human as gate." It is **human as verdict**. The exact lines:

| Source | Line |
|---|---|
| `worker.md` §7 | Never call a tool that shows a person a question. Make any choice you can undo, then say what you chose and why. Stop only for a deploy, deleted data, a force-push to a shared branch, or a message to someone outside the run. |
| `playbooks/babysit.md` §10 | Owner approval is a wait. Babysitting never authorizes merging. |
| `playbooks/autopilot-full.md` §5 | Green CI alone never authorizes a merge. |
| `principle-never-block-on-the-human` | Product direction comes from the human. Execution should not block. |

So the model is:

```
Agent:  run → decide → record the decision → run → verify → open PR → WAIT
Human:  read the PR (decisions are written there) → verdict
```

The human appears at **one** point: the verdict. Never mid-execution. Decisions the agent made along the way are *visible in the PR*, and the human's course-correction is a review comment, not an answer to a popup.

**Kiln's job is to make that one point as cheap as possible**: show the human what was decided and why, what was proven and how, and what the blast radius is — so the verdict takes seconds, not minutes.

## 1. Verification — feature map, not a file-presence check

The first draft gated review on "a `verifications/{pr}.md` exists." That is a proxy. pstack's `create-verification-skill` goes further: every feature has a **journey** — a scripted, user-POV sequence that drives the real app and captures evidence.

Kiln adopts the feature map as its spec layer:

```
verify-<app>/features/
  README.md          ← index
  <feature>.md       ← one per user-facing feature
```

Each feature file has four H2s (verbatim from pstack): **Sub-features**, **How to get to it (user POV)**, **Driving it with `<harness>`**, **Gotchas**. The *Driving* section is the journey: numbered steps, each with the exact command and the observable end state.

Kiln indexes feature files, not markdown headings:

- A feature with no journey steps is **unmapped** — the spec exists but nobody can prove it works
- A feature with a journey that has never been run is **unverified**
- A PR that touches a feature's paths and does not re-run its journey is **under-verified** — surfaced, not blocked (see §2)

**Verification evidence** on a work item means: a journey was run at this head, and its artifacts exist. Not "a file is present."

## 2. Decision records — the agent decides, writes it down, keeps going

No blocker. No card waiting for a pick. The agent:

1. Hits an ambiguity
2. **Picks** the option it can best defend
3. Writes a **decision record** into the PR body under `## Tradeoffs`: what it chose, what it rejected, why — *only rejected alternatives a reviewer would otherwise ask about* (pstack `opening-a-pr.md`)
4. Continues

The human reads `## Tradeoffs` at verdict time. Disagreement is a review comment: "pick B instead." That is one loop-back, same as any review change. The loop engine already handles it.

Why this is better than the blocker model, in Kiln's own terms: a blocker freezes the factory on a reversible choice. The decision-record model costs at most one loop if the human disagrees — and zero if they agree, which is the common case. Loop count absorbs the disagreement; the event log records it.

**Kiln's job:** parse `## Tradeoffs` into structured decisions on the work item, and show them on the board so the human can scan "what did the agent decide" across all open PRs without opening each one.

The **option card** survives — as a *display* of a decision record, not a *request*. Four options, one marked chosen, each with its consequence. A human can tap "override → B" which files a review comment. The card is already resolved when the human sees it.

## 3. Playbooks — the work item knows its shape

pstack's playbooks are copied verbatim into the todo list so a skipped step is visible. Kiln adopts the idea: every work item carries a `playbook` and the board shows **which step the loop is at**, so "Feature, step 4 of 8, delegated" is a glanceable fact.

| Playbook | When | Kiln state mapping |
|---|---|---|
| `feature` | new behavior | building (architect → delegate) → ci → review → green |
| `bug-fix` | failing behavior | building (reproduce → fix) → ci → review → green |
| `refactoring` | no behavior change | building → ci → review → green; blast radius is the point |
| `investigation` | no code yet | **no PR** — lives on the board as a note-producing item; never enters the loop |
| `prototype` | settle a fork by running it | building only; PR opened only if the prototype wins |
| `babysit` | PR exists, drive to merge-ready | ci ↔ review (existing item) |
| `shipping` | green stack → merge | green → merged |

Playbook steps are **convention in v1** (the agent reads the playbook; Kiln displays the declared step from the PR body's `## Verification` section). v2 enforces: a `feature` PR cannot reach green without an architect artifact and a verification run on the matching surface.

## 4. Verdict is not merge — and patch-id preserves verdicts

pstack separates **verdict** (a reviewer who did not write the code has proven the patch) from **merge** (a human or owner lands it). Kiln already has this: `green` = verdict, `merged` = landed. This ADR makes the naming explicit on the board.

Borrowed rule: **a rebase that does not change the patch-id keeps its verdict.** Kiln records the patch-id at green time. A later `synchronize` whose patch-id is unchanged does *not* loop-back to building — it re-runs CI only. This stops rebases from inflating loop counts and re-triggering review.

## 5. What the human actually sees

The board answers, per open PR, in this order — so a verdict takes seconds:

1. **What was decided** — `## Tradeoffs` parsed into decision records
2. **What was proven** — which feature journeys ran at this head, pass/fail, artifact links
3. **What could break** — `## Blast Radius`, verbatim
4. **Where it is in the playbook** — "Feature, 4/8"
5. **Who verified** — AI reviewer, and whether it escalated

## What this changes in existing docs

- `LOOP.md` — remove the `decision` blocker type entirely. Blockers are now only `verification-missing` (journey not run on matching surface) and `agent-blocked` (the agent itself gave up — distinct from a decision). Add patch-id rule.
- `DATA_MODEL.md` — `DecisionCard` → `DecisionRecord` (no `status`, no `decidedBy`; a record is a fact about the past). `WorkItem.playbook`, `WorkItem.playbookStep`, `WorkItem.patchId`. `SpecEntry` → `FeatureEntry` with journey steps and last-run.
- `ROLES.md` — Builder "raises a decision card" → "writes a decision record and proceeds." Human "decides cards" → "reviews decision records at verdict; overrides via review comment."
- `ARCHITECTURE.md` — Decision Blocker → Decision Index. Spec Index → Feature Map Index. New: Patch-id Tracker.
- `GLOSSARY.md` — Decision Card → Decision Record. Spec → Feature Map.

## What v1 does NOT do

- Kiln does not run journeys. It reads whether one ran (from the PR's `## Verification` section in v1; from a verification skill's artifact dir in v2).
- Patch-id tracking is computed on `synchronize` only; no retroactive backfill.
- Playbook step is declared, not enforced.
- Auto-merge lane (§3 of the first draft) is deferred to v3. With decision records, the human's verdict load drops enough that the lane's marginal value is not worth its risk yet.
