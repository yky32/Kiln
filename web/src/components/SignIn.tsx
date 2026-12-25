"use client";

import { FormEvent, useState } from "react";
import type { SignInOptions } from "@kiln/types";

export function SignIn({
  options,
  error: incomingError,
  onSignedIn,
  onGitHubSignIn,
}: {
  options: SignInOptions | null;
  error?: string | null;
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

  const github = Boolean(options?.github);
  const local = Boolean(options?.local);
  const unavailable = options !== null && !github && !local;

  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <div className="glass glow w-full max-w-md p-8">
        <div className="mb-8 flex items-center gap-3.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-400 to-orange-600 text-sm font-bold shadow-lg shadow-orange-500/40">
            K
          </div>
          <div>
            <div className="text-lg font-semibold tracking-tight">Kiln</div>
            <div className="text-[10px] uppercase tracking-[0.22em] text-zinc-500">Code, refined</div>
          </div>
        </div>
        <h1 className="text-2xl font-semibold tracking-tight">Sign in</h1>
        <p className="mt-2 text-sm text-zinc-400">
          {github
            ? "Sign in with GitHub so the factory can identify who submitted the use case."
            : local
              ? "Local development sign-in. GitHub OAuth credentials are not set on kiln-core."
              : "A signed-in person can submit a use case and start the factory."}
        </p>

        {github && (
          <button
            type="button"
            onClick={onGitHubSignIn}
            className="mt-6 w-full rounded-xl bg-orange-500 px-4 py-3 text-sm font-medium text-black hover:bg-orange-400"
          >
            Sign in with GitHub
          </button>
        )}

        {local && (
          <form onSubmit={submit} className="mt-6">
            <label className="block text-xs uppercase tracking-widest text-zinc-500" htmlFor="display-name">
              Name
            </label>
            <input
              id="display-name"
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
              autoComplete="name"
              className="mt-2 w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-zinc-100 outline-none focus:border-orange-500/50"
              placeholder="Wayne"
            />
            <button
              type="submit"
              disabled={busy}
              className="mt-6 w-full rounded-xl bg-orange-500 px-4 py-3 text-sm font-medium text-black hover:bg-orange-400 disabled:opacity-60"
            >
              {busy ? "Signing in…" : "Sign in"}
            </button>
          </form>
        )}

        {unavailable && (
          <p className="mt-6 text-sm text-amber-300">
            GitHub sign-in is not configured. Set <span className="font-mono">GITHUB_OAUTH_CLIENT_ID</span> and{" "}
            <span className="font-mono">GITHUB_OAUTH_CLIENT_SECRET</span> on kiln-core.
          </p>
        )}

        {options === null && !error && <p className="mt-6 text-sm text-zinc-500">Checking sign-in options…</p>}
        {(error || incomingError) && <p className="mt-3 text-sm text-red-300">{error ?? incomingError}</p>}
      </div>
    </div>
  );
}
