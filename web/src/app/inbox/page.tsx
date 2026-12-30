"use client";

import { useEffect, useMemo, useState } from "react";
import type { ControlTrain, RunsResponse } from "@kiln/types";
import { AppShell } from "../../components/AppShell";
import { JobDrawer } from "../../components/JobDrawer";
import { NeedsYou } from "../../components/NeedsYou";
import { loadDrawer, loadRoom, sendArchitectureDecision, sendTrainAnswer, sendTrainSteer, trainsOf } from "../../lib/factory";
import { answerMockQuestion, decideMockArchitecture, mockRuns, steerMockTrain } from "../../lib/mock";
import { bootSetup } from "../../lib/setup";
import type { StoredSession } from "../../lib/session";
import type { TrainDrawer as TrainDrawerBody } from "@kiln/types";

export default function InboxPage() {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<StoredSession | null>(null);
  const [mock, setMock] = useState(false);
  const [room, setRoom] = useState<RunsResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [focusId, setFocusId] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [drawer, setDrawer] = useState<TrainDrawerBody | null>(null);
  const [drawerLoading, setDrawerLoading] = useState(false);

  useEffect(() => {
    document.title = "Inbox · Kiln";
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

  const waiting = useMemo(() => trainsOf(room).filter((train) => train.waitingOnYou), [room]);
  const selected =
    waiting.find((train) => train.id === focusId) ??
    waiting.find((train) => train.humanQuestion) ??
    waiting[0] ??
    null;
  const openTrain = openId ? trainsOf(room).find((train) => train.id === openId) ?? null : null;

  useEffect(() => {
    if (!openTrain || !session) {
      setDrawer(null);
      return;
    }
    let alive = true;
    setDrawerLoading(true);
    void loadDrawer(session, openTrain, mock, null).then((body) => {
      if (!alive) return;
      setDrawer(body);
      setDrawerLoading(false);
    });
    return () => {
      alive = false;
    };
  }, [openTrain, session, mock]);

  async function answer(train: ControlTrain, value: string) {
    if (!session) return;
    if (mock) {
      answerMockQuestion(train.id, value);
      setRoom(mockRuns(session));
      return;
    }
    await sendTrainAnswer(session, train, value, false);
  }

  async function architecture(train: ControlTrain, input: { decision: "approve" | "send_back"; note?: string }) {
    if (!session) return;
    if (mock) {
      decideMockArchitecture(train.id, input.decision, input.note ?? "");
      setRoom(mockRuns(session));
      return;
    }
    await sendArchitectureDecision(session, train, input, false);
    const loaded = await loadRoom(session, false);
    setRoom(loaded.room);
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
    <AppShell session={session} mock={mock} title="Inbox">
      <div className="inbox-wrap">
        <div className="inbox-head">
          <span>Needs you</span>
          <span>
            {waiting.length} need you
          </span>
        </div>
        <div className="inbox-tabs" role="tablist" aria-label="Inbox items">
          {waiting.map((train) => (
            <button
              key={train.id}
              type="button"
              className={`inbox-tab${selected?.id === train.id ? " is-on" : ""}`}
              onClick={() => setFocusId(train.id)}
            >
              {train.architectureStatus === "proposed" || train.architectureStatus === "sent_back" ? "Plan" : train.humanQuestion ? "Question" : "PR"} · {train.request}
            </button>
          ))}
        </div>
        {error ? <div className="panel mb-4 p-4 text-sm text-[var(--route-red)]">{error}</div> : null}
        {selected ? (
          <NeedsYou
            key={selected.id}
            train={selected}
            onAnswer={(value) => answer(selected, value)}
            onArchitecture={(input) => architecture(selected, input)}
            onOpenTrain={() => setOpenId(selected.id)}
          />
        ) : (
          <div className="inbox-card">
            <h2 className="job-drawer-title">Nothing needs you</h2>
            <p className="quiet-lead-meta">Jobs waiting on a person will land here.</p>
          </div>
        )}
      </div>
      {openTrain ? (
        <JobDrawer
          train={openTrain}
          drawer={drawer}
          loading={drawerLoading}
          onClose={() => setOpenId(null)}
          onAnswer={(value) => answer(openTrain, value)}
          onArchitecture={(input) => architecture(openTrain, input)}
          onSteer={(input) => steer(openTrain, input)}
        />
      ) : null}
    </AppShell>
  );
}
