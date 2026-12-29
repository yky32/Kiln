"use client";

import type { ControlTrain } from "@kiln/types";
import { JOB_STAGES, jobStage } from "../lib/factory";

function statusWord(train: ControlTrain): string {
  if (train.waitingOnYou) return "Waiting on you";
  if (train.humanQuestion) return "Question";
  if (train.holdReasons.includes("check_failed")) return "Check failed";
  if (train.held) return "Held";
  if (train.motion === "moving") return "Moving";
  if (train.status === "queued") return "Queued";
  return train.stage.replace(/_/g, " ");
}

export function JobsBoard({
  trains,
  onOpen,
}: {
  trains: ControlTrain[];
  onOpen: (id: string) => void;
}) {
  return (
    <div className="jobs-board">
      {JOB_STAGES.map((stage) => {
        const items = trains.filter((train) => jobStage(train) === stage);
        return (
          <section key={stage} className="jobs-column">
            <div className="jobs-column-head">
              <h2 className="quiet-factory-name">{stage}</h2>
              <span className="quiet-factory-count">{items.length}</span>
            </div>
            {items.length === 0 ? (
              <p className="quiet-lead-meta">No trains</p>
            ) : (
              <ul className="jobs-list">
                {items.map((train) => (
                  <li key={train.id}>
                    <button type="button" className="jobs-card" onClick={() => onOpen(train.id)}>
                      <span className="jobs-card-title">{train.request}</span>
                      <span className="quiet-lead-meta">
                        {train.repo}
                        {` · ${statusWord(train)}`}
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
