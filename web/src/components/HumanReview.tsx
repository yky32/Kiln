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
    <div className="line-packet" aria-label="Human review">
      <div>
        <div className="panel-label">Request</div>
        <p className="mt-2 text-sm font-semibold">{train.request}</p>
        <p className="mt-1 text-xs text-[var(--ink-muted)]">
          {train.requestedBy}
          {train.mine ? " · yours" : ""}
          {` · ${train.repo}`}
          {train.prNumber ? ` · #${train.prNumber}` : ""}
        </p>
        {examples.length > 0 && (
          <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-[var(--ink-muted)]">
            {examples.map((example) => (
              <li key={example}>{example}</li>
            ))}
          </ul>
        )}
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between gap-2">
          <div className="panel-label">CI</div>
          {status ? <span className={CI_CHIP[status]}>{ciLabel(status)}</span> : <span className="station-chip chip-gold">not recorded</span>}
        </div>
        <p className="text-sm">{summary ?? "No CI result is recorded on this train yet."}</p>
      </div>

      <div>
        <div className="panel-label">AI reviewer</div>
        <p className="mt-2 text-sm">{reviewerVerdict(train)}</p>
        {notes && (
          <div className="mt-3">
            <div className="panel-label">Retry</div>
            <p className="mt-2 text-sm text-[var(--route-red)]">{notes}</p>
          </div>
        )}
      </div>

      <div>
        <div className="panel-label">Pull request</div>
        {train.prUrl ? (
          <a href={train.prUrl} target="_blank" rel="noreferrer" className="btn-navy mt-3 inline-flex px-3 py-1.5 text-xs">
            Open pull request
          </a>
        ) : (
          <p className="mt-2 text-sm text-[var(--ink-muted)]">Pending. Open it on GitHub when it exists.</p>
        )}
        <p className="mt-2 text-xs text-[var(--ink-muted)]">Merge stays on GitHub.</p>
      </div>
    </div>
  );
}
