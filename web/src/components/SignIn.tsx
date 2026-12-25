"use client";

import { FormEvent, useState } from "react";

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
    <div className="flex min-h-screen items-center justify-center p-6">
      <form onSubmit={submit} className="glass glow w-full max-w-md p-8">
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
          Local operator sign-in for this machine. A signed-in person can submit a use case and start the factory.
        </p>
        <label className="mt-6 block text-xs uppercase tracking-widest text-zinc-500" htmlFor="display-name">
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
        {error && <p className="mt-3 text-sm text-red-300">{error}</p>}
        <button
          type="submit"
          disabled={busy}
          className="mt-6 w-full rounded-xl bg-orange-500 px-4 py-3 text-sm font-medium text-black hover:bg-orange-400 disabled:opacity-60"
        >
          {busy ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </div>
  );
}
