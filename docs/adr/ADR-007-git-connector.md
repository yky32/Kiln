# ADR-007: Git Connector — observe first, read-only, webhook + reconcile

**Date:** 2026-12-23  
**Status:** Accepted  
**Context:** v1 needs loop state derived from real pull requests (ADR-006). The question is how Kiln touches git at all, and with what credentials. The answer shapes every later version.

## Decision

Kiln connects to git through a **Connector** — one adapter per forge (GitHub first; GitLab / Gitea later) with a narrow, read-only interface. v1 is **observe-only**: Kiln watches, never writes.

```
GitHub ──webhook──▶ Kiln Connector ──events──▶ Loop Engine ──▶ projection ──▶ Board
   ▲                                                       ▲
   └────────────── reconcile (poll every 5 min) ───────────┘
```

## Credentials — the minimum

| Path | Credential | Scope |
|------|-----------|-------|
| Webhook | none | GitHub POSTs to Kiln's public endpoint; signed with a shared `webhook_secret` |
| Reconcile poll | fine-grained PAT | `pull_request: read`, `checks: read`, `contents: read` — **nothing else** |
| Merge | **none in v1** | Kiln's merge button is a deep link to GitHub. The human merges there; the webhook reports it back. |
| Agent push | not Kiln's | Builder agents use their own git credentials. Kiln never holds a write token. |

Kiln cannot merge, cannot push, cannot edit. If its database is wiped, the projection rebuilds from GitHub. If its token leaks, the attacker can read PRs — which are already visible to anyone with repo access.

## Connector interface

```ts
interface GitConnector {
  // Identity
  readonly forge: 'github' | 'gitlab' | 'gitea'

  // Ingestion
  verifyWebhook(headers: Headers, body: Buffer): boolean
  parseWebhook(event: string, payload: unknown): KilnEvent | null

  // Reconciliation
  fetchPullRequest(repo: string, number: number): Promise<PullRequestSnapshot | null>
  fetchCheckRuns(repo: string, sha: string): Promise<CheckRunSnapshot[]>
  fetchReviews(repo: string, number: number): Promise<ReviewSnapshot[]>

  // Health
  rateLimitStatus(): Promise<{ remaining: number; resetAt: string }>
}
```

Everything above the connector (Loop Engine, projection, board) is forge-agnostic. Adding GitLab means implementing this interface, not touching the engine.

## Event mapping (GitHub → Kiln)

| GitHub event | Condition | Kiln transition |
|---|---|---|
| `pull_request.opened` | — | → `building` (loop 0) |
| `pull_request.synchronize` | new commits | → `building` (if was `ci`/`review`, loop +1 with `fixReason` from last failure) |
| `pull_request.review` | `CHANGES_REQUESTED` | → `building`, `fixReason = 'review'` |
| `pull_request.review` | `APPROVED` | review evidence pass |
| `check_run.completed` / `workflow_run.completed` | all pass | → `review` (if review pending) or `green` (if approved) |
| `check_run.completed` | any fail | → `building`, `fixReason = 'ci'` |
| `pull_request.closed` | `merged: true` + was `green` | → `merged` |
| `pull_request.closed` | `merged: true` + was NOT `green` | → `merged_out_of_band` |
| `pull_request.closed` | `merged: false` | → `stopped` |

`green` is computed when: all check runs pass + at least one `APPROVED` review + no open blockers + diff within scope (Kiln-computed).

## Webhook + reconcile, why both

Webhooks are fast but not guaranteed — GitHub retries on failure but can drop or deliver out of order. Polling alone is simple but lags. So:

- **Webhook** drives real-time transitions
- **Reconcile** runs every 5 minutes: for every open PR in watched repos, fetch snapshot and diff against projection. Any mismatch → emit a correction event (append-only, `actorRole: 'system'`, `fixReason: null`) and update projection
- Reconcile is also the **cold-start path**: point Kiln at a repo with 50 open PRs and it builds the board from scratch

## What v1 does NOT do

- No write to git (no merge, no push, no labels, no comments)
- No agent orchestration (agents exist; Kiln only observes their PRs)
- No multi-tenant auth (one user, one set of repos — `GITHUB_REPOS` env)
- No secret management beyond two env vars: `GITHUB_TOKEN` (read PAT) and `GITHUB_WEBHOOK_SECRET`

## Storage

SQLite via a single file for v1. Event log and projection in the same DB. Rationale: one user, one machine, zero ops. Migrating to Postgres later is a connection-string change if we keep the data access behind a repository interface.

## Consequences

- A leaked Kiln token reads PRs. That is the worst case. Acceptable for v1.
- Merge UX has one hop (Kiln → GitHub). Accepted — the hop is the audit trail.
- The connector interface is the seam for every future forge and for the v2 write path (adding `mergePullRequest()` later is an interface extension, not a rewrite).
