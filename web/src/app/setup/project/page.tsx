"use client";

import { FormEvent, useEffect, useState } from "react";
import type { Project } from "@kiln/types";
import { MockDisabledNote } from "../../../components/MockConnectNotice";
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
      <StationHeader eyebrow="Project setup" session={session} mock={mock} />
      <main className="quiet-page">
        <SetupNav current="project" mock={mock} />
        <header className="quiet-setup-head">
          <h1 className="quiet-lead-title">Project</h1>
          <p className="quiet-lead-meta">
            Name the project this factory will build. One project is one line on the control room.
          </p>
          {mock ? <MockDisabledNote>Project setup works after core is connected.</MockDisabledNote> : null}
        </header>

        <form onSubmit={submit} className="quiet-setup-form">
          <label className="panel-label" htmlFor="project-name">
            Project name
          </label>
          <input
            id="project-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            className="quiet-field"
            placeholder="My Travel Planner App"
            disabled={mock || busy}
          />
          {error && <p className="mt-3 text-sm text-[var(--route-red)]">{error}</p>}
          <button type="submit" disabled={mock || busy} className="btn-ghost quiet-setup-submit">
            {busy ? "Creating…" : "Create project"}
          </button>
        </form>

        <section className="quiet-setup-list">
          <h2 className="quiet-factory-name">Projects</h2>
          {projects.length === 0 ? (
            <p className="quiet-lead-meta">No projects yet.</p>
          ) : (
            <ul className="quiet-project-list">
              {projects.map((project) => (
                <li key={project.id}>
                  <div>
                    <div className="font-semibold">{project.name}</div>
                    <div className="quiet-lead-meta">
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
