# Metrics

What the factory measures. Every number on the dashboard must be derivable from the event log (ADR-006) — no metric that cannot be traced to loop events.

Physical-factory numbers (OEE, production rate, energy index) are intentionally absent. They describe machines, not loops.

## Core metrics

### Loop count distribution
How many loop-backs items needed before reaching green.

- Report as median and p90, not mean — the tail is the signal
- A rising median across many items points at a systematic cause: unclear tasks, weak builder, or a reviewer that never approves
- One item at loop 8 is an outlier. Twenty items at loop 4 is a pattern.

### Time to green
Wall-clock time from first `building` to first `green`.

- Report median and p90 per repo, not globally — repos differ in CI duration and review cadence
- A long time to green with a low loop count means waiting, not working (CI queue, reviewer idle, or green aging for a human)

### Human intervention rate
Share of items that needed a human to do anything other than merge.

- Lower is better, up to a point. Zero is suspicious — it means nobody looked
- Count interventions per item: a human who re-runs CI or hand-edits a branch is a loop the agents could not close

### Review rejection rate
Share of reviews that requested changes rather than approved.

- Read together with loop count: high rejection + low loop count means the builder fixed it in one pass (healthy friction)
- High rejection + high loop count means the builder and reviewer disagree about the target — a task-spec problem, not a coding problem

## Secondary metrics (v3)

- Green aging: how long items sit in `green` waiting for a human merge
- Merged out of band: count per week — a rising number means the gate is being bypassed
- Scope drift: share of items whose diff exceeded expected scope

## Mock data rules (until real ingestion)

Mock values must be plausible for these metrics and labelled as mock in the UI. A dashboard that shows real-looking factory metrics with no data behind it teaches the wrong instincts.
