"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import type { Project } from "@kiln/types";

const SUGGESTS = ["Fix a bug", "Add tests", "Build a feature", "Upgrade a dependency"];

export function UseCaseForm({
  projects = [],
  mock = false,
  variant = "queue",
  onSubmit,
}: {
  projects?: Project[];
  mock?: boolean;
  variant?: "queue" | "composer";
  onSubmit: (input: {
    request: string;
    acceptanceExamples: string[];
    projectId?: string;
    repo?: string;
    apiSpec?: string;
  }) => Promise<void>;
}) {
  const [request, setRequest] = useState("");
  const [examples, setExamples] = useState("");
  const [apiSpec, setApiSpec] = useState("");
  const [showExamples, setShowExamples] = useState(false);
  const [showApiSpec, setShowApiSpec] = useState(false);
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

  const repos = selected?.repos ?? [];

  const canSubmit = Boolean(request.trim()) && !busy;

  useEffect(() => {
    if (!projects.length) return;
    if (!projects.some((project) => project.id === projectId)) {
      setProjectId(projects[0]!.id);
    }
  }, [projects, projectId]);

  useEffect(() => {
    const next = selected?.repos ?? [];
    if (!next.length) {
      setRepo("");
      return;
    }
    if (!next.includes(repo)) setRepo(next[0]!);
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
      setError("Describe the change.");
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
        ...(apiSpec.trim() ? { apiSpec: apiSpec.trim() } : {}),
      });
      setRequest("");
      setExamples("");
      setApiSpec("");
      setShowExamples(false);
      setQueued(true);
      setSuccess(mock ? "Queued (mock)" : "Started");
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  function chooseRepo(nextRepo: string, nextProjectId: string) {
    setProjectId(nextProjectId);
    setRepo(nextRepo);
  }

  if (variant === "composer") {
    return (
      <>
        <form onSubmit={submit} className={`composer${queued ? " is-queued" : ""}`}>
          <label className="sr-only" htmlFor="use-case-request">
            Use case
          </label>
          <textarea
            id="use-case-request"
            value={request}
            onChange={(event) => {
              setRequest(event.target.value);
              if (success) setSuccess(null);
            }}
            placeholder="Describe a change, and an agent turns it into a PR."
            required
          />
          <div className="composer-row">
            {projects.length > 0 ? (
              <select
                id="use-case-project"
                className="composer-chip"
                value={selected?.id ?? ""}
                onChange={(event) => setProjectId(event.target.value)}
                aria-label="Project"
              >
                {projects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name}
                  </option>
                ))}
              </select>
            ) : null}
            {repos.map((item) => (
              <button
                key={item}
                type="button"
                className={`composer-chip${repo === item ? " is-on" : ""}`}
                onClick={() => chooseRepo(item, selected?.id ?? projectId)}
              >
                {item}
              </button>
            ))}
            <button type="submit" disabled={!canSubmit} className="composer-send" aria-label={mock ? "Queue use case" : "Start factory"}>
              {busy ? "…" : "↑"}
            </button>
          </div>
          <button
            type="button"
            className="quiet-examples-toggle mt-2 text-xs text-[var(--ink-muted)]"
            onClick={() => setShowExamples((current) => !current)}
            aria-expanded={showExamples}
          >
            {showExamples ? "Hide acceptance examples" : "Acceptance examples (optional)"}
          </button>
            {showExamples ? (
            <textarea
              id="use-case-examples"
              value={examples}
              onChange={(event) => setExamples(event.target.value)}
              rows={3}
              className="quiet-field mt-2"
              placeholder="Optional. One example per line."
            />
          ) : null}
          <button
            type="button"
            className="quiet-examples-toggle mt-2 text-xs text-[var(--ink-muted)]"
            onClick={() => setShowApiSpec((current) => !current)}
            aria-expanded={showApiSpec}
          >
            {showApiSpec ? "Hide API spec" : "API spec (optional)"}
          </button>
          {showApiSpec ? (
            <textarea
              id="use-case-api-spec"
              value={apiSpec}
              onChange={(event) => setApiSpec(event.target.value)}
              rows={4}
              className="quiet-field mt-2"
              placeholder="Optional. OpenAPI, Swagger, or notes about an existing API."
            />
          ) : null}
          {error && <p className="mt-3 text-sm text-[var(--route-red)]">{error}</p>}
          {success && (
            <p className="use-case-feedback" role="status">
              {success}
            </p>
          )}
        </form>
        <div className="composer-suggest">
          {SUGGESTS.map((item) => (
            <button key={item} type="button" className="composer-chip" onClick={() => setRequest(item)}>
              {item}
            </button>
          ))}
        </div>
      </>
    );
  }

  return (
    <form onSubmit={submit} className={`quiet-queue${queued ? " is-queued" : ""}`}>
      <div className="panel-label">New use case</div>
      {projects.length > 0 && (
        <div className="quiet-queue-picks">
          <label className="sr-only" htmlFor="use-case-project">
            Project
          </label>
          <select
            id="use-case-project"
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
          {(selected?.repos.length ?? 0) > 1 && (
            <>
              <label className="sr-only" htmlFor="use-case-repo">
                GitHub repo
              </label>
              <select
                id="use-case-repo"
                className="quiet-field"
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
        </div>
      )}
      <div className="quiet-queue-row">
        <label className="sr-only" htmlFor="use-case-request">
          Use case
        </label>
        <input
          id="use-case-request"
          value={request}
          onChange={(event) => {
            setRequest(event.target.value);
            if (success) setSuccess(null);
          }}
          className="quiet-field"
          placeholder="Describe the next change"
          required
        />
        <button type="submit" disabled={!canSubmit} className="btn-ghost quiet-queue-submit">
          {busy ? "Starting factory…" : mock ? "Queue use case" : "Start factory"}
        </button>
      </div>
      <button
        type="button"
        className="quiet-examples-toggle mt-2 text-xs text-[var(--ink-muted)]"
        onClick={() => setShowApiSpec((current) => !current)}
        aria-expanded={showApiSpec}
      >
        {showApiSpec ? "Hide API spec" : "API spec (optional)"}
      </button>
      {showApiSpec ? (
        <textarea
          id="use-case-api-spec-queue"
          value={apiSpec}
          onChange={(event) => setApiSpec(event.target.value)}
          rows={3}
          className="quiet-field mt-2"
          placeholder="Optional. OpenAPI, Swagger, or notes about an existing API."
        />
      ) : null}
      {error && <p className="mt-3 text-sm text-[var(--route-red)]">{error}</p>}
      {success && (
        <p className="use-case-feedback" role="status">
          {success}
        </p>
      )}
    </form>
  );
}
