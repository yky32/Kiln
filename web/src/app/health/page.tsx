"use client";

import { useEffect, useState } from "react";
import type { FactoryHealth, RunsResponse } from "@kiln/types";
import { SetupNav } from "../../components/SetupNav";
import { StationHeader } from "../../components/StationChrome";
import { loadFactoryHealth, loadRoom } from "../../lib/factory";
import { bootSetup } from "../../lib/setup";
import type { StoredSession } from "../../lib/session";

const CHECK_LABEL: Record<FactoryHealth["checks"][number]["name"], string> = {
  "kiln-core": "kiln-core",
  agent: "Agent",
  github: "GitHub",
};

export default function HealthPage() {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<StoredSession | null>(null);
  const [mock, setMock] = useState(false);
  const [health, setHealth] = useState<FactoryHealth | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    document.title = "Health · Kiln";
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

  return (
    <div className="flex min-h-screen flex-col">
      <StationHeader eyebrow={mock ? "Mock health" : "Health"} session={session} mock={mock} />
      <main className="quiet-page">
        <SetupNav current="health" mock={mock} />
        <header className="quiet-setup-head">
          <h1 className="quiet-lead-title">Spend and health</h1>
          <p className="quiet-lead-meta">Cost for this factory, and whether kiln-core, the agent, and GitHub are reachable.</p>
        </header>

        {error ? <div className="panel mb-4 border-[var(--route-red)] p-4 text-sm text-[var(--route-red)]">{error}</div> : null}

        {health ? (
          <>
            <section className="quiet-setup-list">
              <div className="panel-label">Spend</div>
              <p className="quiet-lead-title health-total">{health.spend.total}</p>
              <p className="quiet-lead-meta">{health.spend.note}</p>
              <ul className="quiet-project-list">
                {health.spend.lines.map((line) => (
                  <li key={line.name}>
                    <div>
                      <div className="font-semibold">{line.name}</div>
                      <div className="quiet-lead-meta">
                        {line.runs} run{line.runs === 1 ? "" : "s"}
                      </div>
                    </div>
                    <span>{line.amount}</span>
                  </li>
                ))}
              </ul>
            </section>

            <section className="quiet-setup-list health-checks">
              <div className="panel-label">Health</div>
              <ul className="quiet-project-list">
                {health.checks.map((check) => (
                  <li key={check.name}>
                    <div>
                      <div className="font-semibold">{CHECK_LABEL[check.name]}</div>
                      <div className="quiet-lead-meta">{check.detail}</div>
                    </div>
                    <span className={check.ok ? "text-sm text-[var(--route-green)]" : "text-sm text-[var(--route-gold)]"}>
                      {check.ok ? "Reachable" : "Unreachable"}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          </>
        ) : (
          <p className="quiet-lead-meta">Checking spend and health…</p>
        )}
      </main>
    </div>
  );
}
