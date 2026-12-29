"use client";

import { FormEvent, useState } from "react";
import type { SignInOptions } from "@kiln/types";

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
      setError("Enter the name you want in Kiln.");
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
    <div className="sign-in-page">
      <div className="sign-in-card">
        <div className="mf-brand">
          <span className="mf-brand-mark">K</span>
          <span>Kiln</span>
        </div>
        <h1 className="quiet-lead-title">Sign in</h1>
        <p className="quiet-lead-meta mt-2">
          {mock
            ? "Sign in with a name for the mock factory."
            : github
              ? "Sign in with GitHub so the factory can identify who submitted the use case."
              : local
                ? "Local development sign-in. GitHub OAuth credentials are not set on kiln-core."
                : "A signed-in person can submit a use case and start the factory."}
        </p>
        {mock ? <p className="station-chip chip-gold mt-4">Mock mode</p> : null}

        {github ? (
          <button type="button" onClick={onGitHubSignIn} className="btn-navy mt-6 w-full px-4 py-3 text-sm">
            Sign in with GitHub
          </button>
        ) : null}

        {local ? (
          <form onSubmit={submit} className="mt-6">
            <label className="panel-label" htmlFor="display-name">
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
        ) : null}

        {unavailable ? (
          <p className="mt-6 text-sm text-[var(--route-gold)]">
            GitHub sign-in is not configured. Set GITHUB_OAUTH_CLIENT_ID and GITHUB_OAUTH_CLIENT_SECRET on kiln-core.
          </p>
        ) : null}

        {options === null && !error && !incomingError ? (
          <p className="mt-6 text-sm text-[var(--ink-muted)]">Checking sign-in options…</p>
        ) : null}
        {(error || incomingError) && <p className="mt-3 text-sm text-[var(--route-red)]">{error ?? incomingError}</p>}
        <p className="mt-4 text-xs text-[var(--ink-muted)]">Humans are the only merge authority. Merge stays on GitHub.</p>
      </div>
    </div>
  );
}
