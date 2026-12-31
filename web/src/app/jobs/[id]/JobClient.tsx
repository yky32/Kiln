"use client";

import { useEffect, useState } from "react";
import type { ControlTrain, PullRequestGraph, RunsResponse, TrainDrawer as TrainDrawerBody } from "@kiln/types";
import { AppShell } from "../../../components/AppShell";
import { JobDrawer } from "../../../components/JobDrawer";
import { CORE_URL, readError } from "../../../lib/core";
import { loadDrawer, loadRoom, sendArchitectureDecision, sendTrainAnswer, sendTrainSteer, trainsOf } from "../../../lib/factory";
import { answerMockQuestion, decideMockArchitecture, mockPullRequestGraph, mockRuns, steerMockTrain } from "../../../lib/mock";
import { bootSetup } from "../../../lib/setup";
import type { StoredSession } from "../../../lib/session";

function pullRequestPath(train: ControlTrain): string | null {
  if (train.prNumber == null) return null;
  const [owner, repo] = train.repo.split("/");
  if (!owner || !repo) return null;
  return `/pull-requests/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/${train.prNumber}`;
}

export function JobClient({ id }: { id: string }) {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<StoredSession | null>(null);
  const [mock, setMock] = useState(false);
  const [room, setRoom] = useState<RunsResponse | null>(null);
  const [drawer, setDrawer] = useState<TrainDrawerBody | null>(null);
  const [drawerLoading, setDrawerLoading] = useState(false);
  const [graph, setGraph] = useState<PullRequestGraph | null>(null);

  useEffect(() => {
    document.title = "Job · Kiln";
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
      try {
        const loaded = await loadRoom(boot.session, boot.mock);
        if (!cancelled) setRoom(loaded.room);
      } catch {
        if (!cancelled) setRoom(null);
      }
      if (!cancelled) setReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const train = trainsOf(room).find((item) => item.id === id) ?? null;

  useEffect(() => {
    if (!train || !session) {
      setGraph(null);
      return;
    }
    if (mock) {
      setGraph(mockPullRequestGraph(train));
      return;
    }
    const path = pullRequestPath(train);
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
        return (await response.json()) as PullRequestGraph;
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
  }, [mock, train, session]);

  useEffect(() => {
    if (!train || !session) {
      setDrawer(null);
      return;
    }
    let alive = true;
    setDrawerLoading(true);
    void loadDrawer(session, train, mock, graph).then((body) => {
      if (!alive) return;
      setDrawer(body);
      setDrawerLoading(false);
    });
    return () => {
      alive = false;
    };
  }, [train, session, mock, graph]);

  async function answer(value: string) {
    if (!session || !train) return;
    if (mock) {
      answerMockQuestion(train.id, value);
      setRoom(mockRuns(session));
      return;
    }
    await sendTrainAnswer(session, train, value, false);
  }

  async function architecture(input: { decision: "approve" | "send_back"; note?: string }) {
    if (!session || !train) return;
    if (mock) {
      decideMockArchitecture(train.id, input.decision, input.note ?? "");
      setRoom(mockRuns(session));
      return;
    }
    await sendArchitectureDecision(session, train, input, false);
    const loaded = await loadRoom(session, false);
    setRoom(loaded.room);
  }

  async function steer(input: { note?: string; interrupt?: boolean }) {
    if (!session || !train) return;
    if (mock) {
      steerMockTrain(train.id, input.note ?? "", Boolean(input.interrupt));
      setRoom(mockRuns(session));
      return;
    }
    await sendTrainSteer(session, train, input, false);
  }

  if (!ready || !session) return null;

  return (
    <AppShell session={session} mock={mock} title={train ? train.request : "Job"}>
      {train ? (
        <JobDrawer train={train} drawer={drawer} loading={drawerLoading} onAnswer={answer} onArchitecture={architecture} onSteer={steer} fullPage />
      ) : (
        <p className="quiet-lead-meta">That job is not on this board.</p>
      )}
    </AppShell>
  );
}
