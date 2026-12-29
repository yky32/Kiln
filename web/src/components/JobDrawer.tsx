"use client";

import { FormEvent, useEffect, useState } from "react";
import type { ControlTrain, TrainDrawer as TrainDrawerBody } from "@kiln/types";
import { canSteer } from "../lib/factory";
import { NeedsYou } from "./NeedsYou";

export function JobDrawer({
  train,
  drawer,
  loading,
  onClose,
  onAnswer,
  onSteer,
}: {
  train: ControlTrain;
  drawer: TrainDrawerBody | null;
  loading: boolean;
  onClose: () => void;
  onAnswer: (answer: string) => Promise<void>;
  onSteer: (input: { note?: string; interrupt?: boolean }) => Promise<void>;
}) {
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function steer(event: FormEvent) {
    event.preventDefault();
    const text = note.trim();
    if (!text) {
      setError("Write a short redirect.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onSteer({ note: text });
      setNote("");
      setStatus("Steer sent.");
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  async function interrupt() {
    setBusy(true);
    setError(null);
    try {
      await onSteer({ interrupt: true, note: note.trim() || "Interrupt" });
      setStatus("Run interrupted.");
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="job-drawer-root">
      <button type="button" className="job-drawer-backdrop" aria-label="Close train" onClick={onClose} />
      <aside className="job-drawer" aria-label="Train drawer">
        <div className="job-drawer-top">
          <div>
            <div className="panel-label">Train</div>
            <h2 className="job-drawer-title">{train.request}</h2>
            <p className="quiet-lead-meta">
              {train.requestedBy}
              {` · ${train.repo}`}
            </p>
          </div>
          <button type="button" className="btn-ghost quiet-queue-submit" onClick={onClose}>
            Close
          </button>
        </div>

        {train.prUrl ? (
          <a href={train.prUrl} target="_blank" rel="noreferrer" className="btn-navy quiet-open-pr mt-3 inline-flex">
            Open pull request
          </a>
        ) : (
          <p className="quiet-pr-pending mt-3">PR pending</p>
        )}
        <p className="quiet-merge-note">Open the pull request, then merge on GitHub.</p>

        {train.waitingOnYou || train.humanQuestion ? <NeedsYou train={train} onAnswer={onAnswer} /> : null}

        {canSteer(train) ? (
          <form onSubmit={steer} className="quiet-steer">
            <div className="panel-label">Steer</div>
            <p className="quiet-note">Send a short redirect, or interrupt this run.</p>
            <label className="sr-only" htmlFor={`steer-${train.id}`}>
              Steer
            </label>
            <input
              id={`steer-${train.id}`}
              className="quiet-field mt-2"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Tell the agent what to change"
            />
            <div className="quiet-steer-actions">
              <button type="submit" className="btn-navy quiet-queue-submit" disabled={busy}>
                {busy ? "Sending…" : "Steer"}
              </button>
              <button type="button" className="btn-ghost quiet-queue-submit" disabled={busy} onClick={() => void interrupt()}>
                Interrupt
              </button>
            </div>
            {error ? <p className="mt-2 text-sm text-[var(--route-red)]">{error}</p> : null}
            {status ? <p className="use-case-feedback">{status}</p> : null}
          </form>
        ) : null}

        {loading && !drawer ? <p className="quiet-note">Loading train…</p> : null}

        {drawer ? (
          <>
            <section className="job-drawer-section">
              <div className="panel-label">Timeline</div>
              <ol className="job-timeline">
                {drawer.timeline.map((entry) => (
                  <li key={entry.id}>
                    <span className="station-dot is-moving" />
                    <div>
                      <div className="font-semibold">{entry.station}</div>
                      <p className="quiet-lead-meta">{entry.note}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </section>

            <section className="job-drawer-section">
              <div className="panel-label">Evidence</div>
              <dl className="job-evidence">
                {drawer.evidence.map((entry) => (
                  <div key={entry.id}>
                    <dt className="panel-label">{entry.label}</dt>
                    <dd className="quiet-evidence-value">{entry.value}</dd>
                  </div>
                ))}
              </dl>
            </section>

            <section className="job-drawer-section">
              <div className="panel-label">History</div>
              <ul className="job-history">
                {drawer.history.map((entry) => (
                  <li key={entry.id}>
                    <div className="font-semibold">{entry.actor}</div>
                    <p className="quiet-lead-meta">{entry.note}</p>
                  </li>
                ))}
              </ul>
            </section>
          </>
        ) : null}
      </aside>
    </div>
  );
}
