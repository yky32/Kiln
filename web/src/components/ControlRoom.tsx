"use client";

import { useEffect, useMemo, useState } from "react";
import type { ControlLine, ControlTrain, Project, PullRequestGraph as PullRequestGraphBody, RunsResponse } from "@kiln/types";
import { FACTORY_STATIONS, StationHeader } from "./StationChrome";
import { HumanReview } from "./HumanReview";
import { PullRequestGraph } from "./PullRequestGraph";
import { MockConnectNotice } from "./MockConnectNotice";
import { SetupNav } from "./SetupNav";
import { UseCaseForm } from "./UseCaseForm";
import { CORE_URL, readError } from "../lib/core";
import { mockPullRequestGraph } from "../lib/mock";
import type { StoredSession } from "../lib/session";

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

function trainStateText(train: ControlTrain): string {
  if (train.status === "queued" || train.stage === "queued") return "Queued";
  if (train.waitingOnYou) return "Waiting";
  if (train.holdReasons.includes("check_failed")) return "Failed";
  if (train.held) return "Held";
  if (train.motion === "arrived") return "Arrived";
  return "Moving";
}

function trainTone(train: ControlTrain): "moving" | "held" | "failed" | "arrived" {
  if (train.holdReasons.includes("check_failed")) return "failed";
  if (train.held) return "held";
  if (train.motion === "arrived") return "arrived";
  return "moving";
}

function stationTone(trainsHere: ControlTrain[]): "idle" | "moving" | "held" | "failed" | "arrived" {
  if (trainsHere.some((train) => trainTone(train) === "failed")) return "failed";
  if (trainsHere.some((train) => train.held)) return "held";
  if (trainsHere.some((train) => train.motion === "moving")) return "moving";
  if (trainsHere.some((train) => train.motion === "arrived")) return "arrived";
  return "idle";
}

function trainFlagClass(train: ControlTrain, selected: boolean, joined: boolean): string {
  const tone = train.waitingOnYou ? "is-waiting" : `is-${trainTone(train)}`;
  return `line-train-flag ${tone}${selected ? " is-selected" : ""}${joined ? " is-joined" : ""}`;
}

function LineRoute({
  line,
  selected,
  joinedTrainId,
  onSelect,
}: {
  line: ControlLine;
  selected: ControlTrain | null;
  joinedTrainId?: string | null;
  onSelect: (id: string) => void;
}) {
  const selectedOnLine = selected && line.trains.some((train) => train.id === selected.id) ? selected : null;
  const last = FACTORY_STATIONS.length - 1;
  const progress = selectedOnLine ? selectedOnLine.station / last : 0;
  const trackTone = selectedOnLine ? trainTone(selectedOnLine) : "idle";

  return (
    <div className="line-route" role="list" aria-label={`${line.name} line`}>
      <div className="line-track" aria-hidden="true">
        {selectedOnLine && progress > 0 ? (
          <div className={`line-track-fill is-${trackTone}`} style={{ width: `${progress * 100}%` }} />
        ) : null}
      </div>
      {FACTORY_STATIONS.map((name, index) => {
        const trainsHere = line.trains.filter((train) => train.station === index);
        const tone = stationTone(trainsHere);
        const current = selectedOnLine?.station === index;
        const passed = selectedOnLine != null && index < selectedOnLine.station && trainsHere.length === 0;
        return (
          <div
            key={name}
            role="listitem"
            className={`line-stop${current ? " is-current" : ""}${trainsHere.length ? " is-occupied" : ""}`}
          >
            <span
              className={`station-dot${passed ? " done" : ""}${tone !== "idle" ? ` is-${tone}` : ""}`}
            />
            <span className="line-stop-name">{name}</span>
            <div className="line-stop-trains">
              {trainsHere.map((train) => (
                <button
                  key={train.id}
                  type="button"
                  className={trainFlagClass(train, selectedOnLine?.id === train.id, joinedTrainId === train.id)}
                  onClick={() => onSelect(train.id)}
                  title={train.request}
                >
                  <span className="line-train-name">{train.request}</span>
                  <span className="line-train-state">{trainStateText(train)}</span>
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
  projects = [],
  joinedTrainId = null,
  onSubmit,
}: {
  session: StoredSession;
  room: RunsResponse | null;
  error: string | null;
  mock?: boolean;
  projects?: Project[];
  joinedTrainId?: string | null;
  onSubmit: (input: { request: string; acceptanceExamples: string[]; projectId?: string; repo?: string }) => Promise<void>;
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

  useEffect(() => {
    const apply = () => {
      document.title = "Control room · Kiln";
    };
    apply();
    const timer = window.setTimeout(apply, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (joinedTrainId) setSelectedId(joinedTrainId);
  }, [joinedTrainId]);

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
        eyebrow={mock ? "Mock" : "Live"}
        session={session}
        mock={mock}
      />
      <main className="line-focus-page">
        <SetupNav current="room" />
        <header className="page-head line-focus-top">
          <div className="page-head-copy">
            <h1 className="page-title">Control room</h1>
          </div>
          <div className="line-focus-counts">
            <span>Trains <b>{trains.length}</b></span>
            <span className="text-[var(--route-blue)]">Moving <b>{moving.length}</b></span>
            <span className="text-[var(--route-gold)]">Held <b>{held.length}</b></span>
            <span className="text-[var(--route-red)]">Waiting <b>{waiting.length}</b></span>
          </div>
        </header>

        {mock && <MockConnectNotice compact />}

        {error && (
          <div className="panel mb-4 border-[var(--route-red)] p-4 text-sm text-[var(--route-red)]">Control room unavailable: {error}</div>
        )}

        {(lines.length ? lines : [{ id: "factory", name: "Factory", trains: [] }]).map((line) => {
          const selectedOnLine = selected && line.trains.some((train) => train.id === selected.id) ? selected : null;
          return (
            <section key={line.id} className="line-map mb-4">
              <div className="line-map-head">
                <h2 className="line-map-title">{line.name}</h2>
              </div>

              {line.trains.length === 0 ? (
                <>
                  <LineRoute line={line} selected={null} joinedTrainId={joinedTrainId} onSelect={setSelectedId} />
                  <p className="mt-4 text-center text-sm text-[var(--ink-muted)]">
                    No trains yet. Submit a use case to start the first run.
                  </p>
                </>
              ) : (
                <>
                  <LineRoute line={line} selected={selectedOnLine} joinedTrainId={joinedTrainId} onSelect={setSelectedId} />
                  {selectedOnLine && (
                    <>
                      <div className="line-hang" aria-hidden="true">
                        {FACTORY_STATIONS.map((name, index) => (
                          <div key={name}>{selectedOnLine.station === index ? <div className="line-stem" /> : null}</div>
                        ))}
                      </div>
                      <article
                        className={`line-ticket${selectedOnLine.waitingOnYou ? "" : selectedOnLine.held ? " is-held" : " is-plain"}${joinedTrainId === selectedOnLine.id ? " is-joined" : ""}`}
                      >
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                          <div className="min-w-0">
                            <h3 className="text-xl font-semibold tracking-tight">{selectedOnLine.request}</h3>
                            <p className="mt-1 text-sm text-[var(--ink-muted)]">
                              {trainStateText(selectedOnLine)}
                              {` · ${FACTORY_STATIONS[selectedOnLine.station] ?? "Build"}`}
                              {` · ${selectedOnLine.repo}`}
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
                          ) : null}
                        </div>

                        {selectedOnLine.waitingOnYou ? (
                          <HumanReview
                            train={selectedOnLine}
                            ciStatus={graph?.pullRequest.checksState === "none" ? selectedOnLine.ciStatus : (graph?.pullRequest.checksState ?? selectedOnLine.ciStatus)}
                          />
                        ) : selectedOnLine.error ? (
                          <p className="mt-3 text-sm text-[var(--route-red)]">{selectedOnLine.error}</p>
                        ) : null}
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
            />
          </div>
        ) : null}

        <div className="line-focus-below">
          <div className="min-w-0 flex-1">
            <UseCaseForm projects={projects} mock={mock} onSubmit={onSubmit} />
          </div>
        </div>

      </main>
    </div>
  );
}
