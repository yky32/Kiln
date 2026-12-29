"use client";

import { useEffect, useMemo, useState } from "react";
import type { ControlTrain, HoldReason, PullRequestGraph as PullRequestGraphBody, RunsResponse } from "@kiln/types";
import { FACTORY_STATIONS, FactoryLine, StationHeader } from "./StationChrome";
import { HumanReview } from "./HumanReview";
import { PullRequestGraph } from "./PullRequestGraph";
import { UseCaseForm } from "./UseCaseForm";
import { CORE_URL, readError } from "../lib/core";
import { mockPullRequestGraph } from "../lib/mock";
import type { StoredSession } from "../lib/session";

const HOLD_LABEL: Record<HoldReason, string> = {
  check_failed: "Check failed",
  review_open: "Review open",
  person_must_act: "Person must act",
};

const MOTION_CHIP: Record<ControlTrain["motion"], string> = {
  moving: "station-chip chip-blue",
  held: "station-chip chip-gold",
  arrived: "station-chip chip-green",
};

function holdText(train: ControlTrain): string {
  return train.holdReasons.map((reason) => HOLD_LABEL[reason]).join(" · ");
}

function loopText(train: ControlTrain): string | null {
  if (train.loopCount == null && train.loopLimit == null) return null;
  const count = train.loopCount ?? 0;
  const limit = train.loopLimit ?? 3;
  if (train.stage === "loop_limit" || (train.held && count >= limit && train.workItemStatus === "building")) {
    return `Loop ${count} of ${limit} · a person must act`;
  }
  if (count > 0) return `Loop ${count} of ${limit}`;
  return null;
}

function reviewText(train: ControlTrain): string | null {
  if (train.reviewerRan) {
    const verdict = train.reviewVerdict === "changes_requested" ? "requested changes" : train.reviewVerdict === "approved" ? "approved" : "ran";
    return train.reviewSummary ? `AI reviewer ${verdict}: ${train.reviewSummary}` : `AI reviewer ${verdict}`;
  }
  if (train.prNumber != null && !train.reviewerRan && train.station === 2 && train.stage !== "testing") {
    return train.stage === "reviewing" ? "AI reviewer is examining the change" : "Waiting for the AI reviewer";
  }
  return null;
}

function trainsOf(room: RunsResponse | null): ControlTrain[] {
  return room?.lines.flatMap((line) => line.trains) ?? [];
}

function pullRequestPath(train: ControlTrain): string | null {
  if (train.prNumber == null) return null;
  const [owner, repo] = train.repo.split("/");
  if (!owner || !repo) return null;
  return `/pull-requests/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/${train.prNumber}`;
}

function defaultTrainId(trains: ControlTrain[]): string | null {
  const waiting = trains.find((train) => train.waitingOnYou && train.prNumber != null);
  if (waiting) return waiting.id;
  const withPr = trains.find((train) => train.prNumber != null);
  return withPr?.id ?? null;
}

export function ControlRoom({
  session,
  room,
  error,
  mock = false,
  onSubmit,
  onSignOut,
}: {
  session: StoredSession;
  room: RunsResponse | null;
  error: string | null;
  mock?: boolean;
  onSubmit: (input: { request: string; acceptanceExamples: string[] }) => Promise<void>;
  onSignOut: () => void;
}) {
  const lines = room?.lines ?? [];
  const trains = trainsOf(room);
  const waiting = trains.filter((train) => train.waitingOnYou);
  const held = trains.filter((train) => train.held);
  const moving = trains.filter((train) => train.motion === "moving");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [graph, setGraph] = useState<PullRequestGraphBody | null>(null);
  const [graphError, setGraphError] = useState<string | null>(null);
  const [graphLoading, setGraphLoading] = useState(false);

  const selected = useMemo(() => {
    const id = selectedId && trains.some((train) => train.id === selectedId) ? selectedId : defaultTrainId(trains);
    return trains.find((train) => train.id === id) ?? null;
  }, [selectedId, room]);

  useEffect(() => {
    if (!selected || selected.prNumber == null) {
      setGraph(null);
      setGraphError(null);
      setGraphLoading(false);
      return;
    }
    if (mock) {
      setGraph(mockPullRequestGraph(selected));
      setGraphError(null);
      setGraphLoading(false);
      return;
    }
    const path = pullRequestPath(selected);
    if (!path) {
      setGraph(null);
      setGraphError("This train has no pull request path.");
      return;
    }
    let alive = true;
    setGraphLoading(true);
    fetch(`${CORE_URL}${path}`, {
      headers: { authorization: `Bearer ${session.token}` },
    })
      .then(async (response) => {
        if (!response.ok) throw new Error(await readError(response));
        return (await response.json()) as PullRequestGraphBody;
      })
      .then((body) => {
        if (!alive) return;
        setGraph(body);
        setGraphError(null);
      })
      .catch((err) => {
        if (!alive) return;
        setGraph(null);
        setGraphError(err instanceof Error ? err.message : String(err));
      })
      .finally(() => {
        if (alive) setGraphLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [mock, selected, session.token]);

  function openPullRequest(train: ControlTrain) {
    setSelectedId(train.id);
  }

  return (
    <div className="flex min-h-screen flex-col">
      <StationHeader
        eyebrow={mock ? "Mock control room" : "Live control room"}
        trailing={`${session.displayName} · Control room`}
      />
      <div className="flex flex-1 flex-col lg:flex-row">
        <aside className="panel m-3 flex shrink-0 flex-col p-4 lg:sticky lg:top-3 lg:m-4 lg:h-[calc(100vh-5.5rem)] lg:w-56">
          <div className="panel-label">This room</div>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex justify-between gap-3">
              <dt className="text-[var(--ink-muted)]">Trains</dt>
              <dd className="font-semibold">{trains.length}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-[var(--ink-muted)]">Moving</dt>
              <dd className="font-semibold text-[var(--route-blue)]">{moving.length}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-[var(--ink-muted)]">Held</dt>
              <dd className="font-semibold text-[var(--route-gold)]">{held.length}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-[var(--ink-muted)]">Waiting on you</dt>
              <dd className="font-semibold text-[var(--route-red)]">{waiting.length}</dd>
            </div>
          </dl>
          <div className="mt-4 space-y-3 border-t-2 border-[var(--navy)] pt-3 text-xs text-[var(--ink-muted)] lg:mt-auto">
            <div>
              <div className="font-semibold text-[var(--navy)]">{session.displayName}</div>
              {session.githubLogin && <div className="text-[var(--ink-muted)]">@{session.githubLogin}</div>}
              <button type="button" className="mt-1 hover:text-[var(--route-blue)]" onClick={onSignOut}>
                Sign out
              </button>
            </div>
            <div className="flex items-center gap-2">
              <span className={`h-2.5 w-2.5 rounded-full ${mock ? "bg-[var(--route-gold)]" : room?.live ? "bg-[var(--route-green)]" : "bg-[var(--route-gold)]"}`} />
              {mock ? "Mock data · kiln-core not connected" : room?.live ? "Connected to GitHub" : "GitHub not configured"}
            </div>
          </div>
        </aside>

        <main className="flex-1 space-y-6 p-3 sm:p-6">
          <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Control room</h1>
              <p className="mt-1.5 text-sm text-[var(--ink-muted)]">
                Every visible run is a train. Held trains wait on a check, a review, or a person. A waiting train shows the request, the CI result, the AI reviewer verdict, and retry notes when they exist. Open the GitHub pull request from that train. Merge stays on GitHub. Kiln never merges.
              </p>
            </div>
            <div className="panel flex items-center gap-2 px-3 py-2 text-xs">
              <span className={`h-2 w-2 rounded-full ${mock ? "bg-[var(--route-gold)]" : room?.live ? "bg-[var(--route-green)]" : "bg-[var(--route-gold)]"}`} />
              {mock ? "Mock trains · not live factory data" : room ? "Live trains from kiln-core" : "Loading trains"}
            </div>
          </header>

          {mock && (
            <div className="panel mock-banner p-4 text-sm">
              <div className="font-semibold">Mock control room</div>
              <p className="mt-1 text-[var(--ink-muted)]">
                kiln-core is unavailable, so this room shows mock trains and a sample pull request graph. Do not treat them as live factory data. When a public core URL is configured and reachable, Kiln uses the live control room and live GitHub data.
              </p>
            </div>
          )}

          {error && (
            <div className="panel border-[var(--route-red)] p-4 text-sm text-[var(--route-red)]">Control room unavailable: {error}</div>
          )}

          <section className={`panel p-5 sm:p-6 ${waiting.length ? "waiting-panel" : ""}`}>
            <div className="mb-4 flex items-center justify-between gap-3">
              <div className="panel-label">Waiting on you</div>
              <div className="text-xs text-[var(--ink-muted)]">{waiting.length} train{waiting.length === 1 ? "" : "s"}</div>
            </div>
            {waiting.length === 0 ? (
              <p className="text-sm text-[var(--ink-muted)]">Nothing is waiting on you. Held trains still appear on the line.</p>
            ) : (
              <ul className="divide-y-2 divide-[var(--navy)]">
                {waiting.map((train) => (
                  <li key={train.id} className="flex flex-col gap-3 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center">
                    <span className="station-chip chip-red">waiting on you</span>
                    <div className="min-w-0 flex-1">
                      <button type="button" className="text-left text-sm font-semibold" onClick={() => setSelectedId(train.id)}>
                        {train.request}
                      </button>
                      <div className="text-xs text-[var(--ink-muted)]">
                        {holdText(train)} · {FACTORY_STATIONS[train.station] ?? "Build"} · {train.repo}
                        {train.ciStatus ? ` · CI ${train.ciStatus}` : ""}
                        {loopText(train) ? ` · ${loopText(train)}` : ""}
                        {reviewText(train) ? ` · ${reviewText(train)}` : ""}
                      </div>
                    </div>
                    {train.prUrl ? (
                      <a
                        href={train.prUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="btn-navy shrink-0 px-3 py-1.5 text-xs"
                        onClick={() => openPullRequest(train)}
                      >
                        Open pull request
                      </a>
                    ) : (
                      <span className="shrink-0 text-xs text-[var(--ink-muted)]">Pull request pending</span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          {selected?.waitingOnYou && (
            <HumanReview
              train={selected}
              ciStatus={graph?.pullRequest.checksState === "none" ? selected.ciStatus : (graph?.pullRequest.checksState ?? selected.ciStatus)}
              ciSummary={
                graph && graph.pullRequest.checksState !== "none"
                  ? `GitHub checks ${graph.pullRequest.checksState}`
                  : selected.ciSummary
              }
            />
          )}

          {(selected?.prNumber != null || graphLoading || graphError) && (
            <PullRequestGraph
              graph={graph}
              error={graphError}
              loading={graphLoading}
              mock={mock}
              reviewerNote={selected ? reviewText(selected) : null}
            />
          )}

          {lines.map((line) => (
            <section key={line.id} className="panel p-5 sm:p-6">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                  <div className="panel-label">Line</div>
                  <h2 className="mt-1 text-xl font-semibold tracking-tight">{line.name}</h2>
                </div>
                <div className="text-xs text-[var(--ink-muted)]">
                  {line.trains.length} train{line.trains.length === 1 ? "" : "s"} · one project is one line
                </div>
              </div>
              {line.trains.length === 0 ? (
                <p className="py-6 text-center text-sm text-[var(--ink-muted)]">
                  No trains yet. Submit a use case to start the first run.
                </p>
              ) : (
                <ul className="space-y-4">
                  {line.trains.map((train) => (
                    <li
                      key={train.id}
                      className={`train-row ${train.waitingOnYou ? "is-waiting" : ""} ${train.held ? "is-held" : ""} ${selected?.id === train.id ? "is-selected" : ""}`}
                    >
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
                        <span className={`mt-0.5 shrink-0 ${train.waitingOnYou ? "station-chip chip-red" : MOTION_CHIP[train.motion]}`}>
                          {train.waitingOnYou ? "waiting on you" : train.motion}
                        </span>
                        <div className="min-w-0 flex-1">
                          <button type="button" className="text-left text-sm font-semibold" onClick={() => setSelectedId(train.id)}>
                            {train.request}
                          </button>
                          <div className="mt-1 text-xs text-[var(--ink-muted)]">
                            {train.requestedBy}
                            {train.mine ? " · yours" : ""}
                            {` · ${train.repo}`}
                            {train.prNumber ? ` · #${train.prNumber}` : ""}
                            {` · ${FACTORY_STATIONS[train.station] ?? train.stage}`}
                          </div>
                          <div className="mt-3">
                            <FactoryLine
                              currentIndex={train.station}
                              failed={train.holdReasons.includes("check_failed") || train.status === "failed"}
                              caption={
                                train.held
                                  ? `Held · ${holdText(train)}`
                                  : train.motion === "arrived"
                                    ? "Arrived"
                                    : train.lastFixReason && train.prNumber != null
                                      ? `Moving · retrying after ${train.lastFixReason === "ci" ? "CI" : "review"}`
                                      : `Moving · ${train.stage.replace(/_/g, " ")}`
                              }
                            />
                          </div>
                          {loopText(train) && <div className="mt-2 text-xs text-[var(--ink-muted)]">{loopText(train)}</div>}
                          {reviewText(train) && <div className="mt-2 text-xs text-[var(--ink-muted)]">{reviewText(train)}</div>}
                          {train.error && <div className="mt-2 text-xs text-[var(--route-red)]">{train.error}</div>}
                        </div>
                        {train.prUrl ? (
                          <a
                            href={train.prUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="btn-ghost shrink-0 px-3 py-1.5 text-xs"
                            onClick={() => openPullRequest(train)}
                          >
                            Open PR
                          </a>
                        ) : (
                          <span className="shrink-0 text-xs text-[var(--ink-muted)]">PR pending</span>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}

          <UseCaseForm onSubmit={onSubmit} />

          <p className="pb-4 text-xs text-[var(--ink-muted)]">Green is computed. Only a human merges, and merge stays on GitHub.</p>
        </main>
      </div>
    </div>
  );
}
