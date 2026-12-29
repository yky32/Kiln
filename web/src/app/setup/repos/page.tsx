"use client";

import { useEffect, useMemo, useState } from "react";
import type { GitHubRepoOption, Project, RepoSetupState } from "@kiln/types";
import { SetupNav } from "../../../components/SetupNav";
import { StationHeader } from "../../../components/StationChrome";
import { loadRepoSetups } from "../../../lib/factory";
import { mockProjects } from "../../../lib/mock";
import { bootSetup, connectProjectRepo, listGitHubRepos, listProjects } from "../../../lib/setup";
import type { StoredSession } from "../../../lib/session";

function recipeWord(recipe: RepoSetupState["recipe"]): string {
  if (recipe === "ready") return "Recipe ready";
  if (recipe === "missing") return "Recipe missing";
  return "Setup unknown";
}

function RepoSetupList({ setups }: { setups: RepoSetupState[] }) {
  if (setups.length === 0) return null;
  return (
    <ul className="quiet-project-list repo-setup-list">
      {setups.map((item) => (
        <li key={item.repo}>
          <div>
            <div className="font-semibold">{item.repo}</div>
            <div className="quiet-lead-meta">{item.setup}</div>
            <div className="quiet-lead-meta">{item.policy}</div>
          </div>
          <span className={item.recipe === "ready" ? "text-sm text-[var(--route-green)]" : "text-sm text-[var(--route-gold)]"}>
            {recipeWord(item.recipe)}
          </span>
        </li>
      ))}
    </ul>
  );
}

export default function GitReposSetupPage() {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<StoredSession | null>(null);
  const [mock, setMock] = useState(false);
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectId, setProjectId] = useState("");
  const [repos, setRepos] = useState<GitHubRepoOption[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busyRepo, setBusyRepo] = useState<string | null>(null);
  const [setups, setSetups] = useState<RepoSetupState[]>([]);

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
        const nextProjects = mockProjects();
        setProjects(nextProjects);
        setProjectId(nextProjects[0]?.id ?? "");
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

  useEffect(() => {
    if (!session || !selected) {
      setSetups([]);
      return;
    }
    let cancelled = false;
    void loadRepoSetups(session, mock, selected.repos).then((next) => {
      if (!cancelled) setSetups(next);
    });
    return () => {
      cancelled = true;
    };
  }, [session, selected, mock]);

  if (!ready || !session) return null;

  const connected = new Set(selected?.repos ?? []);
  const taken = new Set(projects.flatMap((project) => (project.id === selected?.id ? [] : project.repos)));
  const githubConnected = !mock && Boolean(session.githubLogin);

  return (
    <div className="flex min-h-screen flex-col">
      <StationHeader eyebrow="Git repos setup" session={session} mock={mock} />
      <main className="quiet-page">
        <SetupNav current="repos" mock={mock} />
        <header className="quiet-setup-head">
          <h1 className="quiet-lead-title">Git repos</h1>
          <p className="quiet-lead-meta">
            Connect GitHub repos this signed-in person can reach. A project can hold one or more repos.
          </p>
        </header>

        {error && (
          <div className="panel mb-4 border-[var(--route-red)] p-4 text-sm text-[var(--route-red)]">{error}</div>
        )}

        {mock ? (
          <>
            <section className="quiet-setup-form">
              <label className="panel-label" htmlFor="project-select">
                Project
              </label>
              <select
                id="project-select"
                className="quiet-field"
                value={selected?.id ?? ""}
                onChange={(event) => setProjectId(event.target.value)}
              >
                {projects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name}
                  </option>
                ))}
              </select>
            </section>
            <section className="quiet-setup-list">
              <h2 className="quiet-factory-name">Connected repos</h2>
              <p className="quiet-lead-meta">Mock setup state for each connected repo. Connect kiln-core for live GitHub repos.</p>
              <RepoSetupList setups={setups} />
            </section>
          </>
        ) : !githubConnected && repos.length === 0 ? (
          <section className="quiet-setup-list">
            <h2 className="quiet-factory-name">GitHub is not connected</h2>
            <p className="quiet-lead-meta">
              Sign in with GitHub so Kiln can list the repos this person can reach, then connect them to a project.
            </p>
          </section>
        ) : (
          <>
            <section className="quiet-setup-form">
              <label className="panel-label" htmlFor="project-select">
                Project
              </label>
              <select
                id="project-select"
                className="quiet-field"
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
              <p className="quiet-lead-meta">
                {selected
                  ? selected.repos.length
                    ? `Connected: ${selected.repos.join(" · ")}`
                    : "No GitHub repos connected to this project yet."
                  : "Create a project first."}
              </p>
              {selected?.repos.length ? <RepoSetupList setups={setups} /> : null}
            </section>

            <section className="quiet-setup-list">
              <h2 className="quiet-factory-name">GitHub repos you can reach</h2>
              {repos.length === 0 ? (
                <p className="quiet-lead-meta">
                  No reachable GitHub repos yet. Sign in with GitHub, or make sure kiln-core can list repos.
                </p>
              ) : (
                <ul className="quiet-project-list">
                  {repos.map((repo) => {
                    const already = connected.has(repo.fullName);
                    const elsewhere = taken.has(repo.fullName);
                    return (
                      <li key={repo.fullName}>
                        <div>
                          <div className="font-semibold">{repo.fullName}</div>
                          <div className="quiet-lead-meta">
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
