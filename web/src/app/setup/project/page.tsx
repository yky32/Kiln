"use client";

import { FormEvent, useEffect, useState } from "react";
import type { Project } from "@kiln/types";
import { MockConnectNotice, MockDisabledNote } from "../../../components/MockConnectNotice";
import { SetupNav } from "../../../components/SetupNav";
import { StationHeader } from "../../../components/StationChrome";
import { bootSetup, createProject, listProjects } from "../../../lib/setup";
import type { StoredSession } from "../../../lib/session";

export default function ProjectSetupPage() {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<StoredSession | null>(null);
  const [mock, setMock] = useState(false);
  const [projects, setProjects] = useState<Project[]>([]);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    document.title = "Project · Kiln";
  }, []);

  useEffect(() => {
    let cancelled = false;
    void bootSetup().then(async (boot) => {
      if (cancelled) return;
      setMock(boot.mock);
      setSession(boot.session);
      if (!boot.session) {
        window.location.href = "/";
        return;
      }
      if (boot.mock) {
        setReady(true);
        return;
      }
      try {
        const next = await listProjects(boot.session);
        if (!cancelled) setProjects(next);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : String(err));
      }
      if (!cancelled) setReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!session || mock) return;
    const trimmed = name.trim();
    if (!trimmed) {
      setError("Name the project.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const project = await createProject(session, trimmed);
      setProjects((current) => [...current, project]);
      setName("");
      window.location.href = `/setup/repos?project=${encodeURIComponent(project.id)}`;
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  if (!ready || !session) return null;

  return (
    <div className="flex min-h-screen flex-col">
      <StationHeader eyebrow="Project setup" trailing={`${session.displayName} · Project`} mock={mock} />
      <main className="line-focus-page">
        <SetupNav current="project" mock={mock} />
        <header className="mb-4">
          <div className="panel-label">Setup · Project</div>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">Project</h1>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            Name the project this factory will build. One project is one line on the control room.
          </p>
        </header>

        {mock && (
          <MockConnectNotice />
        )}
        {mock && (
          <MockDisabledNote>Project setup works after core is connected.</MockDisabledNote>
        )}

        <form onSubmit={submit} className="panel mb-4 p-5 sm:p-6">
          <div className="panel-label">New project</div>
          <label className="mt-5 block text-xs font-semibold uppercase tracking-widest text-[var(--ink-muted)]" htmlFor="project-name">
            Project name
          </label>
          <input
            id="project-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            className="field mt-2"
            placeholder="Registration"
            disabled={mock || busy}
          />
          {error && <p className="mt-3 text-sm text-[var(--route-red)]">{error}</p>}
          <button type="submit" disabled={mock || busy} className="btn-navy mt-5 px-4 py-2.5 text-sm">
            {busy ? "Creating…" : "Create project"}
          </button>
        </form>

        <section className="panel p-5 sm:p-6">
          <div className="panel-label">Projects</div>
          {projects.length === 0 ? (
            <p className="mt-3 text-sm text-[var(--ink-muted)]">No projects yet.</p>
          ) : (
            <ul className="mt-3 space-y-3">
              {projects.map((project) => (
                <li key={project.id} className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
                  <div>
                    <div className="font-semibold">{project.name}</div>
                    <div className="text-sm text-[var(--ink-muted)]">
                      {project.repos.length ? project.repos.join(" · ") : "No GitHub repos connected yet"}
                    </div>
                  </div>
                  <a href={`/setup/repos?project=${encodeURIComponent(project.id)}`} className="text-sm text-[var(--route-blue)]">
                    Git repos
                  </a>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}
