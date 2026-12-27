"use client";

import { FormEvent, useState } from "react";
import type { SignInOptions } from "@kiln/types";
import { FactoryLine, StationHeader } from "./StationChrome";

export function SignIn({
  options,
  error: incomingError,
  mock = false,
  onSignedIn,
  onGitHubSignIn,
}: {
  options: SignInOptions | null;
  error?: string | null;
  mock?: boolean;
  onSignedIn: (input: { displayName: string }) => Promise<void>;
  onGitHubSignIn: () => void;
}) {
  const [displayName, setDisplayName] = useState("");
  const [error, setError] = useState<string | null>(incomingError ?? null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const name = displayName.trim();
    if (!name) {
      setError("Enter the name you want in the control room.");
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

  const github = Boolean(options?.github);
  const local = Boolean(options?.local);
  const unavailable = options !== null && !github && !local;

  return (
    <div className="flex min-h-screen flex-col">
      <StationHeader eyebrow="Code, refined until green" trailing="Control room" />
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

        <div className="panel w-full max-w-md shrink-0 p-6 sm:p-8">
          <h2 className="text-2xl font-semibold tracking-tight">Sign in</h2>
          <p className="mt-2 text-sm text-[var(--ink-muted)]">
            {mock
              ? "kiln-core is unavailable. Sign in with a name to open the mock control room. This is not live factory data."
              : github
                ? "Sign in with GitHub so the factory can identify who submitted the use case."
                : local
                  ? "Local development sign-in. GitHub OAuth credentials are not set on kiln-core."
                  : "A signed-in person can submit a use case and start the factory."}
          </p>
          {mock && (
            <p className="mt-4 station-chip chip-gold">Mock mode</p>
          )}

          {github && (
            <button type="button" onClick={onGitHubSignIn} className="btn-navy mt-6 w-full px-4 py-3 text-sm">
              Sign in with GitHub
            </button>
          )}

          {local && (
            <form onSubmit={submit} className="mt-6">
              <label className="block text-xs font-semibold uppercase tracking-widest text-[var(--ink-muted)]" htmlFor="display-name">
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
              <button type="submit" disabled={busy} className="btn-navy mt-6 w-full px-4 py-3 text-sm">
                {busy ? "Signing in…" : "Sign in"}
              </button>
            </form>
          )}

          {unavailable && (
            <p className="mt-6 text-sm text-[var(--route-gold)]">
              GitHub sign-in is not configured. Set <span className="font-mono">GITHUB_OAUTH_CLIENT_ID</span> and{" "}
              <span className="font-mono">GITHUB_OAUTH_CLIENT_SECRET</span> on kiln-core.
            </p>
          )}

          {options === null && !error && !incomingError && (
            <p className="mt-6 text-sm text-[var(--ink-muted)]">Checking sign-in options…</p>
          )}
          {(error || incomingError) && <p className="mt-3 text-sm text-[var(--route-red)]">{error ?? incomingError}</p>}
          <p className="mt-4 text-xs text-[var(--ink-muted)]">Humans are the only merge authority.</p>
        </div>
      </div>
    </div>
  );
}
