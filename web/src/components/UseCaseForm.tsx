"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import type { Project } from "@kiln/types";

export function UseCaseForm({
  projects = [],
  mock = false,
  onSubmit,
}: {
  projects?: Project[];
  mock?: boolean;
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
  const [success, setSuccess] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [queued, setQueued] = useState(false);

  const selected = useMemo(
    () => projects.find((project) => project.id === projectId) ?? projects[0] ?? null,
    [projects, projectId],
  );

  const canSubmit = Boolean(request.trim()) && !busy;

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

  useEffect(() => {
    if (!queued) return;
    const timer = window.setTimeout(() => setQueued(false), 2400);
    return () => window.clearTimeout(timer);
  }, [queued]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const text = request.trim();
    if (!text) {
      setError("Describe the use case.");
      setSuccess(null);
      return;
    }
    if (selected && selected.repos.length === 0) {
      setError("Connect a GitHub repo to this project first.");
      setSuccess(null);
      return;
    }
    if (selected && selected.repos.length > 1 && !repo) {
      setError("Pick the GitHub repo this use case should change.");
      setSuccess(null);
      return;
    }
    setBusy(true);
    setError(null);
    setSuccess(null);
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
      setQueued(true);
      setSuccess(mock ? "Queued (mock)" : "Started");
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className={`panel use-case-form p-5 sm:p-6${queued ? " is-queued" : ""}`}>
      <div className="panel-label">New use case</div>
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
        onChange={(event) => {
          setRequest(event.target.value);
          if (success) setSuccess(null);
        }}
        rows={3}
        className="field mt-2"
        placeholder="I want to build a user registration referencing an Uber-like app"
        required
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
      {!request.trim() && !success && (
        <p className="mt-3 text-sm text-[var(--ink-muted)]">Enter a use case to submit.</p>
      )}
      {error && <p className="mt-3 text-sm text-[var(--route-red)]">{error}</p>}
      {success && (
        <p className="use-case-feedback" role="status">
          {success}
        </p>
      )}
      <button type="submit" disabled={!canSubmit} className="btn-navy mt-5 px-4 py-2.5 text-sm">
        {busy ? "Starting factory…" : mock ? "Queue use case" : "Start factory"}
      </button>
    </form>
  );
}
