"use client";

import type { ControlTrain } from "@kiln/types";

function ciLabel(status: ControlTrain["ciStatus"]): string {
  if (status === "pass") return "Passed";
  if (status === "fail") return "Failed";
  if (status === "pending") return "Running";
  return "Not recorded";
}

function reviewerLabel(train: ControlTrain): string {
  if (!train.reviewerRan) return "Waiting";
  if (train.reviewVerdict === "changes_requested") return "Changes requested";
  if (train.reviewVerdict === "approved") return "Approved";
  return "Ran";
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

  return (
    <div className="line-packet" aria-label="Human review">
      <div>
        <div className="panel-label">Evidence</div>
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
        <div className="panel-label">CI</div>
        <p className="mt-2 text-sm">{ciLabel(status)}</p>
      </div>

      <div>
        <div className="panel-label">AI reviewer</div>
        <p className="mt-2 text-sm">{reviewerLabel(train)}</p>
        {notes && <p className="mt-2 text-sm text-[var(--route-red)]">{notes}</p>}
      </div>
    </div>
  );
}
