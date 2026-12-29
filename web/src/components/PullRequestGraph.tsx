"use client";

import type { CheckVerdict, PullRequestGraph as PullRequestGraphBody } from "@kiln/types";

const CHECK_TONE: Record<CheckVerdict, string> = {
  pass: "text-[var(--route-green)]",
  fail: "text-[var(--route-red)]",
  pending: "text-[var(--route-gold)]",
  none: "text-[var(--route-blue)]",
};

function reviewTone(state: PullRequestGraphBody["reviews"][number]["state"]): string {
  if (state === "approved") return "text-[var(--route-green)]";
  if (state === "changes_requested") return "text-[var(--route-red)]";
  if (state === "commented") return "text-[var(--route-blue)]";
  return "text-[var(--route-gold)]";
}

export function PullRequestGraph({
  graph,
  error,
  loading,
  mock = false,
}: {
  graph: PullRequestGraphBody | null;
  error: string | null;
  loading: boolean;
  mock?: boolean;
}) {
  if (loading && !graph) {
    return (
      <section className="panel setup-panel">
        <div className="panel-label">Pull request</div>
        <p className="mt-3 text-sm text-[var(--ink-muted)]">Loading…</p>
      </section>
    );
  }

  if (error && !graph) {
    return (
      <section className="panel setup-panel border-[var(--route-red)]">
        <div className="panel-label">Pull request</div>
        <p className="mt-3 text-sm text-[var(--route-red)]">Pull request graph unavailable: {error}</p>
      </section>
    );
  }

  if (!graph) return null;

  const pr = graph.pullRequest;

  return (
    <section className={`panel setup-panel ${mock ? "mock-banner" : ""}`} aria-label="Pull request graph">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="panel-label">Pull request</div>
          <h2 className="mt-1 text-xl font-semibold tracking-tight">
            {pr.repo}#{pr.number}
          </h2>
          <p className="mt-1 text-xs text-[var(--ink-muted)]">
            {pr.branch} · {pr.state}
            {pr.merged ? " · merged" : ""}
          </p>
        </div>
      </div>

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
          <div className="panel-label mb-3">Checks</div>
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
                      <span className={`text-xs font-semibold ${CHECK_TONE[check.state]}`}>{check.conclusion ?? check.status}</span>
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </div>

        <div>
          <div className="panel-label mb-3">Review</div>
          {graph.reviews.length === 0 ? (
            <p className="text-sm text-[var(--ink-muted)]">No reviews yet</p>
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
                      <span className={`text-xs font-semibold ${reviewTone(review.state)}`}>{review.state.replace(/_/g, " ")}</span>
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
