"use client";

import { useEffect, useState } from "react";
import type { ControlTrain, PullRequestGraph, RunsResponse, TrainDrawer as TrainDrawerBody } from "@kiln/types";
import { JobDrawer } from "../../components/JobDrawer";
import { JobsBoard } from "../../components/JobsBoard";
import { SetupNav } from "../../components/SetupNav";
import { StationHeader } from "../../components/StationChrome";
import { CORE_URL, readError } from "../../lib/core";
import { loadDrawer, loadRoom, sendTrainAnswer, sendTrainSteer, trainsOf } from "../../lib/factory";
import { answerMockQuestion, mockPullRequestGraph, mockRuns, steerMockTrain } from "../../lib/mock";
import { bootSetup } from "../../lib/setup";
import type { StoredSession } from "../../lib/session";

function pullRequestPath(train: ControlTrain): string | null {
  if (train.prNumber == null) return null;
  const [owner, repo] = train.repo.split("/");
  if (!owner || !repo) return null;
  return `/pull-requests/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/${train.prNumber}`;
}

export default function JobsPage() {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<StoredSession | null>(null);
  const [mock, setMock] = useState(false);
  const [room, setRoom] = useState<RunsResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [drawer, setDrawer] = useState<TrainDrawerBody | null>(null);
  const [drawerLoading, setDrawerLoading] = useState(false);
  const [graph, setGraph] = useState<PullRequestGraph | null>(null);

  useEffect(() => {
    document.title = "Jobs · Kiln";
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
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : String(err));
      }
      if (!cancelled) setReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const trains = trainsOf(room);
  const openTrain = openId ? trains.find((train) => train.id === openId) ?? null : null;

  useEffect(() => {
    if (!openTrain || !session) {
      setGraph(null);
      return;
    }
    if (mock) {
      setGraph(mockPullRequestGraph(openTrain));
      return;
    }
    const path = pullRequestPath(openTrain);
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
  }, [mock, openTrain, session]);

  useEffect(() => {
    if (!openTrain || !session) {
      setDrawer(null);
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
  }, [openTrain, session, mock, graph]);

  async function answer(train: ControlTrain, value: string) {
    if (!session) return;
    if (mock) {
      answerMockQuestion(train.id, value);
      setRoom(mockRuns(session));
      return;
    }
    await sendTrainAnswer(session, train, value, false);
  }

  async function steer(train: ControlTrain, input: { note?: string; interrupt?: boolean }) {
    if (!session) return;
    if (mock) {
      steerMockTrain(train.id, input.note ?? "", Boolean(input.interrupt));
      setRoom(mockRuns(session));
      return;
    }
    await sendTrainSteer(session, train, input, false);
  }

  if (!ready || !session) return null;

  return (
    <div className="flex min-h-screen flex-col">
      <StationHeader eyebrow={mock ? "Mock jobs" : "Jobs"} session={session} mock={mock} />
      <main className="quiet-page">
        <SetupNav current="jobs" mock={mock} />
        <header className="quiet-setup-head">
          <h1 className="quiet-lead-title">Jobs</h1>
          <p className="quiet-lead-meta">Runs by stage. The Factory line stays the control room. Open a train for timeline, evidence, and history.</p>
        </header>
        {error ? <div className="panel mb-4 border-[var(--route-red)] p-4 text-sm text-[var(--route-red)]">{error}</div> : null}
        <JobsBoard trains={trains} onOpen={setOpenId} />
      </main>
      {openTrain ? (
        <JobDrawer
          train={openTrain}
          drawer={drawer}
          loading={drawerLoading}
          onClose={() => setOpenId(null)}
          onAnswer={(value) => answer(openTrain, value)}
          onSteer={(input) => steer(openTrain, input)}
        />
      ) : null}
    </div>
  );
}
