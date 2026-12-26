"use client";

import { useEffect, useMemo, useState } from "react";
import type { BoardResponse, SignInOptions, UseCase } from "@kiln/types";
import { SignIn } from "../components/SignIn";
import { UseCaseForm } from "../components/UseCaseForm";
import { FACTORY_STATIONS, FactoryLine, StationHeader, stationIndexForUseCase } from "../components/StationChrome";
import { clearSession, readSession, writeSession, type StoredSession } from "../lib/session";

/** kiln-core's HTTP API. Web is a pure client — it holds no GitHub credential (ADR-009). */
const CORE_URL = process.env.NEXT_PUBLIC_CORE_URL ?? "http://localhost:8787";

type Board = BoardResponse;

const STATUS_STYLE: Record<string, string> = {
  building: "station-chip chip-navy",
  ci: "station-chip chip-blue",
  review: "station-chip chip-gold",
  green: "station-chip chip-green",
  merged: "station-chip chip-green",
  stopped: "station-chip chip-navy",
  merged_out_of_band: "station-chip chip-gold",
};

const USE_CASE_STYLE: Record<string, string> = {
  queued: "station-chip chip-gold",
  starting: "station-chip chip-gold",
  building: "station-chip chip-blue",
  testing: "station-chip chip-blue",
  opening_pr: "station-chip chip-gold",
  pr_open: "station-chip chip-green",
  failed: "station-chip chip-red",
};

const STATUS_ORDER = ["green", "building", "ci", "review", "merged_out_of_band", "stopped", "merged"];
const NAV_ITEMS = ["Overview", "Work items", "Loop board", "Evidence", "Metrics", "Harness"];

function hoursSince(iso: string | null): string | null {
  if (!iso) return null;
  const h = Math.floor((Date.now() - new Date(iso).getTime()) / 3_600_000);
  return h < 1 ? "<1h" : h < 24 ? `${h}h` : `${Math.floor(h / 24)}d`;
}

function fmtDuration(h: number): string {
  if (!h || !isFinite(h)) return "—";
  if (h < 1) return `${Math.round(h * 60)}m`;
  return `${Math.floor(h)}h ${Math.round((h % 1) * 60)}m`;
}

async function readError(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { error?: string };
    return body.error ?? `Request failed (${response.status})`;
  } catch {
    return `Request failed (${response.status})`;
  }
}

function sessionFromBody(body: { token: string; session: { id: string; displayName: string; githubLogin: string | null } }): StoredSession {
  return {
    token: body.token,
    displayName: body.session.displayName,
    sessionId: body.session.id,
    githubLogin: body.session.githubLogin,
  };
}

export default function Home() {
  const [session, setSession] = useState<StoredSession | null>(null);
  const [ready, setReady] = useState(false);
  const [board, setBoard] = useState<Board | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [signInOptions, setSignInOptions] = useState<SignInOptions | null>(null);
  const [signInError, setSignInError] = useState<string | null>(null);
  const [activeNav, setActiveNav] = useState("Overview");

  useEffect(() => {
    let cancelled = false;

    async function boot() {
      const params = new URLSearchParams(window.location.search);
      const ticket = params.get("githubTicket");
      const returnedError = params.get("signInError");
      if (ticket || returnedError) {
        window.history.replaceState({}, "", window.location.pathname);
      }
      if (returnedError) setSignInError(returnedError);

      try {
        const health = await fetch(`${CORE_URL}/health`);
        if (health.ok) {
          const body = (await health.json()) as { signIn?: SignInOptions };
          if (!cancelled) setSignInOptions(body.signIn ?? { github: false, local: false });
        } else if (!cancelled) {
          setSignInError("kiln-core is unavailable.");
        }
      } catch {
        if (!cancelled) setSignInError("kiln-core is unavailable.");
      }

      if (ticket) {
        try {
          const response = await fetch(`${CORE_URL}/sessions`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ ticket }),
          });
          if (!response.ok) throw new Error(await readError(response));
          const next = sessionFromBody(await response.json());
          writeSession(next);
          if (!cancelled) setSession(next);
        } catch (err) {
          if (!cancelled) setSignInError(err instanceof Error ? err.message : String(err));
        }
        if (!cancelled) setReady(true);
        return;
      }

      const stored = readSession();
      if (stored) {
        try {
          const response = await fetch(`${CORE_URL}/sessions/${stored.sessionId}`, {
            headers: { authorization: `Bearer ${stored.token}` },
          });
          if (response.ok) {
            const current = (await response.json()) as { id: string; displayName: string; githubLogin: string | null };
            const next = {
              token: stored.token,
              displayName: current.displayName,
              sessionId: current.id,
              githubLogin: current.githubLogin,
            };
            writeSession(next);
            if (!cancelled) setSession(next);
          } else {
            clearSession();
          }
        } catch {
          if (!cancelled) setSession(stored);
        }
      }
      if (!cancelled) setReady(true);
    }

    void boot();
    return () => {
      cancelled = true;
    };
  }, []);

  const activeRun = useMemo(
    () => (board?.useCases ?? []).some((item) => !["pr_open", "failed"].includes(item.status)),
    [board],
  );

  useEffect(() => {
    if (!session) return;
    let alive = true;
    const load = () =>
      fetch(`${CORE_URL}/boards`, {
        headers: { authorization: `Bearer ${session.token}` },
      })
        .then(async (r) => {
          if (r.status === 401) {
            clearSession();
            if (alive) {
              setSession(null);
              setBoard(null);
            }
            return null;
          }
          if (!r.ok) throw new Error(await readError(r));
          return (await r.json()) as Board;
        })
        .then((b) => {
          if (alive && b) {
            setBoard({
              ...b,
              useCases: b.useCases ?? [],
              runEvents: b.runEvents ?? [],
            });
            setError(null);
          }
        })
        .catch((e) => {
          if (alive) setError(String(e));
        });
    load();
    const t = setInterval(load, activeRun ? 3_000 : 15_000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [session, activeRun]);

  if (!ready) return null;

  if (!session) {
    return (
      <SignIn
        options={signInOptions}
        error={signInError}
        onGitHubSignIn={() => {
          const returnTo = window.location.origin;
          window.location.href = `${CORE_URL}/github-authorizations?returnTo=${encodeURIComponent(returnTo)}`;
        }}
        onSignedIn={async ({ displayName }) => {
          const response = await fetch(`${CORE_URL}/sessions`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ displayName }),
          });
          if (!response.ok) throw new Error(await readError(response));
          const next = sessionFromBody(await response.json());
          writeSession(next);
          setSession(next);
        }}
      />
    );
  }

  const m = board?.metrics;
  const sorted = [...(board?.items ?? [])].sort((a, b) => STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status));
  const oldestGreen = m?.inGreen.map((i) => i.greenAt).filter(Boolean).sort()[0] ?? null;
  const useCases = board?.useCases ?? [];
  const latestRun = useCases[0];
  const lineIndex = latestRun ? stationIndexForUseCase(latestRun.status, latestRun.stage) : null;
  const lineFailed = latestRun?.status === "failed";

  const metrics = m
    ? [
        { label: "Median loops to green", value: m.medianLoopsToGreen.toFixed(1), unit: "loop", sub: `${m.count} items tracked` },
        { label: "Median time to green", value: fmtDuration(m.medianTimeToGreenHours), unit: "", sub: "first push → green" },
        { label: "Human intervention", value: `${m.count ? Math.round(((m.byStatus.merged_out_of_band ?? 0) / m.count) * 100) : 0}%`, unit: "out of band", sub: "merged without green" },
        { label: "Review rejection", value: board?.items.some((i) => i.lastFixReason === "review") ? "seen" : "—", unit: "", sub: "loops from review" },
      ]
    : [];

  return (
    <div className="flex min-h-screen flex-col">
      <StationHeader
        eyebrow="Code, refined until green"
        trailing={`${session.displayName} · Factory line`}
      />
      <div className="flex flex-1 flex-col lg:flex-row">
        <aside className="panel m-3 flex shrink-0 flex-col p-4 lg:sticky lg:top-3 lg:m-4 lg:h-[calc(100vh-5.5rem)] lg:w-56">
          <nav className="flex flex-wrap gap-1 text-sm lg:flex-1 lg:flex-col lg:gap-1.5">
            {NAV_ITEMS.map((item) => (
              <button
                key={item}
                type="button"
                className={`nav-item px-3 py-2 text-left ${activeNav === item ? "active" : ""}`}
                onClick={() => setActiveNav(item)}
              >
                {item}
              </button>
            ))}
          </nav>
          <div className="mt-4 space-y-3 border-t-2 border-[var(--navy)] pt-3 text-xs text-[var(--ink-muted)] lg:mt-auto">
            <div>
              <div className="font-semibold text-[var(--navy)]">{session.displayName}</div>
              {session.githubLogin && <div className="text-[var(--ink-muted)]">@{session.githubLogin}</div>}
              <button
                type="button"
                className="mt-1 hover:text-[var(--route-blue)]"
                onClick={() => {
                  clearSession();
                  setSession(null);
                  setBoard(null);
                }}
              >
                Sign out
              </button>
            </div>
            <div className="flex items-center gap-2">
              <span className={`h-2.5 w-2.5 rounded-full ${board?.live ? "bg-[var(--route-green)]" : "bg-[var(--route-gold)]"}`} />
              {board?.live ? "Connected to GitHub" : "GitHub not configured"}
            </div>
          </div>
        </aside>

        <main className="flex-1 space-y-6 p-3 sm:p-6">
          <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Overview</h1>
              <p className="mt-1.5 text-sm text-[var(--ink-muted)]">Submit a use case, watch the factory, merge only after green</p>
            </div>
            <div className="panel flex items-center gap-2 px-3 py-2 text-xs">
              <span className={`h-2 w-2 rounded-full ${board?.live ? "bg-[var(--route-green)]" : "bg-[var(--route-gold)]"}`} />
              {board?.live ? "Live · reconciles every 5 min" : "Set GITHUB_TOKEN + GITHUB_REPOS to go live"}
            </div>
          </header>

          {error && (
            <div className="panel border-[var(--route-red)] p-4 text-sm text-[var(--route-red)]">Board unavailable: {error}</div>
          )}

          <UseCaseForm
            onSubmit={async ({ request, acceptanceExamples }) => {
              const response = await fetch(`${CORE_URL}/use-cases`, {
                method: "POST",
                headers: {
                  "content-type": "application/json",
                  authorization: `Bearer ${session.token}`,
                },
                body: JSON.stringify({ request, acceptanceExamples }),
              });
              if (response.status === 401) {
                clearSession();
                setSession(null);
                throw new Error("Sign in again to start the factory.");
              }
              if (!response.ok) throw new Error(await readError(response));
              const created = (await response.json()) as UseCase;
              setBoard((current) =>
                current
                  ? { ...current, useCases: [created, ...current.useCases.filter((item) => item.id !== created.id)] }
                  : current,
              );
            }}
          />

          <section className="panel p-5 sm:p-6">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div className="panel-label">Factory runs</div>
              <div className="text-xs text-[var(--ink-muted)]">visible before a pull request exists</div>
            </div>
            {useCases.length === 0 ? (
              <p className="py-6 text-center text-sm text-[var(--ink-muted)]">No use cases yet. Sign in and submit a request to start the factory.</p>
            ) : (
              <ul className="divide-y-2 divide-[var(--navy)]">
                {useCases.map((item) => {
                  const events = (board?.runEvents ?? []).filter((event) => event.useCaseId === item.id).slice(0, 3);
                  return (
                    <li key={item.id} className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-start">
                      <span className={`mt-0.5 shrink-0 self-start ${USE_CASE_STYLE[item.status] ?? "station-chip chip-navy"}`}>
                        {item.status.replace(/_/g, " ")}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-semibold">{item.request}</div>
                        <div className="mt-1 text-xs text-[var(--ink-muted)]">
                          {item.requestedBy} · {item.repo} · {item.stage}
                          {item.issueNumber ? ` · issue #${item.issueNumber}` : ""}
                        </div>
                        <div className="mt-3">
                          <FactoryLine
                            currentIndex={stationIndexForUseCase(item.status, item.stage)}
                            failed={item.status === "failed"}
                          />
                        </div>
                        {item.error && <div className="mt-2 text-xs text-[var(--route-red)]">{item.error}</div>}
                        {events.map((event) => (
                          <div key={event.id} className="mt-1 font-mono text-[11px] text-[var(--ink-muted)]">
                            {event.createdAt.slice(11, 19)} · {event.stage}
                            {event.note ? ` · ${event.note}` : ""}
                          </div>
                        ))}
                      </div>
                      {item.prUrl ? (
                        <a href={item.prUrl} target="_blank" rel="noreferrer" className="btn-ghost shrink-0 px-3 py-1.5 text-xs">
                          Open PR →
                        </a>
                      ) : (
                        <span className="shrink-0 text-xs text-[var(--ink-muted)]">PR pending</span>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {metrics.map((x) => (
              <div key={x.label} className="panel p-5">
                <div className="panel-label">{x.label}</div>
                <div className="metric-row mt-3">
                  <span className="metric-value">{x.value}</span>
                  {x.unit && <span className="metric-unit">{x.unit}</span>}
                </div>
                <div className="mt-2 text-xs text-[var(--ink-muted)]">{x.sub}</div>
              </div>
            ))}
          </section>

          <section className="panel p-5 sm:p-7">
            <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="panel-label">Factory Loop</div>
                <div className="mt-0.5 text-sm">
                  {latestRun
                    ? `Current station: ${FACTORY_STATIONS[lineIndex ?? 0]}`
                    : "building → ci → review → green → merged"}
                </div>
              </div>
              <div className="text-xs text-[var(--ink-muted)]">Station line</div>
            </div>
            <FactoryLine
              currentIndex={lineIndex}
              failed={lineFailed}
              caption={latestRun ? `${latestRun.request} · ${latestRun.stage}` : "Waiting for a factory run."}
            />
          </section>

          <section className="grid gap-4 lg:grid-cols-3">
            <div className="panel p-5 sm:p-6 lg:col-span-2">
              <div className="flex items-center justify-between gap-3">
                <div className="panel-label">Loops to green — distribution</div>
                <div className="text-xs text-[var(--ink-muted)]">{m?.count ?? 0} items · {board?.live ? "live" : "no data"}</div>
              </div>
              <LoopDistribution dist={m?.loopDist ?? {}} />
              <div className="mt-8 flex items-center justify-between text-xs text-[var(--ink-muted)]">
                <span>0 loop — shipped first pass</span>
                <span>4+ loops — spec or builder problem</span>
              </div>
            </div>
            <div className="panel flex flex-col justify-center p-5 sm:p-6">
              <div className="panel-label">Awaiting human merge</div>
              <div className="mt-4 flex items-baseline gap-2">
                <span className="text-6xl font-semibold tracking-tighter text-[var(--route-blue)]">{m?.inGreen.length ?? 0}</span>
                <span className="text-sm text-[var(--ink-muted)]">items in green</span>
              </div>
              <div className="mt-3 space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-[var(--ink-muted)]">Oldest</span>
                  <span className={hoursSince(oldestGreen) && parseInt(hoursSince(oldestGreen)!) >= 12 ? "text-[var(--route-gold)]" : ""}>{hoursSince(oldestGreen) ?? "—"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--ink-muted)]">Merged out of band</span>
                  <span className={(m?.outOfBand ?? 0) > 0 ? "text-[var(--route-gold)]" : "text-[var(--route-green)]"}>{m?.outOfBand ?? 0} total</span>
                </div>
              </div>
              <p className="mt-4 text-[11px] leading-relaxed text-[var(--ink-muted)]">Green is computed. Only a human merges. An item aging here is the factory waiting on a person.</p>
            </div>
          </section>

          <section className="panel p-5 sm:p-6">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div className="panel-label">Work items</div>
              <div className="text-xs text-[var(--ink-muted)]">sorted: green first, then by state</div>
            </div>
            {sorted.length === 0 ? (
              <p className="py-8 text-center text-sm text-[var(--ink-muted)]">No pull requests yet. A run appears above as soon as the factory starts.</p>
            ) : (
              <ul className="divide-y-2 divide-[var(--navy)]">
                {sorted.map((i) => (
                  <li key={i.id} className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center">
                    <span className={STATUS_STYLE[i.status] ?? "station-chip chip-navy"}>{i.status.replace(/_/g, " ")}</span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-semibold">{i.title}</div>
                      <div className="text-xs text-[var(--ink-muted)]">{i.repo}#{i.prNumber} · {i.branch}{i.lastFixReason ? ` · last fix: ${i.lastFixReason}` : ""}</div>
                    </div>
                    <div className="shrink-0 text-xs sm:text-right">
                      <div>loop {i.loopCount}</div>
                      {i.status === "green" && i.greenAt && <div className="text-[var(--route-gold)]">green {hoursSince(i.greenAt)}</div>}
                    </div>
                    <a href={`https://github.com/${i.repo}/pull/${i.prNumber}`} target="_blank" rel="noreferrer" className="btn-ghost shrink-0 px-3 py-1.5 text-xs">
                      {i.status === "green" ? "Merge →" : "Open →"}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="panel p-5 sm:p-6">
            <div className="panel-label mb-4">Recent events</div>
            {board?.events.length === 0 ? (
              <p className="text-sm text-[var(--ink-muted)]">No events.</p>
            ) : (
              <ul className="space-y-2 font-mono text-xs">
                {board?.events.map((e) => (
                  <li key={e.id} className="flex flex-wrap gap-3 text-[var(--ink-muted)]">
                    <span className="shrink-0">{e.createdAt.slice(11, 19)}</span>
                    <span className="w-16 shrink-0">{e.actorRole}</span>
                    <span className="shrink-0">{e.fromStatus ?? "∅"} → <span className="text-[var(--navy)]">{e.toStatus}</span></span>
                    {e.fixReason && <span className="text-[var(--route-gold)]">({e.fixReason})</span>}
                    {e.note && <span className="truncate">{e.note}</span>}
                    <span className="truncate">{e.item ? `${e.item.repo}#${e.item.prNumber} ${e.item.title}` : e.workItemId}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <p className="pb-4 text-xs text-[var(--ink-muted)]">Green is computed. Only a human merges.</p>
        </main>
      </div>
    </div>
  );
}

function LoopDistribution({ dist }: { dist: Record<string, number> }) {
  const keys = ["0", "1", "2", "3", "4+"];
  const max = Math.max(1, ...keys.map((k) => dist[k] ?? 0));
  const chartHeight = 96;
  const total = keys.reduce((a, k) => a + (dist[k] ?? 0), 0);
  return (
    <div className="mt-5 mb-8 flex items-end gap-3" style={{ height: chartHeight }}>
      {keys.map((k) => {
        const n = dist[k] ?? 0;
        return (
          <div key={k} className="bar-route relative flex-1" style={{ height: total ? Math.max(4, (n / max) * chartHeight) : 4 }} title={`${n} items`}>
            <span className="absolute -bottom-5 left-0 right-0 text-center text-[11px] text-[var(--ink-muted)]">{k}</span>
          </div>
        );
      })}
    </div>
  );
}
