"use client";

import dynamic from "next/dynamic";

const LoopScene = dynamic(() => import("../components/LoopScene"), {
  ssr: false,
  loading: () => <div className="h-80 w-full animate-pulse rounded-2xl bg-white/[0.03]" />,
});

const metrics = [
  { label: "Production Rate", value: "1,842", unit: "items/hr", change: "+8.7%", positive: true },
  { label: "Loop Efficiency", value: "92.4%", unit: "", change: "+3.1%", positive: true },
  { label: "OEE", value: "85.7%", unit: "", change: "+4.6%", positive: true },
  { label: "Energy Index", value: "0.68", unit: "", change: "-6.3%", positive: false },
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
          {["Overview", "Production", "Assets", "Analytics", "Alerts", "Settings"].map((item, i) => (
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
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            Live · Updated just now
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
                {m.change}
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
            <div className="text-[11px] uppercase tracking-widest text-zinc-400">Performance Trend</div>
            <div className="mt-5 h-32 rounded-2xl bg-gradient-to-r from-orange-500/20 via-orange-500/5 to-transparent" />
          </div>
          <div className="glass flex flex-col items-center justify-center p-6">
            <div className="text-[11px] uppercase tracking-widest text-zinc-400">Loop Health</div>
            <div className="mt-4 text-6xl font-semibold tracking-tighter text-orange-400">94</div>
            <div className="text-sm text-zinc-500">/100</div>
            <div className="mt-3 text-xs font-medium text-emerald-400">Excellent</div>
          </div>
        </section>
      </main>
    </div>
  );
}
