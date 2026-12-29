"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import type {
  PrincipleGroup,
  Project,
  ReasoningBudget,
  ThinkingPlaybook,
  ThinkingProcess,
} from "@kiln/types";
import {
  DEFAULT_THINKING_PROCESS,
  PRINCIPLE_GROUPS,
  REASONING_BUDGETS,
  THINKING_PLAYBOOKS,
} from "../../../lib/thinking";
import { SetupNav } from "../../../components/SetupNav";
import { StationHeader } from "../../../components/StationChrome";
import { bootSetup, getThinkingProcess, listProjects, updateThinkingProcess } from "../../../lib/setup";
import type { StoredSession } from "../../../lib/session";

const GROUP_LABEL: Record<PrincipleGroup, string> = {
  core: "Core",
  architecture: "Architecture",
  verification: "Verification",
  delegation: "Delegation",
  meta: "Meta",
};

const PLAYBOOK_LABEL: Record<ThinkingPlaybook, string> = {
  auto: "Match the request",
  feature: "Feature",
  "bug-fix": "Bug fix",
  refactoring: "Refactoring",
  investigation: "Investigation",
};

const BUDGET_LABEL: Record<ReasoningBudget, string> = {
  large: "Large",
  medium: "Medium",
  small: "Small",
};

export default function ThinkingSetupPage() {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<StoredSession | null>(null);
  const [mock, setMock] = useState(false);
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectId, setProjectId] = useState("");
  const [process, setProcess] = useState<ThinkingProcess>(DEFAULT_THINKING_PROCESS);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  const selected = useMemo(
    () => projects.find((project) => project.id === projectId) ?? projects[0] ?? null,
    [projects, projectId],
  );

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
        setProcess(DEFAULT_THINKING_PROCESS);
        setReady(true);
        return;
      }
      try {
        const params = new URLSearchParams(window.location.search);
        const nextProjects = await listProjects(boot.session);
        if (cancelled) return;
        setProjects(nextProjects);
        const requested = params.get("project");
        const current = nextProjects.find((project) => project.id === requested) ?? nextProjects[0] ?? null;
        if (current) {
          setProjectId(current.id);
          const next = current.thinkingProcess ?? (await getThinkingProcess(boot.session, current.id));
          if (!cancelled) setProcess(next);
        }
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : String(err));
      }
      if (!cancelled) setReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  async function chooseProject(id: string) {
    setProjectId(id);
    setSaved(false);
    setError(null);
    if (!session || mock) return;
    try {
      setProcess(await getThinkingProcess(session, id));
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }

  function toggleGroup(group: PrincipleGroup) {
    setSaved(false);
    setProcess((current) => {
      const has = current.principleGroups.includes(group);
      const principleGroups = has
        ? current.principleGroups.filter((item) => item !== group)
        : [...current.principleGroups, group];
      return { ...current, principleGroups };
    });
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!session || mock || !selected) return;
    if (process.principleGroups.length === 0) {
      setError("Keep at least one principle group on.");
      return;
    }
    setBusy(true);
    setError(null);
    setSaved(false);
    try {
      const next = await updateThinkingProcess(session, selected.id, process);
      setProcess(next);
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  if (!ready || !session) return null;

  return (
    <div className="flex min-h-screen flex-col">
      <StationHeader eyebrow="Thinking process" trailing={`${session.displayName} · Thinking`} />
      <main className="line-focus-page">
        <SetupNav current="thinking" />
        <header className="mb-4">
          <div className="panel-label">Setup · Thinking</div>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">Thinking process</h1>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            The factory agent restates the request, matches a playbook, applies the principle groups you leave on, decides reversible choices, proves the change, and opens a pull request. It stops when a person must decide. Merge stays on GitHub.
          </p>
        </header>

        {mock && (
          <div className="panel mock-banner mb-4 p-4 text-sm">
            kiln-core is unavailable, so the thinking process cannot be saved. When core is reachable, the factory owner can configure it here.
          </div>
        )}

        <form onSubmit={submit} className="panel mb-4 p-5 sm:p-6">
          <div className="panel-label">Project</div>
          {projects.length === 0 ? (
            <p className="mt-3 text-sm text-[var(--ink-muted)]">Create a project first. One project is one line, and each line has its own thinking process.</p>
          ) : (
            <label className="mt-3 block" htmlFor="thinking-project">
              <select
                id="thinking-project"
                aria-label="Project"
                className="field"
                value={selected?.id ?? ""}
                onChange={(event) => void chooseProject(event.target.value)}
                disabled={mock || busy}
              >
                {projects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name}
                  </option>
                ))}
              </select>
            </label>
          )}

          <fieldset className="mt-5" disabled={mock || busy || !selected}>
            <legend className="text-xs font-semibold uppercase tracking-widest text-[var(--ink-muted)]">Playbook</legend>
            <div className="mt-2 flex flex-wrap gap-3">
              {THINKING_PLAYBOOKS.map((playbook) => (
                <label key={playbook} className="inline-flex items-center gap-2 text-sm">
                  <input
                    type="radio"
                    name="playbook"
                    checked={process.playbook === playbook}
                    onChange={() => {
                      setSaved(false);
                      setProcess((current) => ({ ...current, playbook }));
                    }}
                  />
                  {PLAYBOOK_LABEL[playbook]}
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className="mt-5" disabled={mock || busy || !selected}>
            <legend className="text-xs font-semibold uppercase tracking-widest text-[var(--ink-muted)]">Principle groups</legend>
            <div className="mt-2 flex flex-wrap gap-3">
              {PRINCIPLE_GROUPS.map((group) => (
                <label key={group} className="inline-flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={process.principleGroups.includes(group)}
                    onChange={() => toggleGroup(group)}
                  />
                  {GROUP_LABEL[group]}
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className="mt-5" disabled={mock || busy || !selected}>
            <legend className="text-xs font-semibold uppercase tracking-widest text-[var(--ink-muted)]">Reasoning budget</legend>
            <div className="mt-2 flex flex-wrap gap-3">
              {REASONING_BUDGETS.map((budget) => (
                <label key={budget} className="inline-flex items-center gap-2 text-sm">
                  <input
                    type="radio"
                    name="budget"
                    checked={process.reasoningBudget === budget}
                    onChange={() => {
                      setSaved(false);
                      setProcess((current) => ({ ...current, reasoningBudget: budget }));
                    }}
                  />
                  {BUDGET_LABEL[budget]}
                </label>
              ))}
            </div>
          </fieldset>

          <label className="mt-5 flex items-start gap-2 text-sm">
            <input
              type="checkbox"
              className="mt-1"
              checked={process.neverBlockOnHuman}
              disabled={mock || busy || !selected}
              onChange={(event) => {
                setSaved(false);
                setProcess((current) => ({ ...current, neverBlockOnHuman: event.target.checked }));
              }}
            />
            <span>Decide reversible choices and keep going. A person is asked only when a decision cannot be undone, or when product direction is missing.</span>
          </label>

          <label className="mt-3 flex items-start gap-2 text-sm">
            <input
              type="checkbox"
              className="mt-1"
              checked={process.proveItWorks}
              disabled={mock || busy || !selected}
              onChange={(event) => {
                setSaved(false);
                setProcess((current) => ({ ...current, proveItWorks: event.target.checked }));
              }}
            />
            <span>Prove the change on the real artifact before opening the pull request. A compile or a self-report is not proof.</span>
          </label>

          <label className="mt-5 block text-xs font-semibold uppercase tracking-widest text-[var(--ink-muted)]" htmlFor="owner-notes">
            Owner notes
          </label>
          <textarea
            id="owner-notes"
            className="field mt-2 min-h-28"
            value={process.ownerNotes}
            onChange={(event) => {
              setSaved(false);
              setProcess((current) => ({ ...current, ownerNotes: event.target.value }));
            }}
            placeholder="Working conventions this factory should follow"
            disabled={mock || busy || !selected}
          />

          {error && <p className="mt-3 text-sm text-[var(--route-red)]">{error}</p>}
          {saved && <p className="mt-3 text-sm text-[var(--route-green)]">Thinking process saved for this project.</p>}
          <button type="submit" disabled={mock || busy || !selected} className="btn-navy mt-5 px-4 py-2.5 text-sm">
            {busy ? "Saving…" : "Save thinking process"}
          </button>
        </form>
      </main>
    </div>
  );
}
