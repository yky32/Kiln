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

function reviewerChip(train: ControlTrain): { className: string; label: string } {
  if (!train.reviewerRan) return { className: "station-chip chip-gold", label: "waiting" };
  if (train.reviewVerdict === "changes_requested") return { className: "station-chip chip-red", label: "changes" };
  if (train.reviewVerdict === "approved") return { className: "station-chip chip-green", label: "approved" };
  return { className: "station-chip chip-blue", label: "ran" };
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
}: {
  train: ControlTrain;
  ciStatus?: ControlTrain["ciStatus"];
}) {
  const status = ciStatus ?? train.ciStatus ?? null;
  const examples = train.acceptanceExamples ?? [];
  const notes = retryNotes(train);
  const review = reviewerChip(train);

  return (
    <div className="line-packet" aria-label="Human review">
      <div>
        <div className="panel-label">Request</div>
        {examples.length > 0 ? (
          <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-[var(--ink-muted)]">
            {examples.map((example) => (
              <li key={example}>{example}</li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-xs text-[var(--ink-muted)]">No examples</p>
        )}
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between gap-2">
          <div className="panel-label">CI</div>
          {status ? <span className={CI_CHIP[status]}>{ciLabel(status)}</span> : <span className="station-chip chip-gold">none</span>}
        </div>
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between gap-2">
          <div className="panel-label">AI reviewer</div>
          <span className={review.className}>{review.label}</span>
        </div>
        {notes && <p className="text-sm text-[var(--route-red)]">{notes}</p>}
      </div>

      <div>
        <div className="panel-label">Pull request</div>
        {train.prUrl ? (
          <a href={train.prUrl} target="_blank" rel="noreferrer" className="btn-navy mt-3 inline-flex px-3 py-1.5 text-xs">
            Open pull request
          </a>
        ) : (
          <span className="station-chip chip-gold mt-3">pending</span>
        )}
      </div>
    </div>
  );
}
