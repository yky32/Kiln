"use client";

import { FormEvent, useState } from "react";

export function UseCaseForm({
  onSubmit,
}: {
  onSubmit: (input: { request: string; acceptanceExamples: string[] }) => Promise<void>;
}) {
  const [request, setRequest] = useState("");
  const [examples, setExamples] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const text = request.trim();
    if (!text) {
      setError("Describe the use case.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onSubmit({
        request: text,
        acceptanceExamples: examples
          .split("\n")
          .map((line) => line.replace(/^\s*[-*+]\s+/, "").trim())
          .filter(Boolean),
      });
      setRequest("");
      setExamples("");
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="panel p-5 sm:p-6">
      <div className="panel-label">New use case</div>
      <p className="mt-1 text-sm text-[var(--ink-muted)]">
        Submit a request. The factory starts, and the control room shows the train before a pull request exists.
      </p>
      <label className="mt-5 block text-xs font-semibold uppercase tracking-widest text-[var(--ink-muted)]" htmlFor="use-case-request">
        Use case
      </label>
      <textarea
        id="use-case-request"
        value={request}
        onChange={(event) => setRequest(event.target.value)}
        rows={3}
        className="field mt-2"
        placeholder="I want to build a user registration referencing an Uber-like app"
      />
      <label className="mt-4 block text-xs font-semibold uppercase tracking-widest text-[var(--ink-muted)]" htmlFor="use-case-examples">
        Acceptance examples
      </label>
      <textarea
        id="use-case-examples"
        value={examples}
        onChange={(event) => setExamples(event.target.value)}
        rows={3}
        className="field mt-2"
        placeholder="Optional. One example per line. The factory fills defaults if this is empty."
      />
      {error && <p className="mt-3 text-sm text-[var(--route-red)]">{error}</p>}
      <button type="submit" disabled={busy} className="btn-navy mt-5 px-4 py-2.5 text-sm">
        {busy ? "Starting factory…" : "Start factory"}
      </button>
    </form>
  );
}
