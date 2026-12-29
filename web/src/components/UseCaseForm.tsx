"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import type { Project } from "@kiln/types";

export function UseCaseForm({
  projects = [],
  onSubmit,
}: {
  projects?: Project[];
  onSubmit: (input: {
    request: string;
    acceptanceExamples: string[];
    projectId?: string;
    repo?: string;
  }) => Promise<void>;
}) {
  const [request, setRequest] = useState("");
  const [examples, setExamples] = useState("");
  const [projectId, setProjectId] = useState(projects[0]?.id ?? "");
  const [repo, setRepo] = useState(projects[0]?.repos[0] ?? "");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const selected = useMemo(
    () => projects.find((project) => project.id === projectId) ?? projects[0] ?? null,
    [projects, projectId],
  );

  useEffect(() => {
    if (!projects.length) return;
    if (!projects.some((project) => project.id === projectId)) {
      setProjectId(projects[0]!.id);
    }
  }, [projects, projectId]);

  useEffect(() => {
    const repos = selected?.repos ?? [];
    if (!repos.length) {
      setRepo("");
      return;
    }
    if (!repos.includes(repo)) setRepo(repos[0]!);
  }, [selected, repo]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const text = request.trim();
    if (!text) {
      setError("Describe the use case.");
      return;
    }
    if (selected && selected.repos.length === 0) {
      setError("Connect a GitHub repo to this project first.");
      return;
    }
    if (selected && selected.repos.length > 1 && !repo) {
      setError("Pick the GitHub repo this use case should change.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onSubmit({
        request: text,
        acceptanceExamples: examples
          .split("\n")
          .map((line) => line.replace(/^\s*[-*+]\s+/, "").trim())
          .filter(Boolean),
        ...(selected ? { projectId: selected.id } : {}),
        ...(repo ? { repo } : {}),
      });
      setRequest("");
      setExamples("");
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="panel p-5 sm:p-6">
      <div className="panel-label">New use case</div>
      <p className="mt-1 text-sm text-[var(--ink-muted)]">
        Submit a request on a project. The factory starts, and the control room shows the train on that project's line.
      </p>
      {projects.length > 0 && (
        <>
          <label className="mt-5 block text-xs font-semibold uppercase tracking-widest text-[var(--ink-muted)]" htmlFor="use-case-project">
            Project
          </label>
          <select
            id="use-case-project"
            className="field mt-2"
            value={selected?.id ?? ""}
            onChange={(event) => setProjectId(event.target.value)}
          >
            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))}
          </select>
          {(selected?.repos.length ?? 0) > 1 && (
            <>
              <label className="mt-4 block text-xs font-semibold uppercase tracking-widest text-[var(--ink-muted)]" htmlFor="use-case-repo">
                GitHub repo
              </label>
              <select
                id="use-case-repo"
                className="field mt-2"
                value={repo}
                onChange={(event) => setRepo(event.target.value)}
              >
                {selected!.repos.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </>
          )}
        </>
      )}
      <label className="mt-5 block text-xs font-semibold uppercase tracking-widest text-[var(--ink-muted)]" htmlFor="use-case-request">
        Use case
      </label>
      <textarea
        id="use-case-request"
        value={request}
        onChange={(event) => setRequest(event.target.value)}
        rows={3}
        className="field mt-2"
        placeholder="I want to build a user registration referencing an Uber-like app"
      />
      <label className="mt-4 block text-xs font-semibold uppercase tracking-widest text-[var(--ink-muted)]" htmlFor="use-case-examples">
        Acceptance examples
      </label>
      <textarea
        id="use-case-examples"
        value={examples}
        onChange={(event) => setExamples(event.target.value)}
        rows={3}
        className="field mt-2"
        placeholder="Optional. One example per line. The factory fills defaults if this is empty."
      />
      {error && <p className="mt-3 text-sm text-[var(--route-red)]">{error}</p>}
      <button type="submit" disabled={busy} className="btn-navy mt-5 px-4 py-2.5 text-sm">
        {busy ? "Starting factory…" : "Start factory"}
      </button>
    </form>
  );
}
