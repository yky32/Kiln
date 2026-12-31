"use client";

import { FormEvent, useEffect, useState } from "react";
import type { ControlTrain, TrainDrawer as TrainDrawerBody } from "@kiln/types";
import { canSteer, jobShortId, jobStatusWord } from "../lib/factory";
import { NeedsYou } from "./NeedsYou";

export function JobDrawer({
  train,
  drawer,
  loading,
  onClose,
  onAnswer,
  onArchitecture,
  onSteer,
  fullPage = false,
}: {
  train: ControlTrain;
  drawer: TrainDrawerBody | null;
  loading: boolean;
  onClose?: () => void;
  onAnswer: (answer: string) => Promise<void>;
  onArchitecture?: (input: { decision: "approve" | "send_back"; note?: string }) => Promise<void>;
  onSteer: (input: { note?: string; interrupt?: boolean }) => Promise<void>;
  fullPage?: boolean;
}) {
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    if (!onClose) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose?.();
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

  const body = (
    <>
      <div className="job-drawer-top">
        <div>
          <div className="panel-label">Job</div>
          <h2 className="job-drawer-title">{train.request}</h2>
          <p className="quiet-lead-meta">
            {jobShortId(train)}
            {` · ${train.repo}`}
            {` · ${jobStatusWord(train)}`}
          </p>
        </div>
        <div className="quiet-lead-actions">
          {onClose ? (
            <a href={`/jobs/${encodeURIComponent(train.id)}`} className="btn-ghost px-3 py-1.5 text-sm">
              Full screen
            </a>
          ) : null}
          {onClose ? (
            <button type="button" className="btn-ghost px-3 py-1.5 text-sm" onClick={onClose}>
              Close
            </button>
          ) : (
            <a href="/jobs" className="btn-ghost px-3 py-1.5 text-sm">
              Back to board
            </a>
          )}
        </div>
      </div>

      {train.prUrl ? (
        <a href={train.prUrl} target="_blank" rel="noreferrer" className="btn-navy mt-3 inline-flex px-3 py-2 text-sm">
          Open pull request
        </a>
      ) : train.architectureStatus === "proposed" ? (
        <p className="quiet-pr-pending mt-3">Architecture plan waiting</p>
      ) : (
        <p className="quiet-pr-pending mt-3">PR pending</p>
      )}
      {train.prUrl ? <p className="quiet-merge-note">Open the pull request, then merge on GitHub.</p> : null}

      {train.waitingOnYou || train.humanQuestion || train.architectureStatus === "proposed" ? (
        <NeedsYou key={train.id} train={train} onAnswer={onAnswer} onArchitecture={onArchitecture} compact />
      ) : null}

      {canSteer(train) ? (
        <form onSubmit={steer} className="quiet-steer">
          <div className="panel-label">Steer the agent</div>
          <p className="quiet-note">The agent gets this in its current turn.</p>
          <label className="sr-only" htmlFor={`steer-${train.id}`}>
            Steer
          </label>
          <textarea
            id={`steer-${train.id}`}
            className="quiet-field mt-2"
            rows={3}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Tell the agent what to do"
          />
          <div className="quiet-steer-actions">
            <button type="submit" className="btn-navy px-3 py-2 text-sm" disabled={busy}>
              {busy ? "Sending…" : "Steer"}
            </button>
            <button type="button" className="btn-ghost px-3 py-2 text-sm" disabled={busy} onClick={() => void interrupt()}>
              Interrupt
            </button>
          </div>
          {error ? <p className="mt-2 text-sm text-[var(--route-red)]">{error}</p> : null}
          {status ? <p className="use-case-feedback">{status}</p> : null}
        </form>
      ) : null}

      {loading && !drawer ? <p className="quiet-note">Loading job…</p> : null}

      {drawer ? (
        <>
          <section className="job-drawer-section">
            <div className="panel-label">Timeline</div>
            <div className="trace-bar" aria-hidden="true">
              {drawer.timeline.map((entry, index) => (
                <span
                  key={entry.id}
                  style={{
                    width: `${100 / Math.max(drawer.timeline.length, 1)}%`,
                    background: index === drawer.timeline.length - 1 ? "#3b82f6" : "#27272a",
                  }}
                />
              ))}
            </div>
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
    </>
  );

  if (fullPage) {
    return <div className="job-page-steer">{body}</div>;
  }

  return (
    <div className="job-drawer-root">
      <button type="button" className="job-drawer-backdrop" aria-label="Close job" onClick={onClose} />
      <aside className="job-drawer" aria-label="Job drawer">
        {body}
      </aside>
    </div>
  );
}
