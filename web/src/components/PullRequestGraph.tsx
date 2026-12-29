"use client";

import type { CheckVerdict, PullRequestGraph as PullRequestGraphBody } from "@kiln/types";

const CHECK_CHIP: Record<CheckVerdict, string> = {
  pass: "station-chip chip-green",
  fail: "station-chip chip-red",
  pending: "station-chip chip-gold",
  none: "station-chip chip-blue",
};

const REVIEW_LABEL: Record<PullRequestGraphBody["pullRequest"]["reviewState"], string> = {
  approved: "approved",
  changes_requested: "changes requested",
  none: "no review yet",
};

function reviewChip(state: PullRequestGraphBody["reviews"][number]["state"]): string {
  if (state === "approved") return "station-chip chip-green";
  if (state === "changes_requested") return "station-chip chip-red";
  if (state === "commented") return "station-chip chip-blue";
  return "station-chip chip-gold";
}

export function PullRequestGraph({
  graph,
  error,
  loading,
  mock = false,
  reviewerNote = null,
}: {
  graph: PullRequestGraphBody | null;
  error: string | null;
  loading: boolean;
  mock?: boolean;
  reviewerNote?: string | null;
}) {
  if (loading && !graph) {
    return (
      <section className="panel p-5 sm:p-6">
        <div className="panel-label">Pull request</div>
        <p className="mt-3 text-sm text-[var(--ink-muted)]">Loading the pull request graph from GitHub.</p>
      </section>
    );
  }

  if (error && !graph) {
    return (
      <section className="panel border-[var(--route-red)] p-5 sm:p-6">
        <div className="panel-label">Pull request</div>
        <p className="mt-3 text-sm text-[var(--route-red)]">Pull request graph unavailable: {error}</p>
      </section>
    );
  }

  if (!graph) return null;

  const pr = graph.pullRequest;
  const reviewState = pr.reviewState;

  return (
    <section className={`panel p-5 sm:p-6 ${mock ? "mock-banner" : ""}`} aria-label="Pull request graph">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="panel-label">{mock ? "Mock pull request graph" : "Pull request graph"}</div>
          <h2 className="mt-1 text-xl font-semibold tracking-tight">
            {pr.repo}#{pr.number}
          </h2>
          <p className="mt-1 text-sm">{pr.title}</p>
          <p className="mt-1 text-xs text-[var(--ink-muted)]">
            {pr.author} · {pr.branch} · {pr.state}
            {pr.merged ? " · merged on GitHub" : ""}
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-stretch gap-2 sm:items-end">
          <a href={pr.htmlUrl} target="_blank" rel="noreferrer" className="btn-navy px-3 py-1.5 text-center text-xs">
            Open pull request
          </a>
          <p className="text-xs text-[var(--ink-muted)]">Merge stays on GitHub.</p>
        </div>
      </div>

      {mock && (
        <p className="mt-3 text-sm text-[var(--ink-muted)]">
          This graph is sample data. kiln-core is unavailable, so it is labelled mock and is not live GitHub data.
        </p>
      )}

      {error && <p className="mt-3 text-sm text-[var(--route-red)]">{error}</p>}

      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <div>
          <div className="panel-label">Commits</div>
          {graph.commits.length === 0 ? (
            <p className="mt-3 text-sm text-[var(--ink-muted)]">No commits on this pull request.</p>
          ) : (
            <ol className="pr-graph mt-3">
              {graph.commits.map((commit, index) => (
                <li key={commit.sha} className="pr-graph-node">
                  <span className={`station-dot${index === graph.commits.length - 1 ? " current" : " done"}`} />
                  <div className="min-w-0">
                    <a href={commit.htmlUrl} target="_blank" rel="noreferrer" className="text-sm font-semibold hover:text-[var(--route-blue)]">
                      {commit.shortSha}
                    </a>
                    <div className="text-sm">{commit.message}</div>
                    <div className="text-xs text-[var(--ink-muted)]">{commit.author}</div>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </div>

        <div>
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="panel-label">Checks</div>
            <span className={CHECK_CHIP[pr.checksState]}>{pr.checksState}</span>
          </div>
          {graph.checks.length === 0 ? (
            <p className="text-sm text-[var(--ink-muted)]">No checks on the head commit.</p>
          ) : (
            <ol className="pr-graph">
              {graph.checks.map((check) => (
                <li key={check.name} className="pr-graph-node">
                  <span
                    className={`station-dot${check.state === "pass" ? " done" : ""}${check.state === "fail" ? " failed" : ""}${check.state === "pending" ? " current" : ""}`}
                  />
                  <div className="min-w-0">
                    {check.htmlUrl ? (
                      <a href={check.htmlUrl} target="_blank" rel="noreferrer" className="text-sm font-semibold hover:text-[var(--route-blue)]">
                        {check.name}
                      </a>
                    ) : (
                      <div className="text-sm font-semibold">{check.name}</div>
                    )}
                    <div className="mt-1">
                      <span className={CHECK_CHIP[check.state]}>{check.conclusion ?? check.status}</span>
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </div>

        <div>
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="panel-label">Review</div>
            <span className={reviewState === "approved" ? "station-chip chip-green" : reviewState === "changes_requested" ? "station-chip chip-red" : "station-chip chip-gold"}>
              {REVIEW_LABEL[reviewState]}
            </span>
          </div>
          {reviewerNote && <p className="mb-3 text-sm text-[var(--ink-muted)]">{reviewerNote}</p>}
          {graph.reviews.length === 0 ? (
            <p className="text-sm text-[var(--ink-muted)]">
              {reviewerNote ? "GitHub has no review yet. A person reviews and merges on GitHub." : "No reviews yet. A person reviews and merges on GitHub."}
            </p>
          ) : (
            <ol className="pr-graph">
              {graph.reviews.map((review) => (
                <li key={review.id} className="pr-graph-node">
                  <span
                    className={`station-dot${review.state === "approved" ? " done" : ""}${review.state === "changes_requested" ? " failed" : ""}${review.state !== "approved" && review.state !== "changes_requested" ? " current" : ""}`}
                  />
                  <div className="min-w-0">
                    <div className="text-sm font-semibold">{review.reviewer}</div>
                    <div className="mt-1">
                      <span className={reviewChip(review.state)}>{review.state.replace(/_/g, " ")}</span>
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>
    </section>
  );
}
