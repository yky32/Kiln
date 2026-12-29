"use client";

import { useEffect, useState } from "react";
import type { FactoryHealth, RunsResponse } from "@kiln/types";
import { AppShell } from "../../components/AppShell";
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
  const [focus, setFocus] = useState<FactoryHealth["checks"][number]["name"] | null>(null);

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
        if (!cancelled) {
          setHealth(next);
          setFocus(next.checks[0]?.name ?? null);
        }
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

  const selected = health?.checks.find((check) => check.name === focus) ?? health?.checks[0] ?? null;
  const allOk = Boolean(health?.checks.every((check) => check.ok));

  return (
    <AppShell
      session={session}
      mock={mock}
      title="Health"
      action={<span className={allOk ? "health-ok" : "text-sm text-[var(--route-gold)]"}>{allOk ? "Everything is working" : "Some checks need a look"}</span>}
    >
      {error ? <div className="panel mb-4 p-4 text-sm text-[var(--route-red)]">{error}</div> : null}
      {health ? (
        <div className="health-grid">
          <section className="health-card">
            <div className="panel-label">Checks</div>
            <ul className="quiet-project-list">
              {health.checks.map((check) => (
                <li key={check.name}>
                  <button type="button" className="w-full text-left" onClick={() => setFocus(check.name)}>
                    <div className="font-semibold">{CHECK_LABEL[check.name]}</div>
                    <div className="quiet-lead-meta">{check.detail}</div>
                  </button>
                  <span className={check.ok ? "text-sm text-[var(--route-green)]" : "text-sm text-[var(--route-gold)]"}>
                    {check.ok ? "OK" : "Unreachable"}
                  </span>
                </li>
              ))}
            </ul>
          </section>
          <section className="health-card">
            <div className="panel-label">{selected ? CHECK_LABEL[selected.name] : "Check"}</div>
            <p className="quiet-evidence-value mt-2">{selected?.detail ?? "Pick a check."}</p>
            <p className="quiet-lead-meta mt-3">
              {mock ? "Mock mode. Connect kiln-core to read live health." : "Live checks from kiln-core, the agent, and GitHub."}
            </p>
          </section>
        </div>
      ) : (
        <p className="quiet-lead-meta">Checking health…</p>
      )}
    </AppShell>
  );
}
