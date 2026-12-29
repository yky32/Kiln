"use client";

import { useEffect, useMemo, useState } from "react";
import type { ControlLine, ControlTrain, HoldReason, Project, RunsResponse } from "@kiln/types";
import { FACTORY_STATIONS, StationHeader } from "./StationChrome";
import { HumanReview } from "./HumanReview";
import { SetupNav } from "./SetupNav";
import { UseCaseForm } from "./UseCaseForm";
import type { StoredSession } from "../lib/session";

const HOLD_LABEL: Record<HoldReason, string> = {
  check_failed: "Check failed",
  review_open: "Review open",
  person_must_act: "Person must act",
};

function trainsOf(room: RunsResponse | null): ControlTrain[] {
  return room?.lines.flatMap((line) => line.trains) ?? [];
}

function defaultTrainId(trains: ControlTrain[]): string | null {
  const waiting = trains.find((train) => train.waitingOnYou);
  if (waiting) return waiting.id;
  const held = trains.find((train) => train.held);
  if (held) return held.id;
  return trains[0]?.id ?? null;
}

function trainStatus(train: ControlTrain): string {
  if (train.waitingOnYou) return "Waiting on you";
  if (train.holdReasons.includes("check_failed")) return "Check failed";
  if (train.holdReasons.includes("person_must_act")) return "Person must act";
  if (train.holdReasons.includes("review_open")) return "Review open";
  if (train.status === "queued" || train.stage === "queued") return "Queued";
  if (train.motion === "arrived") return "Arrived";
  if (train.held) return HOLD_LABEL[train.holdReasons[0] ?? "person_must_act"] ?? "Held";
  return "Moving";
}

function trainStatusTone(train: ControlTrain): "waiting" | "failed" | "held" | "moving" | "arrived" {
  if (train.waitingOnYou || train.holdReasons.includes("check_failed")) return train.waitingOnYou ? "waiting" : "failed";
  if (train.held) return "held";
  if (train.motion === "arrived") return "arrived";
  return "moving";
}

function stationTone(trainsHere: ControlTrain[]): "idle" | "moving" | "held" | "failed" | "arrived" {
  if (trainsHere.some((train) => train.waitingOnYou || train.holdReasons.includes("check_failed"))) return "failed";
  if (trainsHere.some((train) => train.held)) return "held";
  if (trainsHere.some((train) => train.motion === "moving")) return "moving";
  if (trainsHere.some((train) => train.motion === "arrived")) return "arrived";
  return "idle";
}

function stationName(train: ControlTrain): string {
  return FACTORY_STATIONS[train.station] ?? "Build";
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
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    const apply = () => {
      document.title = "Control room · Kiln";
    };
    apply();
    const timer = window.setTimeout(apply, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const selected = useMemo(() => {
    const id = selectedId && trains.some((train) => train.id === selectedId) ? selectedId : defaultTrainId(trains);
    return trains.find((train) => train.id === id) ?? null;
  }, [selectedId, room]);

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
              {selected.prUrl ? (
                <a href={selected.prUrl} target="_blank" rel="noreferrer" className="btn-navy quiet-open-pr">
                  Open pull request
                </a>
              ) : (
                <span className="quiet-pr-pending">PR pending</span>
              )}
            </div>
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
              onSelect={setSelectedId}
            />
          </section>
          );
        })}

        <UseCaseForm projects={projects} mock={mock} onSubmit={onSubmit} />
      </main>
    </div>
  );
}
