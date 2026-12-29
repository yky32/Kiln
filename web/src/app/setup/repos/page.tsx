"use client";

import { useEffect, useMemo, useState } from "react";
import type { GitHubRepoOption, Project } from "@kiln/types";
import { MockConnectNotice } from "../../../components/MockConnectNotice";
import { SetupNav } from "../../../components/SetupNav";
import { StationHeader } from "../../../components/StationChrome";
import { bootSetup, connectProjectRepo, listGitHubRepos, listProjects } from "../../../lib/setup";
import type { StoredSession } from "../../../lib/session";

export default function GitReposSetupPage() {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<StoredSession | null>(null);
  const [mock, setMock] = useState(false);
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectId, setProjectId] = useState("");
  const [repos, setRepos] = useState<GitHubRepoOption[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busyRepo, setBusyRepo] = useState<string | null>(null);

  const selected = useMemo(
    () => projects.find((project) => project.id === projectId) ?? projects[0] ?? null,
    [projects, projectId],
  );

  useEffect(() => {
    document.title = "Git repos · Kiln";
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
        const params = new URLSearchParams(window.location.search);
        const requested = params.get("project") ?? "";
        const [nextProjects, nextRepos] = await Promise.all([
          listProjects(boot.session),
          listGitHubRepos(boot.session),
        ]);
        if (cancelled) return;
        setProjects(nextProjects);
        setRepos(nextRepos);
        setProjectId(requested && nextProjects.some((project) => project.id === requested) ? requested : nextProjects[0]?.id ?? "");
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : String(err));
      }
      if (!cancelled) setReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  async function connect(repo: string) {
    if (!session || !selected || mock) return;
    setBusyRepo(repo);
    setError(null);
    try {
      const updated = await connectProjectRepo(session, selected.id, repo);
      setProjects((current) => current.map((project) => (project.id === updated.id ? updated : project)));
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusyRepo(null);
    }
  }

  if (!ready || !session) return null;

  const connected = new Set(selected?.repos ?? []);
  const taken = new Set(projects.flatMap((project) => (project.id === selected?.id ? [] : project.repos)));
  const githubConnected = !mock && Boolean(session.githubLogin);

  return (
    <div className="flex min-h-screen flex-col">
      <StationHeader eyebrow="Git repos setup" trailing={`${session.displayName} · Git repos`} mock={mock} />
      <main className="line-focus-page">
        <SetupNav current="repos" mock={mock} />
        <header className="mb-4">
          <div className="panel-label">Setup · Git repos</div>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">Git repos</h1>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            Connect GitHub repos this signed-in person can reach. A project can hold one or more repos.
          </p>
        </header>

        {mock && (
          <MockConnectNotice />
        )}

        {error && (
          <div className="panel mb-4 border-[var(--route-red)] p-4 text-sm text-[var(--route-red)]">{error}</div>
        )}

        {mock ? (
          <section className="panel p-5 sm:p-6">
            <div className="panel-label">GitHub</div>
            <h2 className="mt-1 text-xl font-semibold tracking-tight">GitHub is not connected</h2>
            <div className="ticket-chips">
              <span className="station-chip chip-gold">GitHub off</span>
              <span className="station-chip chip-gold">Mock</span>
            </div>
            <button
              type="button"
              className="btn-navy mt-5 px-4 py-2.5 text-sm"
              onClick={() => {
                document.getElementById("connect-core")?.scrollIntoView({ behavior: "smooth", block: "center" });
                document.querySelector<HTMLButtonElement>("#connect-core button")?.click();
              }}
            >
              Connect GitHub
            </button>
          </section>
        ) : (
          <>
            <section className="panel mb-4 p-5 sm:p-6">
              <label className="block text-xs font-semibold uppercase tracking-widest text-[var(--ink-muted)]" htmlFor="project-select">
                Project
              </label>
              <select
                id="project-select"
                className="field mt-2"
                value={selected?.id ?? ""}
                onChange={(event) => setProjectId(event.target.value)}
                disabled={projects.length === 0}
              >
                {projects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name}
                  </option>
                ))}
              </select>
              <p className="mt-3 text-sm text-[var(--ink-muted)]">
                {selected
                  ? selected.repos.length
                    ? `Connected: ${selected.repos.join(" · ")}`
                    : "No GitHub repos connected to this project yet."
                  : "Create a project first."}
              </p>
            </section>

            <section className="panel p-5 sm:p-6">
              <div className="panel-label">GitHub repos you can reach</div>
              {!githubConnected && repos.length === 0 ? (
                <>
                  <h2 className="mt-1 text-xl font-semibold tracking-tight">GitHub is not connected</h2>
                  <p className="mt-2 text-sm text-[var(--ink-muted)]">
                    Sign in with GitHub so Kiln can list the repos this person can reach, then connect them to a project.
                  </p>
                </>
              ) : repos.length === 0 ? (
                <p className="mt-3 text-sm text-[var(--ink-muted)]">
                  No reachable GitHub repos yet. Sign in with GitHub, or make sure kiln-core can list repos.
                </p>
              ) : (
                <ul className="mt-3 space-y-3">
                  {repos.map((repo) => {
                    const already = connected.has(repo.fullName);
                    const elsewhere = taken.has(repo.fullName);
                    return (
                      <li key={repo.fullName} className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <div className="font-semibold">{repo.fullName}</div>
                          <div className="text-sm text-[var(--ink-muted)]">
                            {repo.private ? "Private" : "Public"}
                            {repo.description ? ` · ${repo.description}` : ""}
                            {elsewhere ? " · connected to another project" : ""}
                          </div>
                        </div>
                        {already ? (
                          <span className="text-sm text-[var(--route-green)]">Connected</span>
                        ) : (
                          <button
                            type="button"
                            className="btn-navy px-3 py-1.5 text-xs"
                            disabled={!selected || elsewhere || busyRepo === repo.fullName}
                            onClick={() => void connect(repo.fullName)}
                          >
                            {busyRepo === repo.fullName ? "Connecting…" : "Connect"}
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}
