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
    <form onSubmit={submit} className="glass glow p-6">
      <div className="text-[11px] uppercase tracking-widest text-zinc-400">New use case</div>
      <p className="mt-1 text-sm text-zinc-400">
        Submit a request. The factory starts, and the board shows progress before a pull request exists.
      </p>
      <label className="mt-5 block text-xs uppercase tracking-widest text-zinc-500" htmlFor="use-case-request">
        Use case
      </label>
      <textarea
        id="use-case-request"
        value={request}
        onChange={(event) => setRequest(event.target.value)}
        rows={3}
        className="mt-2 w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-zinc-100 outline-none focus:border-orange-500/50"
        placeholder="I want to build a user registration referencing an Uber-like app"
      />
      <label className="mt-4 block text-xs uppercase tracking-widest text-zinc-500" htmlFor="use-case-examples">
        Acceptance examples
      </label>
      <textarea
        id="use-case-examples"
        value={examples}
        onChange={(event) => setExamples(event.target.value)}
        rows={3}
        className="mt-2 w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-zinc-100 outline-none focus:border-orange-500/50"
        placeholder="Optional. One example per line. The factory fills defaults if this is empty."
      />
      {error && <p className="mt-3 text-sm text-red-300">{error}</p>}
      <button
        type="submit"
        disabled={busy}
        className="mt-5 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-medium text-black hover:bg-orange-400 disabled:opacity-60"
      >
        {busy ? "Starting factory…" : "Start factory"}
      </button>
    </form>
  );
}
