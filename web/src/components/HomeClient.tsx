"use client";

import { useEffect, useState } from "react";
import type { Project, RunsResponse, SignInOptions, UseCase } from "@kiln/types";
import { ControlRoom } from "./ControlRoom";
import { SignIn } from "./SignIn";
import { CORE_URL, probeCore, readError } from "../lib/core";
import { createMockSession, isMockSession, mockRuns, queueMockUseCase, withQueuedMockTrain } from "../lib/mock";
import { listProjects } from "../lib/setup";
import { clearSession, readSession, writeSession, type StoredSession } from "../lib/session";

function sessionFromBody(body: { token: string; session: { id: string; displayName: string; githubLogin: string | null } }): StoredSession {
  return {
    token: body.token,
    displayName: body.session.displayName,
    sessionId: body.session.id,
    githubLogin: body.session.githubLogin,
  };
}

export function HomeClient() {
  const [session, setSession] = useState<StoredSession | null>(null);
  const [ready, setReady] = useState(false);
  const [room, setRoom] = useState<RunsResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [signInOptions, setSignInOptions] = useState<SignInOptions | null>(null);
  const [signInError, setSignInError] = useState<string | null>(null);
  const [mock, setMock] = useState(false);
  const [projects, setProjects] = useState<Project[]>([]);
  const [joinedTrainId, setJoinedTrainId] = useState<string | null>(null);

  useEffect(() => {
    if (!ready) return;
    const apply = () => {
      document.title = session ? "Control room · Kiln" : "Kiln";
    };
    apply();
    const timer = window.setTimeout(apply, 0);
    return () => window.clearTimeout(timer);
  }, [ready, session]);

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

      const options = await probeCore();
      const unreachable = options === null;
      if (!cancelled) {
        setMock(unreachable);
        if (unreachable) {
          setSignInOptions({ github: false, local: true });
        } else {
          setSignInOptions(options);
        }
      }

      if (ticket && !unreachable) {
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
        if (unreachable) {
          const next = isMockSession(stored) ? stored : createMockSession(stored.displayName);
          writeSession(next);
          if (!cancelled) setSession(next);
        } else if (isMockSession(stored)) {
          clearSession();
        } else {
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
            if (!cancelled) {
              setMock(true);
              setSignInOptions({ github: false, local: true });
              const next = createMockSession(stored.displayName);
              writeSession(next);
              setSession(next);
            }
          }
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
    if (mock || isMockSession(session)) {
      setRoom((current) => {
        const extras =
          current?.lines.flatMap((line) => line.trains).filter((train) => train.id.startsWith("mock-queued-")) ?? [];
        return extras.reduceRight((next, train) => withQueuedMockTrain(next, train), mockRuns(session));
      });
      setError(null);
      return;
    }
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
        .then(async (body) => {
          if (alive && body) {
            setRoom({ ...body, lines: body.lines ?? [] });
            setError(null);
            try {
              const nextProjects = await listProjects(session);
              if (alive) setProjects(nextProjects);
            } catch {
              if (alive) setProjects([]);
            }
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
  }, [session, moving, mock]);

  if (!ready) return null;

  if (!session) {
    return (
      <SignIn
        options={signInOptions}
        error={signInError}
        mock={mock}
        onGitHubSignIn={() => {
          const returnTo = window.location.origin;
          window.location.href = `${CORE_URL}/github-authorizations?returnTo=${encodeURIComponent(returnTo)}`;
        }}
        onSignedIn={async ({ displayName }) => {
          if (mock) {
            const next = createMockSession(displayName);
            writeSession(next);
            setSession(next);
            return;
          }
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
      mock={mock || isMockSession(session)}
      projects={projects}
      joinedTrainId={joinedTrainId}
      onSignOut={() => {
        clearSession();
        setSession(null);
        setRoom(null);
        setProjects([]);
        setJoinedTrainId(null);
      }}
      onSubmit={async ({ request, acceptanceExamples, projectId, repo }) => {
        if (mock || isMockSession(session)) {
          const queued = queueMockUseCase(session, request, acceptanceExamples);
          setRoom((current) => withQueuedMockTrain(current ?? mockRuns(session), queued));
          setJoinedTrainId(queued.id);
          return;
        }
        const response = await fetch(`${CORE_URL}/use-cases`, {
          method: "POST",
          headers: {
            "content-type": "application/json",
            authorization: `Bearer ${session.token}`,
          },
          body: JSON.stringify({ request, acceptanceExamples, projectId, repo }),
        });
        if (response.status === 401) {
          clearSession();
          setSession(null);
          throw new Error("Sign in again to start the factory.");
        }
        if (!response.ok) throw new Error(await readError(response));
        const created = await (response.json() as Promise<UseCase>);
        const runs = await fetch(`${CORE_URL}/runs`, {
          headers: { authorization: `Bearer ${session.token}` },
        });
        if (runs.ok) {
          const next = (await runs.json()) as RunsResponse;
          setRoom(next);
          const match = next.lines.flatMap((line) => line.trains).find((train) => train.useCaseId === created.id);
          if (match) setJoinedTrainId(match.id);
        }
      }}
    />
  );
}
