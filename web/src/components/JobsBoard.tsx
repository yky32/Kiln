"use client";

import type { ControlTrain } from "@kiln/types";
import { JOB_STAGES, jobShortId, jobStage, jobStatusWord } from "../lib/factory";

function dotClass(stage: (typeof JOB_STAGES)[number]): string {
  if (stage === "Queued") return "is-queued";
  if (stage === "Implementing") return "is-implementing";
  if (stage === "Verifying") return "is-verifying";
  if (stage === "PR · CI") return "is-pr";
  if (stage === "Needs you") return "is-needs";
  return "is-green";
}

export function JobsBoard({
  trains,
  openId,
  onOpen,
}: {
  trains: ControlTrain[];
  openId?: string | null;
  onOpen: (id: string) => void;
}) {
  return (
    <div className="jobs-board">
      {JOB_STAGES.map((stage) => {
        const items = trains.filter((train) => jobStage(train) === stage);
        return (
          <section key={stage} className="jobs-column">
            <div className="jobs-column-head">
              <h2>
                <span className={`jobs-column-dot ${dotClass(stage)}`} />
                {stage}
              </h2>
              <span>{items.length}</span>
            </div>
            {items.length === 0 ? (
              <p className="quiet-lead-meta">No jobs</p>
            ) : (
              <ul className="jobs-list">
                {items.map((train) => (
                  <li key={train.id}>
                    <button
                      type="button"
                      className={`jobs-card${openId === train.id ? " is-open" : ""}`}
                      onClick={() => onOpen(train.id)}
                    >
                      <span className="jobs-card-id">{jobShortId(train)}</span>
                      <span className="jobs-card-title">{train.request}</span>
                      <span className="quiet-lead-meta">{train.repo}</span>
                      <span className="jobs-card-foot">
                        <span>{jobStatusWord(train)}</span>
                        {train.prNumber != null ? <span>#{train.prNumber}</span> : null}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}
