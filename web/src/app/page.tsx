"use client";

import dynamic from "next/dynamic";

const LoopScene = dynamic(() => import("../components/LoopScene"), {
  ssr: false,
  loading: () => <div className="h-80 w-full animate-pulse rounded-2xl bg-white/[0.03]" />,
});

const metrics = [
  { label: "Median loops to green", value: "1.0", unit: "loop", change: "-0.2", positive: true },
  { label: "Median time to green", value: "3h 40m", unit: "", change: "-25m", positive: true },
  { label: "Human intervention", value: "12%", unit: "of items", change: "-3.1%", positive: true },
  { label: "Review rejection", value: "38%", unit: "of reviews", change: "+4.2%", positive: false },
];

export default function Home() {
  return (
    <div className="flex min-h-screen gap-4 p-4">
      {/* Sidebar */}
      <aside className="glass flex w-60 shrink-0 flex-col p-6">
        <div className="mb-12 flex items-center gap-3.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-400 to-orange-600 text-sm font-bold shadow-lg shadow-orange-500/40">
            K
          </div>
          <div>
            <div className="text-lg font-semibold tracking-tight">Kiln</div>
            <div className="text-[10px] uppercase tracking-[0.22em] text-zinc-500">Code, refined</div>
          </div>
        </div>

        <nav className="flex-1 space-y-1.5 text-sm">
          {["Overview", "Work items", "Loop board", "Evidence", "Metrics", "Harness"].map((item, i) => (
            <div
              key={item}
              className={`nav-item rounded-xl px-4 py-2.5 ${i === 0 ? "active" : "text-zinc-400"}`}
            >
              {item}
            </div>
          ))}
        </nav>

        <div className="glass-subtle mt-auto p-3.5 text-xs text-zinc-400">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
            All systems operational
          </div>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 space-y-8 p-6">
        <header className="flex items-end justify-between">
          <div>
            <h1 className="text-4xl font-semibold tracking-tight">Overview</h1>
            <p className="mt-1.5 text-sm text-zinc-400">Real-time factory loop status</p>
          </div>
          <div className="glass-subtle flex items-center gap-2 px-4 py-2 text-xs text-zinc-300">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
            Mock data — awaiting GitHub ingestion
          </div>
        </header>

        {/* Metrics */}
        <section className="grid grid-cols-2 gap-5 lg:grid-cols-4">
          {metrics.map((m) => (
            <div key={m.label} className="glass metric-card p-5">
              <div className="text-[11px] uppercase tracking-widest text-zinc-500">{m.label}</div>
              <div className="mt-3 text-3xl font-semibold tracking-tight">
                {m.value}
                {m.unit && <span className="ml-1.5 text-sm font-normal text-zinc-400">{m.unit}</span>}
              </div>
              <div className={`mt-2 text-xs font-medium ${m.positive ? "text-emerald-400" : "text-orange-400"}`}>
                {m.change} <span className="font-normal text-zinc-500">vs last 7d</span>
              </div>
            </div>
          ))}
        </section>

        {/* 3D Loop — primary visual */}
        <section className="glass glow p-7">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <div className="text-[11px] uppercase tracking-widest text-zinc-400">Factory Loop</div>
              <div className="mt-0.5 text-sm text-zinc-300">Live process visualization</div>
            </div>
            <div className="text-xs text-zinc-500">Interactive</div>
          </div>
          <LoopScene />
        </section>

        {/* Bottom */}
        <section className="grid gap-5 lg:grid-cols-3">
          <div className="glass p-6 lg:col-span-2">
            <div className="flex items-center justify-between">
              <div className="text-[11px] uppercase tracking-widest text-zinc-400">Loops to green — distribution</div>
              <div className="text-xs text-zinc-500">last 50 items · mock</div>
            </div>
            <LoopDistribution />
            <div className="mt-8 flex items-center justify-between text-xs text-zinc-500">
              <span>0 loop — shipped first pass</span>
              <span>4+ loops — spec or builder problem</span>
            </div>
          </div>
          <div className="glass flex flex-col justify-center p-6">
            <div className="text-[11px] uppercase tracking-widest text-zinc-400">Awaiting human merge</div>
            <div className="mt-4 flex items-baseline gap-2">
              <span className="text-6xl font-semibold tracking-tighter text-orange-400">5</span>
              <span className="text-sm text-zinc-500">items in green</span>
            </div>
            <div className="mt-3 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-zinc-400">Oldest</span>
                <span className="text-amber-400">14h</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">Merged out of band</span>
                <span className="text-emerald-400">0 this week</span>
              </div>
            </div>
            <p className="mt-4 text-[11px] leading-relaxed text-zinc-500">
              Green is computed. Only a human merges. An item aging here is the factory waiting on a person, not on an agent.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}

function LoopDistribution() {
  // Mock: count of items by loop-backs needed before green
  const bars = [
    { loops: "0", count: 22 },
    { loops: "1", count: 15 },
    { loops: "2", count: 7 },
    { loops: "3", count: 4 },
    { loops: "4+", count: 2 },
  ];
  const max = Math.max(...bars.map((b) => b.count));
  const chartHeight = 96; // px — avoid % heights inside nested flex
  return (
    <div className="mt-5 flex items-end gap-3" style={{ height: chartHeight }}>
      {bars.map((b) => (
        <div
          key={b.loops}
          className="relative flex-1 rounded-t-md bg-gradient-to-t from-orange-500/70 to-orange-400/40"
          style={{ height: Math.max(4, (b.count / max) * chartHeight) }}
          title={`${b.count} items`}
        >
          <span className="absolute -bottom-5 left-0 right-0 text-center text-[11px] text-zinc-500">{b.loops}</span>
        </div>
      ))}
    </div>
  );
}
