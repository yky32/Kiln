"use client";

import type { ControlTrain } from "@kiln/types";

function ciWord(status: ControlTrain["ciStatus"]): string {
  if (status === "pass") return "Passed";
  if (status === "fail") return "Failed";
  if (status === "pending") return "Running";
  return "Not recorded";
}

function reviewerWord(train: ControlTrain): string {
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

export function HumanReview({ train }: { train: ControlTrain }) {
  const examples = train.acceptanceExamples ?? [];
  const request = examples[0] ?? train.request;
  const notes = retryNotes(train);

  return (
    <div className="quiet-evidence" aria-label="Train evidence">
      <div>
        <div className="panel-label">Request</div>
        <p className="quiet-evidence-value">{request}</p>
      </div>
      <div>
        <div className="panel-label">CI</div>
        <p className="quiet-evidence-value">{ciWord(train.ciStatus)}</p>
      </div>
      <div>
        <div className="panel-label">AI reviewer</div>
        <p className="quiet-evidence-value">{reviewerWord(train)}</p>
      </div>
      {notes ? <p className="quiet-evidence-notes">{notes}</p> : null}
    </div>
  );
}
