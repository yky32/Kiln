"use client";

import { useEffect, useState } from "react";
import type { FactoryHealth, RunsResponse } from "@kiln/types";
import { AppShell } from "../../components/AppShell";
import { loadFactoryHealth, loadRoom } from "../../lib/factory";
import { bootSetup } from "../../lib/setup";
import type { StoredSession } from "../../lib/session";

export default function SpendPage() {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<StoredSession | null>(null);
  const [mock, setMock] = useState(false);
  const [health, setHealth] = useState<FactoryHealth | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    document.title = "Spend · Kiln";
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
        let room: RunsResponse | null = null;
        try {
          room = (await loadRoom(boot.session, boot.mock)).room;
        } catch {
          room = null;
        }
        const next = await loadFactoryHealth(boot.session, boot.mock, room);
        if (!cancelled) setHealth(next);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : String(err));
      }
      if (!cancelled) setReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!ready || !session) return null;

  const maxRuns = Math.max(...(health?.spend.lines.map((line) => line.runs) ?? [1]), 1);

  return (
    <AppShell session={session} mock={mock} title="Spend">
      {error ? <div className="panel mb-4 p-4 text-sm text-[var(--route-red)]">{error}</div> : null}
      {health ? (
        <>
          <p className="quiet-lead-meta mb-4">{health.spend.note}</p>
          <div className="spend-grid">
            <section className="spend-card">
              <div className="panel-label">Total spend</div>
              <p className="quiet-lead-title mt-2">{health.spend.total}</p>
              <p className="quiet-lead-meta">
                {health.spend.lines.reduce((sum, line) => sum + line.runs, 0)} runs on this board
              </p>
              <ul className="quiet-project-list">
                {health.spend.lines.map((line) => (
                  <li key={line.name}>
                    <div>
                      <div className="font-semibold">{line.name}</div>
                      <div className="quiet-lead-meta">
                        {line.runs} run{line.runs === 1 ? "" : "s"}
                      </div>
                      <div className="trace-bar">
                        <span style={{ width: `${(line.runs / maxRuns) * 100}%`, background: "#3b82f6" }} />
                      </div>
                    </div>
                    <span>{line.amount}</span>
                  </li>
                ))}
              </ul>
            </section>
            <section className="spend-card">
              <div className="panel-label">Spend by repository</div>
              <p className="quiet-lead-title mt-2">{health.spend.total}</p>
              <div className="spend-bars">
                {health.spend.lines.map((line) => (
                  <div key={line.name} className="spend-bar-col">
                    <div
                      className="spend-bar"
                      title={`${line.name} ${line.amount}`}
                      style={{ height: `${Math.max(18, (line.runs / maxRuns) * 100)}%` }}
                    />
                    <span className="quiet-lead-meta">{line.name}</span>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </>
      ) : (
        <p className="quiet-lead-meta">Checking spend…</p>
      )}
    </AppShell>
  );
}
