"use client";

import { FormEvent, useEffect, useState } from "react";
import type { ControlTrain } from "@kiln/types";
import { jobShortId, questionReason, trainAsk } from "../lib/factory";

export function NeedsYou({
  train,
  onAnswer,
  onArchitecture,
  onOpenTrain,
  compact = false,
}: {
  train: ControlTrain;
  onAnswer?: (answer: string) => Promise<void>;
  onArchitecture?: (input: { decision: "approve" | "send_back"; note?: string }) => Promise<void>;
  onOpenTrain?: () => void;
  compact?: boolean;
}) {
  const { ask, nextAction } = trainAsk(train);
  const reason = questionReason(train);
  const [choice, setChoice] = useState(train.humanQuestion?.options[0] ?? "");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState<string | null>(null);

  useEffect(() => {
    setChoice(train.humanQuestion?.options[0] ?? "");
    setNote("");
    setBusy(false);
    setError(null);
    setSent(null);
  }, [train.id]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!onAnswer) return;
    const answer = (note.trim() || choice).trim();
    if (!answer) {
      setError("Choose an option or write an answer.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onAnswer(answer);
      setSent(answer);
      setNote("");
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={compact ? "quiet-ask" : "inbox-card"} aria-label="Needs you">
      <div className="panel-label">{train.humanQuestion ? "Question" : "Needs you"}</div>
      <p className="quiet-lead-meta">
        {jobShortId(train)}
        {` · ${train.repo}`}
      </p>
      <h2 className="job-drawer-title">{train.request}</h2>
      <p className="quiet-evidence-value mt-2">{ask}</p>
      {reason ? <p className="quiet-note">{reason}</p> : null}
      {train.architectureNote ? <p className="quiet-note">Last send-back: {train.architectureNote}</p> : null}

      {train.architectureStatus === "proposed" && train.architectureProposal ? (
        <div className="quiet-evidence mt-3">
          <div>
            <div className="panel-label">Architecture</div>
            <p className="quiet-evidence-value">{train.architectureProposal.architecture}</p>
          </div>
          <div>
            <div className="panel-label">Data design</div>
            <p className="quiet-evidence-value">{train.architectureProposal.dataDesign}</p>
          </div>
          <div>
            <div className="panel-label">Task split</div>
            <ol className="quiet-evidence-value">
              {train.architectureProposal.taskSplit.map((task) => (
                <li key={task.id}>
                  {task.title}
                  {task.dependsOn.length ? ` · after ${task.dependsOn.join(", ")}` : ""}
                </li>
              ))}
            </ol>
          </div>
          {train.apiSpec ? (
            <div>
              <div className="panel-label">API spec</div>
              <p className="quiet-evidence-value">{train.apiSpec}</p>
            </div>
          ) : null}
          {onArchitecture ? (
            <form
              className="quiet-answer"
              onSubmit={(event) => {
                event.preventDefault();
              }}
            >
              <label className="sr-only" htmlFor={`architecture-note-${train.id}`}>
                Architecture note
              </label>
              <textarea
                id={`architecture-note-${train.id}`}
                className="quiet-field mt-2"
                rows={3}
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder="Optional note. Required if you send the plan back."
              />
              {error ? <p className="mt-2 text-sm text-[var(--route-red)]">{error}</p> : null}
              {sent ? <p className="use-case-feedback">{sent}</p> : null}
              <div className="inbox-actions">
                <button
                  type="button"
                  className="btn-ghost px-3 py-2 text-sm"
                  disabled={busy}
                  onClick={() => {
                    void (async () => {
                      if (!note.trim()) {
                        setError("Write what should change before sending the plan back.");
                        return;
                      }
                      setBusy(true);
                      setError(null);
                      try {
                        await onArchitecture({ decision: "send_back", note: note.trim() });
                        setSent("Plan sent back. The factory will revise it.");
                      } catch (err) {
                        setError(err instanceof Error ? err.message : String(err));
                      } finally {
                        setBusy(false);
                      }
                    })();
                  }}
                >
                  Send back
                </button>
                <button
                  type="button"
                  className="btn-navy px-3 py-2 text-sm"
                  disabled={busy}
                  onClick={() => {
                    void (async () => {
                      setBusy(true);
                      setError(null);
                      try {
                        await onArchitecture({ decision: "approve", note: note.trim() || undefined });
                        setSent("Plan approved. The builder can start.");
                      } catch (err) {
                        setError(err instanceof Error ? err.message : String(err));
                      } finally {
                        setBusy(false);
                      }
                    })();
                  }}
                >
                  Approve plan
                </button>
              </div>
            </form>
          ) : null}
        </div>
      ) : null}

      {train.humanQuestion && onAnswer ? (
        <form onSubmit={submit} className="quiet-answer">
          {train.humanQuestion.options.length > 0 ? (
            <div className="quiet-answer-options" role="radiogroup" aria-label="Question options">
              {train.humanQuestion.options.map((option) => (
                <button
                  key={option}
                  type="button"
                  className={`inbox-option${choice === option ? " is-on" : ""}`}
                  onClick={() => setChoice(option)}
                >
                  {option}
                </button>
              ))}
            </div>
          ) : null}
          <label className="sr-only" htmlFor={`answer-${train.id}`}>
            Answer
          </label>
          <textarea
            id={`answer-${train.id}`}
            className="quiet-field mt-2"
            rows={3}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Add a note, or answer in your own words"
          />
          {error ? <p className="mt-2 text-sm text-[var(--route-red)]">{error}</p> : null}
          {sent ? <p className="use-case-feedback">Answer sent. The job can move again.</p> : null}
          <div className="inbox-actions">
            {onOpenTrain ? (
              <button type="button" className="btn-ghost px-3 py-2 text-sm" onClick={onOpenTrain}>
                Open job
              </button>
            ) : train.prUrl ? (
              <a href={train.prUrl} target="_blank" rel="noreferrer" className="btn-ghost px-3 py-2 text-sm">
                Open pull request
              </a>
            ) : (
              <span />
            )}
            <button type="submit" className="btn-navy px-3 py-2 text-sm" disabled={busy}>
              {busy ? "Sending…" : "Send answer"}
            </button>
          </div>
        </form>
      ) : (
        <div className="inbox-actions">
          <p className="quiet-lead-meta">{nextAction}</p>
          <div className="quiet-lead-actions">
            {onOpenTrain ? (
              <button type="button" className="btn-ghost px-3 py-2 text-sm" onClick={onOpenTrain}>
                Open job
              </button>
            ) : null}
            {train.prUrl ? (
              <a href={train.prUrl} target="_blank" rel="noreferrer" className="btn-navy px-3 py-2 text-sm">
                Open pull request
              </a>
            ) : null}
          </div>
        </div>
      )}
      {train.prUrl ? <p className="quiet-merge-note mt-2">Open the pull request, then merge on GitHub.</p> : null}
    </div>
  );
}
