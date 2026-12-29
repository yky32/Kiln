"use client";

import { useEffect, useMemo, useState } from "react";
import type { ControlLine, ControlTrain, HoldReason, PullRequestGraph as PullRequestGraphBody, RunsResponse } from "@kiln/types";
import { FACTORY_STATIONS, StationHeader } from "./StationChrome";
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
  const waiting = trains.find((train) => train.waitingOnYou);
  if (waiting) return waiting.id;
  const held = trains.find((train) => train.held);
  if (held) return held.id;
  return trains[0]?.id ?? null;
}

function stationNote(train: ControlTrain | undefined, index: number): string {
  if (!train) return index === 5 ? "On GitHub" : "";
  if (train.held) return `Held · ${holdText(train)}`;
  if (train.motion === "arrived") return "Arrived";
  if (index === 0) return "Done";
  return train.stage.replace(/_/g, " ");
}

function trainFlagClass(train: ControlTrain, selected: boolean): string {
  const motion = train.waitingOnYou ? "is-waiting" : train.held ? "is-held" : train.motion === "arrived" ? "is-arrived" : "is-moving";
  return `line-train-flag ${motion}${selected ? " is-selected" : ""}`;
}

function LineRoute({
  line,
  selected,
  onSelect,
}: {
  line: ControlLine;
  selected: ControlTrain | null;
  onSelect: (id: string) => void;
}) {
  const selectedOnLine = selected && line.trains.some((train) => train.id === selected.id) ? selected : null;
  const focusStation = selectedOnLine?.station ?? line.trains.find((train) => train.waitingOnYou)?.station ?? null;

  return (
    <div className="line-route" role="list" aria-label={`${line.name} line`}>
      {FACTORY_STATIONS.map((name, index) => {
        const trainsHere = line.trains.filter((train) => train.station === index);
        const current = focusStation === index;
        const heldHere = trainsHere.some((train) => train.held);
        const failedHere = trainsHere.some((train) => train.holdReasons.includes("check_failed") || train.status === "failed");
        const done = focusStation !== null && index < focusStation;
        const noteTrain = trainsHere.find((train) => train.id === selectedOnLine?.id) ?? trainsHere[0];
        return (
          <div
            key={name}
            role="listitem"
            className={`line-stop${current ? " is-current" : ""}${heldHere ? " is-held" : ""}`}
          >
            <span
              className={`station-dot${done ? " done" : ""}${current && !failedHere && !heldHere ? " current" : ""}${(current && (failedHere || heldHere)) || failedHere ? " failed" : ""}`}
            />
            <span className="line-stop-name">{name}</span>
            <span className="line-stop-note">{stationNote(noteTrain, index)}</span>
            <div className="line-stop-trains">
              {trainsHere.map((train) => (
                <button
                  key={train.id}
                  type="button"
                  className={trainFlagClass(train, selectedOnLine?.id === train.id)}
                  onClick={() => onSelect(train.id)}
                  title={train.request}
                >
                  {train.waitingOnYou ? "waiting on you" : train.motion}
                </button>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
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

  const liveLabel = mock ? "Mock trains · not live factory data" : room ? "Live trains from kiln-core" : "Loading trains";
  const githubLabel = mock ? "Mock data · kiln-core not connected" : room?.live ? "Connected to GitHub" : "GitHub not configured";
  const subtitle = waiting.length
    ? `One project is this line. ${waiting.length === 1 ? "A held train is waiting on you." : `${waiting.length} trains are waiting on you.`}`
    : "One project is this line. Each run is a train. Merge stays on GitHub.";

  return (
    <div className="flex min-h-screen flex-col">
      <StationHeader
        eyebrow={mock ? "Mock control room" : "Live control room"}
        trailing={`${session.displayName} · Control room`}
      />
      <main className="line-focus-page">
        <header className="line-focus-top">
          <div>
            <div className="panel-label">Line · {lines[0]?.name ?? "Factory"}</div>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight">Control room</h1>
            <p className="mt-1 text-sm text-[var(--ink-muted)]">{subtitle}</p>
          </div>
          <div>
            <div className="line-focus-counts">
              <span>Trains <b>{trains.length}</b></span>
              <span className="text-[var(--route-blue)]">Moving <b>{moving.length}</b></span>
              <span className="text-[var(--route-gold)]">Held <b>{held.length}</b></span>
              <span className="text-[var(--route-red)]">Waiting on you <b>{waiting.length}</b></span>
            </div>
            <div className="mt-2 flex flex-wrap items-center justify-start gap-3 text-xs text-[var(--ink-muted)] lg:justify-end">
              <span className="inline-flex items-center gap-2">
                <span className={`h-2 w-2 rounded-full ${mock ? "bg-[var(--route-gold)]" : room?.live ? "bg-[var(--route-green)]" : "bg-[var(--route-gold)]"}`} />
                {liveLabel} · {githubLabel}
              </span>
              <span>
                {session.displayName}
                {session.githubLogin ? ` · @${session.githubLogin}` : ""}
                {" · "}
                <button type="button" className="hover:text-[var(--route-blue)]" onClick={onSignOut}>
                  Sign out
                </button>
              </span>
            </div>
          </div>
        </header>

        {mock && (
          <div className="panel mock-banner mb-4 p-4 text-sm">
            <div className="font-semibold">Mock control room</div>
            <p className="mt-1 text-[var(--ink-muted)]">
              kiln-core is unavailable, so this room shows mock trains and a sample pull request graph. Do not treat them as live factory data. When a public core URL is configured and reachable, Kiln uses the live control room and live GitHub data.
            </p>
          </div>
        )}

        {error && (
          <div className="panel mb-4 border-[var(--route-red)] p-4 text-sm text-[var(--route-red)]">Control room unavailable: {error}</div>
        )}

        {(lines.length ? lines : [{ id: "factory", name: "Factory", trains: [] }]).map((line) => {
          const selectedOnLine = selected && line.trains.some((train) => train.id === selected.id) ? selected : null;
          return (
            <section key={line.id} className="line-map mb-4">
              <div className="mb-4 flex items-end justify-between gap-3 px-1">
                <div>
                  <div className="panel-label">Route</div>
                  <h2 className="mt-1 text-xl font-semibold tracking-tight">{line.name} · Request to Merge</h2>
                </div>
                <div className="text-xs text-[var(--ink-muted)]">
                  {line.trains.length} train{line.trains.length === 1 ? "" : "s"} on this line
                </div>
              </div>

              {line.trains.length === 0 ? (
                <>
                  <LineRoute line={line} selected={null} onSelect={setSelectedId} />
                  <p className="mt-4 text-center text-sm text-[var(--ink-muted)]">
                    No trains yet. Submit a use case to start the first run.
                  </p>
                </>
              ) : (
                <>
                  <LineRoute line={line} selected={selectedOnLine} onSelect={setSelectedId} />
                  {selectedOnLine && (
                    <>
                      <div className="line-hang" aria-hidden="true">
                        {FACTORY_STATIONS.map((name, index) => (
                          <div key={name}>{selectedOnLine.station === index ? <div className="line-stem" /> : null}</div>
                        ))}
                      </div>
                      <article
                        className={`line-ticket${selectedOnLine.waitingOnYou ? "" : selectedOnLine.held ? " is-held" : " is-plain"}`}
                      >
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                          <div className="min-w-0">
                            <div className="panel-label">
                              Selected train · {selectedOnLine.held ? "held" : selectedOnLine.motion} at {FACTORY_STATIONS[selectedOnLine.station] ?? "Build"}
                            </div>
                            <h3 className="mt-1 text-xl font-semibold tracking-tight">{selectedOnLine.request}</h3>
                            <p className="mt-1 text-sm text-[var(--ink-muted)]">
                              {selectedOnLine.requestedBy}
                              {selectedOnLine.mine ? " · yours" : ""}
                              {` · ${selectedOnLine.repo}`}
                              {selectedOnLine.held ? ` · ${holdText(selectedOnLine)}` : ""}
                              {loopText(selectedOnLine) ? ` · ${loopText(selectedOnLine)}` : ""}
                            </p>
                          </div>
                          {selectedOnLine.prUrl ? (
                            <a
                              href={selectedOnLine.prUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="btn-navy shrink-0 px-3 py-1.5 text-center text-xs"
                              onClick={() => openPullRequest(selectedOnLine)}
                            >
                              Open pull request
                            </a>
                          ) : (
                            <span className="shrink-0 text-xs text-[var(--ink-muted)]">Pull request pending</span>
                          )}
                        </div>

                        {selectedOnLine.waitingOnYou ? (
                          <HumanReview
                            train={selectedOnLine}
                            ciStatus={graph?.pullRequest.checksState === "none" ? selectedOnLine.ciStatus : (graph?.pullRequest.checksState ?? selectedOnLine.ciStatus)}
                            ciSummary={
                              graph && graph.pullRequest.checksState !== "none"
                                ? `GitHub checks ${graph.pullRequest.checksState}`
                                : selectedOnLine.ciSummary
                            }
                          />
                        ) : (
                          <div className="mt-3 space-y-2 text-sm">
                            {reviewText(selectedOnLine) && <p className="text-[var(--ink-muted)]">{reviewText(selectedOnLine)}</p>}
                            {selectedOnLine.error && <p className="text-[var(--route-red)]">{selectedOnLine.error}</p>}
                            {selectedOnLine.ciSummary && <p>CI · {selectedOnLine.ciSummary}</p>}
                          </div>
                        )}

                        <p className="mt-3 text-sm text-[var(--ink-muted)]">
                          Review the request and the evidence, then merge on GitHub. Kiln never merges.
                        </p>
                      </article>
                    </>
                  )}
                </>
              )}
            </section>
          );
        })}

        {selected?.prNumber != null || graphLoading || graphError ? (
          <div className="mb-4">
            <PullRequestGraph
              graph={graph}
              error={graphError}
              loading={graphLoading}
              mock={mock}
              reviewerNote={selected ? reviewText(selected) : null}
            />
          </div>
        ) : null}

        <div className="line-focus-below">
          <div className="min-w-0 flex-1">
            <UseCaseForm onSubmit={onSubmit} />
          </div>
        </div>

        <p className="mt-3 pb-2 text-xs text-[var(--ink-muted)]">Green is computed. Only a human merges, and merge stays on GitHub.</p>
      </main>
    </div>
  );
}
