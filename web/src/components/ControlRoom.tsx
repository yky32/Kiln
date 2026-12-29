"use client";

import { useEffect, useMemo, useState } from "react";
import type { ControlLine, ControlTrain, Project, PullRequestGraph as PullRequestGraphBody, RunsResponse, TrainDrawer as TrainDrawerBody } from "@kiln/types";
import { FACTORY_STATIONS, StationHeader } from "./StationChrome";
import { HumanReview } from "./HumanReview";
import { JobDrawer } from "./JobDrawer";
import { NeedsYou } from "./NeedsYou";
import { SetupNav } from "./SetupNav";
import { UseCaseForm } from "./UseCaseForm";
import { CORE_URL, readError } from "../lib/core";
import { loadDrawer, sendTrainAnswer, sendTrainSteer, trainsOf } from "../lib/factory";
import { answerMockQuestion, mockPullRequestGraph, mockRuns, steerMockTrain } from "../lib/mock";
import type { StoredSession } from "../lib/session";

function defaultTrainId(trains: ControlTrain[]): string | null {
  const waiting = trains.find((train) => train.waitingOnYou);
  if (waiting) return waiting.id;
  const held = trains.find((train) => train.held);
  if (held) return held.id;
  return trains[0]?.id ?? null;
}

function trainStatus(train: ControlTrain): string {
  if (train.humanQuestion) return "Waiting on you";
  if (train.waitingOnYou) return "Waiting on you";
  if (train.holdReasons.includes("check_failed")) return "Check failed";
  if (train.holdReasons.includes("person_must_act")) return "Person must act";
  if (train.holdReasons.includes("review_open")) return "Review open";
  if (train.status === "queued" || train.stage === "queued") return "Queued";
  if (train.motion === "arrived") return "Arrived";
  if (train.held) return "Held";
  return "Moving";
}

function trainStatusTone(train: ControlTrain): "waiting" | "failed" | "held" | "moving" | "arrived" {
  if (train.waitingOnYou || train.humanQuestion || train.holdReasons.includes("check_failed")) {
    return train.waitingOnYou || train.humanQuestion ? "waiting" : "failed";
  }
  if (train.held) return "held";
  if (train.motion === "arrived") return "arrived";
  return "moving";
}

function stationTone(trainsHere: ControlTrain[]): "idle" | "moving" | "held" | "failed" | "arrived" {
  if (trainsHere.some((train) => train.waitingOnYou || train.humanQuestion || train.holdReasons.includes("check_failed"))) return "failed";
  if (trainsHere.some((train) => train.held)) return "held";
  if (trainsHere.some((train) => train.motion === "moving")) return "moving";
  if (trainsHere.some((train) => train.motion === "arrived")) return "arrived";
  return "idle";
}

function stationName(train: ControlTrain): string {
  return FACTORY_STATIONS[train.station] ?? "Build";
}

function pullRequestPath(train: ControlTrain): string | null {
  if (train.prNumber == null) return null;
  const [owner, repo] = train.repo.split("/");
  if (!owner || !repo) return null;
  return `/pull-requests/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/${train.prNumber}`;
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
  return (
    <div className="quiet-route" role="list" aria-label={`${line.name} line`}>
      <div className="quiet-track" aria-hidden="true" />
      {FACTORY_STATIONS.map((name, index) => {
        const trainsHere = line.trains.filter((train) => train.station === index);
        const tone = stationTone(trainsHere);
        const start = index === 0 && tone === "idle";
        const current = selected?.station === index;
        return (
          <div
            key={name}
            role="listitem"
            className={`quiet-stop${current ? " is-current" : ""}${trainsHere.length ? " is-occupied" : ""}`}
          >
            <span className={`station-dot${start ? " is-start" : ""}${tone !== "idle" ? ` is-${tone}` : ""}`} />
            <span className="quiet-stop-name">{name}</span>
            <div className="quiet-stop-trains">
              {trainsHere.map((train) => (
                <button
                  key={train.id}
                  type="button"
                  className={`quiet-train is-${trainStatusTone(train)}${selected?.id === train.id ? " is-selected" : ""}${joinedTrainId === train.id ? " is-joined" : ""}`}
                  onClick={() => onSelect(train.id)}
                  title={train.request}
                >
                  <span className="quiet-train-name">{train.request}</span>
                  <span className="quiet-train-status">{trainStatus(train)}</span>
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
  onRoomChange,
}: {
  session: StoredSession;
  room: RunsResponse | null;
  error: string | null;
  mock?: boolean;
  projects?: Project[];
  joinedTrainId?: string | null;
  onSubmit: (input: { request: string; acceptanceExamples: string[]; projectId?: string; repo?: string }) => Promise<void>;
  onRoomChange?: (room: RunsResponse) => void;
}) {
  const lines = room?.lines ?? [];
  const trains = trainsOf(room);
  const waiting = trains.filter((train) => train.waitingOnYou);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [drawerId, setDrawerId] = useState<string | null>(null);
  const [drawer, setDrawer] = useState<TrainDrawerBody | null>(null);
  const [drawerLoading, setDrawerLoading] = useState(false);
  const [graph, setGraph] = useState<PullRequestGraphBody | null>(null);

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
  }, [selectedId, trains]);

  const openTrain = drawerId ? trains.find((train) => train.id === drawerId) ?? null : null;

  useEffect(() => {
    if (!selected || selected.prNumber == null) {
      setGraph(null);
      return;
    }
    if (mock) {
      setGraph(mockPullRequestGraph(selected));
      return;
    }
    const path = pullRequestPath(selected);
    if (!path) {
      setGraph(null);
      return;
    }
    let alive = true;
    fetch(`${CORE_URL}${path}`, {
      headers: { authorization: `Bearer ${session.token}` },
    })
      .then(async (response) => {
        if (!response.ok) throw new Error(await readError(response));
        return (await response.json()) as PullRequestGraphBody;
      })
      .then((body) => {
        if (alive) setGraph(body);
      })
      .catch(() => {
        if (alive) setGraph(null);
      });
    return () => {
      alive = false;
    };
  }, [mock, selected, session.token]);

  useEffect(() => {
    if (!openTrain) {
      setDrawer(null);
      setDrawerLoading(false);
      return;
    }
    let alive = true;
    setDrawerLoading(true);
    void loadDrawer(session, openTrain, mock, graph).then((body) => {
      if (!alive) return;
      setDrawer(body);
      setDrawerLoading(false);
    });
    return () => {
      alive = false;
    };
  }, [openTrain, mock, session, graph]);

  function selectTrain(id: string) {
    setSelectedId(id);
  }

  async function answer(train: ControlTrain, value: string) {
    if (mock) {
      answerMockQuestion(train.id, value);
      onRoomChange?.(mockRuns(session));
      return;
    }
    await sendTrainAnswer(session, train, value, false);
  }

  async function steer(train: ControlTrain, input: { note?: string; interrupt?: boolean }) {
    if (mock) {
      steerMockTrain(train.id, input.note ?? "", Boolean(input.interrupt));
      onRoomChange?.(mockRuns(session));
      return;
    }
    await sendTrainSteer(session, train, input, false);
  }

  const selectedLine = selected ? lines.find((line) => line.trains.some((train) => train.id === selected.id)) : null;
  const lineLabel = lines.length > 1 ? (selectedLine?.name ?? `${lines.length} projects`) : (lines[0]?.name ?? "Factory");
  const leadEyebrow = selected?.waitingOnYou
    ? `Waiting on you · ${waiting.length} train${waiting.length === 1 ? "" : "s"}`
    : selected
      ? trainStatus(selected)
      : "Factory";

  return (
    <div className="flex min-h-screen flex-col">
      <StationHeader
        eyebrow={mock ? "Mock control room" : "Live control room"}
        session={session}
        mock={mock}
      />
      <main className="quiet-page">
        <SetupNav current="room" mock={mock} />

        {error && (
          <div className="panel mb-4 border-[var(--route-red)] p-4 text-sm text-[var(--route-red)]">Control room unavailable: {error}</div>
        )}

        {selected ? (
          <section className={`quiet-lead${selected.waitingOnYou ? " is-waiting" : ""}`} aria-label="Selected train">
            <div className="quiet-lead-top">
              <div className="min-w-0">
                <div className="panel-label">{leadEyebrow}</div>
                <h1 className="quiet-lead-title">{selected.request}</h1>
                <p className="quiet-lead-meta">
                  {selected.requestedBy}
                  {selected.mine ? " · yours" : ""}
                  {` · ${selected.repo}`}
                  {` · ${stationName(selected)}`}
                </p>
              </div>
              <div className="quiet-lead-actions">
                {selected.prUrl ? (
                  <a href={selected.prUrl} target="_blank" rel="noreferrer" className="btn-navy quiet-open-pr">
                    Open pull request
                  </a>
                ) : (
                  <span className="quiet-pr-pending">PR pending</span>
                )}
                <button type="button" className="btn-ghost quiet-open-pr" onClick={() => setDrawerId(selected.id)}>
                  Open train
                </button>
              </div>
            </div>
            {selected.waitingOnYou || selected.humanQuestion ? (
              <NeedsYou train={selected} onAnswer={(value) => answer(selected, value)} onOpenTrain={() => setDrawerId(selected.id)} />
            ) : null}
            <HumanReview train={selected} />
            {selected.prUrl ? (
              <p className="quiet-merge-note">Open the pull request, then merge on GitHub.</p>
            ) : null}
          </section>
        ) : (
          <section className="quiet-lead">
            <div className="panel-label">Factory</div>
            <h1 className="quiet-lead-title">No trains yet</h1>
            <p className="quiet-lead-meta">Queue a use case to start the first run.</p>
          </section>
        )}

        {(lines.length ? lines : [{ id: "factory", name: "Factory", trains: [] }]).map((line) => {
          const lineMoving = line.trains.filter((train) => train.motion === "moving").length;
          const lineHeld = line.trains.filter((train) => train.held).length;
          return (
          <section key={line.id} className="quiet-factory">
            <div className="quiet-factory-top">
              <h2 className="quiet-factory-name">{lines.length > 1 ? line.name : lineLabel}</h2>
              <p className="quiet-factory-count">
                {line.trains.length} train{line.trains.length === 1 ? "" : "s"}
                {` · ${lineMoving} moving · ${lineHeld} held`}
              </p>
            </div>
            <LineRoute
              line={line}
              selected={selected && line.trains.some((train) => train.id === selected.id) ? selected : null}
              joinedTrainId={joinedTrainId}
              onSelect={selectTrain}
            />
          </section>
          );
        })}

        <UseCaseForm projects={projects} mock={mock} onSubmit={onSubmit} />
      </main>

      {openTrain ? (
        <JobDrawer
          train={openTrain}
          drawer={drawer}
          loading={drawerLoading}
          onClose={() => setDrawerId(null)}
          onAnswer={(value) => answer(openTrain, value)}
          onSteer={(input) => steer(openTrain, input)}
        />
      ) : null}
    </div>
  );
}
