"use client";

import { FormEvent, useState } from "react";
import { FactoryLine, StationHeader } from "./StationChrome";

export function SignIn({
  onSignedIn,
}: {
  onSignedIn: (input: { displayName: string }) => Promise<void>;
}) {
  const [displayName, setDisplayName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const name = displayName.trim();
    if (!name) {
      setError("Enter the name you want on the board.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onSignedIn({ displayName: name });
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col">
      <StationHeader eyebrow="Code, refined until green" trailing="Station board" />
      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center gap-10 px-4 py-10 lg:flex-row lg:items-center lg:gap-16 lg:px-8">
        <div className="min-w-0 flex-1">
          <h1 className="max-w-xl text-4xl font-semibold tracking-tight sm:text-5xl">
            Watch the factory like a line of stations.
          </h1>
          <p className="mt-4 max-w-lg text-sm leading-relaxed text-[var(--ink-muted)] sm:text-base">
            Each run moves from request to human merge. You can see the current station without reading a log.
          </p>
          <div className="panel mt-8 p-5">
            <div className="panel-label mb-4">Factory line</div>
            <FactoryLine />
          </div>
        </div>

        <form onSubmit={submit} className="panel w-full max-w-md shrink-0 p-6 sm:p-8">
          <h2 className="text-2xl font-semibold tracking-tight">Sign in</h2>
          <p className="mt-2 text-sm text-[var(--ink-muted)]">
            Local operator sign-in for this machine. A signed-in person can submit a use case and start the factory.
          </p>
          <label className="mt-6 block text-xs font-semibold uppercase tracking-widest text-[var(--ink-muted)]" htmlFor="display-name">
            Name
          </label>
          <input
            id="display-name"
            value={displayName}
            onChange={(event) => setDisplayName(event.target.value)}
            autoComplete="name"
            className="field mt-2"
            placeholder="Wayne"
          />
          {error && <p className="mt-3 text-sm text-[var(--route-red)]">{error}</p>}
          <button type="submit" disabled={busy} className="btn-navy mt-6 w-full px-4 py-3 text-sm">
            {busy ? "Signing in…" : "Sign in"}
          </button>
          <p className="mt-4 text-xs text-[var(--ink-muted)]">Humans are the only merge authority.</p>
        </form>
      </div>
    </div>
  );
}
