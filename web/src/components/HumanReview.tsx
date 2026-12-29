"use client";

import type { ControlTrain } from "@kiln/types";

const CI_CHIP: Record<"pass" | "fail" | "pending", string> = {
  pass: "station-chip chip-green",
  fail: "station-chip chip-red",
  pending: "station-chip chip-gold",
};

function ciLabel(status: ControlTrain["ciStatus"]): string {
  if (status === "pass") return "passed";
  if (status === "fail") return "failed";
  if (status === "pending") return "running";
  return "not recorded";
}

function reviewerVerdict(train: ControlTrain): string {
  if (!train.reviewerRan) return "The AI reviewer has not recorded a verdict.";
  const verdict =
    train.reviewVerdict === "changes_requested"
      ? "requested changes"
      : train.reviewVerdict === "approved"
        ? "approved"
        : "ran";
  return train.reviewSummary ? `AI reviewer ${verdict}: ${train.reviewSummary}` : `AI reviewer ${verdict}`;
}

function retryNotes(train: ControlTrain): string | null {
  const count = train.loopCount ?? 0;
  const limit = train.loopLimit ?? 3;
  const atLimit = train.stage === "loop_limit" || (train.held && count >= limit && train.workItemStatus === "building");
  const parts: string[] = [];
  if (count > 0 || atLimit) {
    parts.push(atLimit ? `Loop ${count} of ${limit} · a person must act` : `Loop ${count} of ${limit}`);
  }
  if (train.lastFixReason) {
    parts.push(`Retried after ${train.lastFixReason === "ci" ? "CI" : "review"}`);
  }
  if (train.failureNotes) parts.push(train.failureNotes);
  if (train.error && !parts.includes(train.error)) parts.push(train.error);
  return parts.length ? parts.join(" · ") : null;
}

export function HumanReview({
  train,
  ciStatus,
  ciSummary,
}: {
  train: ControlTrain;
  ciStatus?: ControlTrain["ciStatus"];
  ciSummary?: string | null;
}) {
  const status = ciStatus ?? train.ciStatus ?? null;
  const summary = ciSummary ?? train.ciSummary ?? null;
  const examples = train.acceptanceExamples ?? [];
  const notes = retryNotes(train);

  return (
    <section className="panel waiting-panel p-5 sm:p-6" aria-label="Human review">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="panel-label">Human review</div>
          <h2 className="mt-1 text-xl font-semibold tracking-tight">This train is waiting on you</h2>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            Review the request and the evidence, then merge on GitHub. Kiln never merges.
          </p>
        </div>
        {train.prUrl ? (
          <a href={train.prUrl} target="_blank" rel="noreferrer" className="btn-navy shrink-0 px-3 py-1.5 text-center text-xs">
            Open pull request
          </a>
        ) : (
          <span className="shrink-0 text-xs text-[var(--ink-muted)]">Pull request pending</span>
        )}
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <div>
          <div className="panel-label">Request</div>
          <p className="mt-3 text-sm font-semibold">{train.request}</p>
          <p className="mt-1 text-xs text-[var(--ink-muted)]">
            {train.requestedBy}
            {train.mine ? " · yours" : ""}
            {` · ${train.repo}`}
            {train.prNumber ? ` · #${train.prNumber}` : ""}
          </p>
          {examples.length > 0 && (
            <ul className="mt-3 list-disc space-y-1 pl-5 text-sm">
              {examples.map((example) => (
                <li key={example}>{example}</li>
              ))}
            </ul>
          )}
        </div>

        <div>
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="panel-label">CI</div>
            {status ? <span className={CI_CHIP[status]}>{ciLabel(status)}</span> : <span className="station-chip chip-gold">not recorded</span>}
          </div>
          <p className="text-sm">{summary ?? "No CI result is recorded on this train yet."}</p>
        </div>

        <div>
          <div className="panel-label">AI reviewer</div>
          <p className="mt-3 text-sm">{reviewerVerdict(train)}</p>
          {notes && (
            <div className="mt-4">
              <div className="panel-label">Retry</div>
              <p className="mt-2 text-sm">{notes}</p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
