"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import type { BoardResponse, SignInOptions, UseCase } from "@kiln/types";
import { SignIn } from "../components/SignIn";
import { UseCaseForm } from "../components/UseCaseForm";
import { clearSession, readSession, writeSession, type StoredSession } from "../lib/session";

const LoopScene = dynamic(() => import("../components/LoopScene"), {
  ssr: false,
  loading: () => <div className="h-80 w-full animate-pulse rounded-2xl bg-white/[0.03]" />,
});

/** kiln-core's HTTP API. Web is a pure client — it holds no GitHub credential (ADR-009). */
const CORE_URL = process.env.NEXT_PUBLIC_CORE_URL ?? "http://localhost:8787";

type Board = BoardResponse;

const STATUS_STYLE: Record<string, string> = {
  building: "bg-zinc-500/15 text-zinc-300 border-zinc-500/30",
  ci: "bg-sky-500/15 text-sky-300 border-sky-500/30",
  review: "bg-violet-500/15 text-violet-300 border-violet-500/30",
  green: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  merged: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  stopped: "bg-zinc-500/10 text-zinc-500 border-zinc-500/20",
  merged_out_of_band: "bg-amber-500/15 text-amber-300 border-amber-500/30",
};

const USE_CASE_STYLE: Record<string, string> = {
  queued: "bg-zinc-500/15 text-zinc-300 border-zinc-500/30",
  starting: "bg-orange-500/15 text-orange-300 border-orange-500/30",
  building: "bg-zinc-500/15 text-zinc-300 border-zinc-500/30",
  testing: "bg-sky-500/15 text-sky-300 border-sky-500/30",
  opening_pr: "bg-violet-500/15 text-violet-300 border-violet-500/30",
  pr_open: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  failed: "bg-red-500/15 text-red-300 border-red-500/30",
};

const STATUS_ORDER = ["green", "building", "ci", "review", "merged_out_of_band", "stopped", "merged"];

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
      fetch(`${CORE_URL}/boards`)
        .then((r) => r.json())
        .then((b: Board) => {
          if (alive) {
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

  const metrics = m
    ? [
        { label: "Median loops to green", value: m.medianLoopsToGreen.toFixed(1), unit: "loop", sub: `${m.count} items tracked` },
        { label: "Median time to green", value: fmtDuration(m.medianTimeToGreenHours), unit: "", sub: "first push → green" },
        { label: "Human intervention", value: `${m.count ? Math.round(((m.byStatus.merged_out_of_band ?? 0) / m.count) * 100) : 0}%`, unit: "out of band", sub: "merged without green" },
        { label: "Review rejection", value: board?.items.some((i) => i.lastFixReason === "review") ? "seen" : "—", unit: "", sub: "loops from review" },
      ]
    : [];

  return (
    <div className="flex min-h-screen gap-4 p-4">
      <aside className="glass sticky top-4 flex h-[calc(100vh-2rem)] w-60 shrink-0 flex-col overflow-y-auto p-6">
        <div className="mb-12 flex items-center gap-3.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-400 to-orange-600 text-sm font-bold shadow-lg shadow-orange-500/40">K</div>
          <div>
            <div className="text-lg font-semibold tracking-tight">Kiln</div>
            <div className="text-[10px] uppercase tracking-[0.22em] text-zinc-500">Code, refined</div>
          </div>
        </div>
        <nav className="flex-1 space-y-1.5 text-sm">
          {["Overview", "Work items", "Loop board", "Evidence", "Metrics", "Harness"].map((item, i) => (
            <div key={item} className={`nav-item rounded-xl px-4 py-2.5 ${i === 0 ? "active" : "text-zinc-400"}`}>{item}</div>
          ))}
        </nav>
        <div className="glass-subtle mt-auto space-y-3 p-3.5 text-xs text-zinc-400">
          <div>
            <div className="text-zinc-200">{session.displayName}</div>
            {session.githubLogin && <div className="text-zinc-500">@{session.githubLogin}</div>}
            <button
              type="button"
              className="mt-1 text-zinc-500 hover:text-orange-300"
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
            <span className={`h-2 w-2 rounded-full ${board?.live ? "animate-pulse bg-emerald-400" : "bg-amber-400"}`} />
            {board?.live ? "Connected to GitHub" : "GitHub not configured"}
          </div>
        </div>
      </aside>

      <main className="flex-1 space-y-8 p-6">
        <header className="flex items-end justify-between">
          <div>
            <h1 className="text-4xl font-semibold tracking-tight">Overview</h1>
            <p className="mt-1.5 text-sm text-zinc-400">Submit a use case, watch the factory, merge only after green</p>
          </div>
          <div className={`glass-subtle flex items-center gap-2 px-4 py-2 text-xs ${board?.live ? "text-zinc-300" : "text-amber-300"}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${board?.live ? "bg-emerald-400" : "bg-amber-400"}`} />
            {board?.live ? "Live · reconciles every 5 min" : "Set GITHUB_TOKEN + GITHUB_REPOS to go live"}
          </div>
        </header>

        {error && (
          <div className="glass border-red-500/30 p-4 text-sm text-red-300">Board unavailable: {error}</div>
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

        <section className="glass p-6">
          <div className="mb-4 flex items-center justify-between">
            <div className="text-[11px] uppercase tracking-widest text-zinc-400">Factory runs</div>
            <div className="text-xs text-zinc-500">visible before a pull request exists</div>
          </div>
          {useCases.length === 0 ? (
            <p className="py-6 text-center text-sm text-zinc-500">No use cases yet. Sign in and submit a request to start the factory.</p>
          ) : (
            <ul className="divide-y divide-white/5">
              {useCases.map((item) => (
                <li key={item.id} className="flex items-start gap-4 py-3">
                  <span className={`mt-0.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${USE_CASE_STYLE[item.status] ?? ""}`}>
                    {item.status.replace(/_/g, " ")}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm">{item.request}</div>
                    <div className="mt-1 text-xs text-zinc-500">
                      {item.requestedBy} · {item.repo} · {item.stage}
                      {item.issueNumber ? ` · issue #${item.issueNumber}` : ""}
                    </div>
                    {item.error && <div className="mt-1 text-xs text-red-300">{item.error}</div>}
                    {(board?.runEvents ?? [])
                      .filter((event) => event.useCaseId === item.id)
                      .slice(0, 3)
                      .map((event) => (
                        <div key={event.id} className="mt-1 font-mono text-[11px] text-zinc-500">
                          {event.createdAt.slice(11, 19)} · {event.stage}
                          {event.note ? ` · ${event.note}` : ""}
                        </div>
                      ))}
                  </div>
                  {item.prUrl ? (
                    <a href={item.prUrl} target="_blank" rel="noreferrer" className="shrink-0 rounded-lg border border-white/10 px-3 py-1.5 text-xs text-zinc-300 hover:border-orange-500/40 hover:text-orange-300">
                      Open PR →
                    </a>
                  ) : (
                    <span className="shrink-0 text-xs text-zinc-600">PR pending</span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="grid grid-cols-2 gap-5 lg:grid-cols-4">
          {metrics.map((x) => (
            <div key={x.label} className="glass metric-card p-5">
              <div className="text-[11px] uppercase tracking-widest text-zinc-500">{x.label}</div>
              <div className="mt-3 text-3xl font-semibold tracking-tight">
                {x.value}
                {x.unit && <span className="ml-1.5 text-sm font-normal text-zinc-400">{x.unit}</span>}
              </div>
              <div className="mt-2 text-xs text-zinc-500">{x.sub}</div>
            </div>
          ))}
        </section>

        <section className="glass glow p-7">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <div className="text-[11px] uppercase tracking-widest text-zinc-400">Factory Loop</div>
              <div className="mt-0.5 text-sm text-zinc-300">building → ci → review → green → merged</div>
            </div>
            <div className="text-xs text-zinc-500">Interactive</div>
          </div>
          <LoopScene />
        </section>

        <section className="grid gap-5 lg:grid-cols-3">
          <div className="glass p-6 lg:col-span-2">
            <div className="flex items-center justify-between">
              <div className="text-[11px] uppercase tracking-widest text-zinc-400">Loops to green — distribution</div>
              <div className="text-xs text-zinc-500">{m?.count ?? 0} items · {board?.live ? "live" : "no data"}</div>
            </div>
            <LoopDistribution dist={m?.loopDist ?? {}} />
            <div className="mt-8 flex items-center justify-between text-xs text-zinc-500">
              <span>0 loop — shipped first pass</span>
              <span>4+ loops — spec or builder problem</span>
            </div>
          </div>
          <div className="glass flex flex-col justify-center p-6">
            <div className="text-[11px] uppercase tracking-widest text-zinc-400">Awaiting human merge</div>
            <div className="mt-4 flex items-baseline gap-2">
              <span className="text-6xl font-semibold tracking-tighter text-orange-400">{m?.inGreen.length ?? 0}</span>
              <span className="text-sm text-zinc-500">items in green</span>
            </div>
            <div className="mt-3 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-zinc-400">Oldest</span>
                <span className={hoursSince(oldestGreen) && parseInt(hoursSince(oldestGreen)!) >= 12 ? "text-amber-400" : "text-zinc-300"}>{hoursSince(oldestGreen) ?? "—"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">Merged out of band</span>
                <span className={(m?.outOfBand ?? 0) > 0 ? "text-amber-400" : "text-emerald-400"}>{m?.outOfBand ?? 0} total</span>
              </div>
            </div>
            <p className="mt-4 text-[11px] leading-relaxed text-zinc-500">Green is computed. Only a human merges. An item aging here is the factory waiting on a person.</p>
          </div>
        </section>

        <section className="glass p-6">
          <div className="mb-4 flex items-center justify-between">
            <div className="text-[11px] uppercase tracking-widest text-zinc-400">Work items</div>
            <div className="text-xs text-zinc-500">sorted: green first, then by state</div>
          </div>
          {sorted.length === 0 ? (
            <p className="py-8 text-center text-sm text-zinc-500">No pull requests yet. A run appears above as soon as the factory starts.</p>
          ) : (
            <ul className="divide-y divide-white/5">
              {sorted.map((i) => (
                <li key={i.id} className="flex items-center gap-4 py-3">
                  <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${STATUS_STYLE[i.status] ?? ""}`}>{i.status.replace(/_/g, " ")}</span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm">{i.title}</div>
                    <div className="text-xs text-zinc-500">{i.repo}#{i.prNumber} · {i.branch}{i.lastFixReason ? ` · last fix: ${i.lastFixReason}` : ""}</div>
                  </div>
                  <div className="shrink-0 text-right text-xs">
                    <div className="text-zinc-300">loop {i.loopCount}</div>
                    {i.status === "green" && i.greenAt && <div className="text-amber-400/80">green {hoursSince(i.greenAt)}</div>}
                  </div>
                  <a href={`https://github.com/${i.repo}/pull/${i.prNumber}`} target="_blank" rel="noreferrer" className="shrink-0 rounded-lg border border-white/10 px-3 py-1.5 text-xs text-zinc-300 hover:border-orange-500/40 hover:text-orange-300">
                    {i.status === "green" ? "Merge →" : "Open →"}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="glass p-6">
          <div className="mb-4 text-[11px] uppercase tracking-widest text-zinc-400">Recent events</div>
          {board?.events.length === 0 ? (
            <p className="text-sm text-zinc-500">No events.</p>
          ) : (
            <ul className="space-y-2 font-mono text-xs">
              {board?.events.map((e) => (
                <li key={e.id} className="flex gap-3 text-zinc-400">
                  <span className="shrink-0 text-zinc-600">{e.createdAt.slice(11, 19)}</span>
                  <span className="w-16 shrink-0 text-zinc-500">{e.actorRole}</span>
                  <span className="shrink-0">{e.fromStatus ?? "∅"} → <span className="text-zinc-200">{e.toStatus}</span></span>
                  {e.fixReason && <span className="text-orange-400/80">({e.fixReason})</span>}
                  {e.note && <span className="truncate text-zinc-500">{e.note}</span>}
                  <span className="truncate text-zinc-500">{e.item ? `${e.item.repo}#${e.item.prNumber} ${e.item.title}` : e.workItemId}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}

function LoopDistribution({ dist }: { dist: Record<string, number> }) {
  const keys = ["0", "1", "2", "3", "4+"];
  const max = Math.max(1, ...keys.map((k) => dist[k] ?? 0));
  const chartHeight = 96;
  const total = keys.reduce((a, k) => a + (dist[k] ?? 0), 0);
  return (
    <div className="mt-5 flex items-end gap-3" style={{ height: chartHeight }}>
      {keys.map((k) => {
        const n = dist[k] ?? 0;
        return (
          <div key={k} className="relative flex-1 rounded-t-md bg-gradient-to-t from-orange-500/70 to-orange-400/40" style={{ height: total ? Math.max(4, (n / max) * chartHeight) : 4 }} title={`${n} items`}>
            <span className="absolute -bottom-5 left-0 right-0 text-center text-[11px] text-zinc-500">{k}</span>
          </div>
        );
      })}
    </div>
  );
}
