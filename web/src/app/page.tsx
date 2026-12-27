"use client";

import { useEffect, useState } from "react";
import type { RunsResponse, SignInOptions, UseCase } from "@kiln/types";
import { ControlRoom } from "../components/ControlRoom";
import { SignIn } from "../components/SignIn";
import { clearSession, readSession, writeSession, type StoredSession } from "../lib/session";

/** kiln-core's HTTP API. Web is a pure client — it holds no GitHub credential (ADR-009). */
const CORE_URL = process.env.NEXT_PUBLIC_CORE_URL ?? "http://localhost:8787";

async function readError(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { error?: string };
    return body.error ?? `Request failed (${response.status})`;
  } catch {
    return `Request failed (${response.status})`;
  }
}

function sessionFromBody(body: { token: string; session: { id: string; displayName: string; githubLogin: string | null } }): StoredSession {
  return {
    token: body.token,
    displayName: body.session.displayName,
    sessionId: body.session.id,
    githubLogin: body.session.githubLogin,
  };
}

export default function Home() {
  const [session, setSession] = useState<StoredSession | null>(null);
  const [ready, setReady] = useState(false);
  const [room, setRoom] = useState<RunsResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [signInOptions, setSignInOptions] = useState<SignInOptions | null>(null);
  const [signInError, setSignInError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function boot() {
      const params = new URLSearchParams(window.location.search);
      const ticket = params.get("githubTicket");
      const returnedError = params.get("signInError");
      if (ticket || returnedError) {
        window.history.replaceState({}, "", window.location.pathname);
      }
      if (returnedError) setSignInError(returnedError);

      try {
        const health = await fetch(`${CORE_URL}/health`);
        if (health.ok) {
          const body = (await health.json()) as { signIn?: SignInOptions };
          if (!cancelled) setSignInOptions(body.signIn ?? { github: false, local: false });
        } else if (!cancelled) {
          setSignInError("kiln-core is unavailable.");
        }
      } catch {
        if (!cancelled) setSignInError("kiln-core is unavailable.");
      }

      if (ticket) {
        try {
          const response = await fetch(`${CORE_URL}/sessions`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ ticket }),
          });
          if (!response.ok) throw new Error(await readError(response));
          const next = sessionFromBody(await response.json());
          writeSession(next);
          if (!cancelled) setSession(next);
        } catch (err) {
          if (!cancelled) setSignInError(err instanceof Error ? err.message : String(err));
        }
        if (!cancelled) setReady(true);
        return;
      }

      const stored = readSession();
      if (stored) {
        try {
          const response = await fetch(`${CORE_URL}/sessions/${stored.sessionId}`, {
            headers: { authorization: `Bearer ${stored.token}` },
          });
          if (response.ok) {
            const current = (await response.json()) as { id: string; displayName: string; githubLogin: string | null };
            const next = {
              token: stored.token,
              displayName: current.displayName,
              sessionId: current.id,
              githubLogin: current.githubLogin,
            };
            writeSession(next);
            if (!cancelled) setSession(next);
          } else {
            clearSession();
          }
        } catch {
          if (!cancelled) setSession(stored);
        }
      }
      if (!cancelled) setReady(true);
    }

    void boot();
    return () => {
      cancelled = true;
    };
  }, []);

  const moving = (room?.lines ?? []).some((line) => line.trains.some((train) => train.motion === "moving"));

  useEffect(() => {
    if (!session) return;
    let alive = true;
    const load = () =>
      fetch(`${CORE_URL}/runs`, {
        headers: { authorization: `Bearer ${session.token}` },
      })
        .then(async (r) => {
          if (r.status === 401) {
            clearSession();
            if (alive) {
              setSession(null);
              setRoom(null);
            }
            return null;
          }
          if (!r.ok) throw new Error(await readError(r));
          return (await r.json()) as RunsResponse;
        })
        .then((body) => {
          if (alive && body) {
            setRoom({ ...body, lines: body.lines ?? [] });
            setError(null);
          }
        })
        .catch((e) => {
          if (alive) setError(String(e));
        });
    load();
    const t = setInterval(load, moving ? 3_000 : 15_000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [session, moving]);

  if (!ready) return null;

  if (!session) {
    return (
      <SignIn
        options={signInOptions}
        error={signInError}
        onGitHubSignIn={() => {
          const returnTo = window.location.origin;
          window.location.href = `${CORE_URL}/github-authorizations?returnTo=${encodeURIComponent(returnTo)}`;
        }}
        onSignedIn={async ({ displayName }) => {
          const response = await fetch(`${CORE_URL}/sessions`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ displayName }),
          });
          if (!response.ok) throw new Error(await readError(response));
          const next = sessionFromBody(await response.json());
          writeSession(next);
          setSession(next);
        }}
      />
    );
  }

  return (
    <ControlRoom
      session={session}
      room={room}
      error={error}
      onSignOut={() => {
        clearSession();
        setSession(null);
        setRoom(null);
      }}
      onSubmit={async ({ request, acceptanceExamples }) => {
        const response = await fetch(`${CORE_URL}/use-cases`, {
          method: "POST",
          headers: {
            "content-type": "application/json",
            authorization: `Bearer ${session.token}`,
          },
          body: JSON.stringify({ request, acceptanceExamples }),
        });
        if (response.status === 401) {
          clearSession();
          setSession(null);
          throw new Error("Sign in again to start the factory.");
        }
        if (!response.ok) throw new Error(await readError(response));
        await (response.json() as Promise<UseCase>);
        const runs = await fetch(`${CORE_URL}/runs`, {
          headers: { authorization: `Bearer ${session.token}` },
        });
        if (runs.ok) setRoom((await runs.json()) as RunsResponse);
      }}
    />
  );
}
