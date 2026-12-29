"use client";

import { FormEvent, useState } from "react";
import type { ControlTrain } from "@kiln/types";
import { questionReason, trainAsk } from "../lib/factory";

export function NeedsYou({
  train,
  onAnswer,
  onOpenTrain,
}: {
  train: ControlTrain;
  onAnswer?: (answer: string) => Promise<void>;
  onOpenTrain?: () => void;
}) {
  const { ask, nextAction } = trainAsk(train);
  const reason = questionReason(train);
  const [choice, setChoice] = useState(train.humanQuestion?.options[0] ?? "");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState<string | null>(null);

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
    <div className="quiet-ask" aria-label="Needs you">
      <div>
        <div className="panel-label">Ask</div>
        <p className="quiet-evidence-value">{ask}</p>
        {reason ? <p className="quiet-note">{reason}</p> : null}
      </div>
      <div>
        <div className="panel-label">Next action</div>
        <p className="quiet-evidence-value">{nextAction}</p>
      </div>

      {train.humanQuestion && onAnswer ? (
        <form onSubmit={submit} className="quiet-answer">
          {train.humanQuestion.options.length > 0 ? (
            <div className="quiet-answer-options" role="radiogroup" aria-label="Question options">
              {train.humanQuestion.options.map((option) => (
                <label key={option} className="quiet-answer-option">
                  <input
                    type="radio"
                    name={`question-${train.id}`}
                    checked={choice === option}
                    onChange={() => setChoice(option)}
                  />
                  {option}
                </label>
              ))}
            </div>
          ) : null}
          <label className="sr-only" htmlFor={`answer-${train.id}`}>
            Answer
          </label>
          <input
            id={`answer-${train.id}`}
            className="quiet-field"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Or answer in your own words"
          />
          {error ? <p className="mt-2 text-sm text-[var(--route-red)]">{error}</p> : null}
          {sent ? <p className="use-case-feedback">Answer sent. The train can move again.</p> : null}
          <button type="submit" className="btn-navy quiet-open-pr mt-3" disabled={busy}>
            {busy ? "Sending…" : "Send answer"}
          </button>
        </form>
      ) : nextAction === "Open train" && onOpenTrain ? (
        <button type="button" className="btn-ghost quiet-open-pr mt-2" onClick={onOpenTrain}>
          Open train
        </button>
      ) : null}
    </div>
  );
}
