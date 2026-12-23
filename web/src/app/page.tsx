"use client";

import dynamic from "next/dynamic";

const LoopScene = dynamic(() => import("../components/LoopScene"), {
  ssr: false,
  loading: () => <div className="h-72 w-full animate-pulse rounded-2xl bg-white/5" />,
});

const metrics = [
  { label: "Production Rate", value: "1,842", unit: "items/hr", change: "+8.7%", positive: true },
  { label: "Loop Efficiency", value: "92.4%", unit: "", change: "+3.1%", positive: true },
  { label: "OEE", value: "85.7%", unit: "", change: "+4.6%", positive: true },
  { label: "Energy Index", value: "0.68", unit: "", change: "-6.3%", positive: false },
];

export default function Home() {
  return (
    <div className="flex min-h-screen p-3 gap-3">
      {/* Sidebar */}
      <aside className="glass w-56 shrink-0 p-5 flex flex-col">
        <div className="mb-10 flex items-center gap-3">
          <div className="h-9 w-9 rounded-2xl bg-gradient-to-br from-orange-400 to-orange-600 flex items-center justify-center text-xs font-bold shadow-lg shadow-orange-500/30">K</div>
          <div>
            <div className="font-semibold text-lg tracking-tight">Kiln</div>
            <div className="text-[10px] uppercase tracking-[0.2em] text-zinc-500">Refined until green</div>
          </div>
        </div>
        <nav className="space-y-1.5 text-sm flex-1">
          {["Overview", "Production", "Assets", "Analytics", "Alerts", "Settings"].map((item, i) => (
            <div
              key={item}
              className={`nav-item rounded-xl px-3.5 py-2.5 ${i === 0 ? "active" : "text-zinc-400"}`}
            >
              {item}
            </div>
          ))}
        </nav>
        <div className="glass-subtle p-3 text-xs text-zinc-400">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            All systems operational
          </div>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 p-6 space-y-6">
        <header className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight">Overview</h1>
            <p className="mt-1 text-sm text-zinc-400">Real-time factory loop status</p>
          </div>
          <div className="glass-subtle px-4 py-2 text-xs text-zinc-300 flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            Live · Updated just now
          </div>
        </header>

        {/* Metrics */}
        <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {metrics.map((m) => (
            <div key={m.label} className="glass metric-card p-5">
              <div className="text-[11px] uppercase tracking-widest text-zinc-500">{m.label}</div>
              <div className="mt-2 text-2xl font-semibold tracking-tight">
                {m.value}
                {m.unit && <span className="ml-1 text-sm font-normal text-zinc-400">{m.unit}</span>}
              </div>
              <div className={`mt-2 text-xs font-medium ${m.positive ? "text-emerald-400" : "text-orange-400"}`}>{m.change}</div>
            </div>
          ))}
        </section>

        {/* 3D Loop */}
        <section className="glass glow p-6">
          <div className="mb-3 flex items-center justify-between">
            <div className="text-[11px] uppercase tracking-widest text-zinc-400">Factory Loop Visualization</div>
            <div className="text-xs text-zinc-500">Interactive</div>
          </div>
          <LoopScene />
        </section>

        {/* Bottom */}
        <section className="grid gap-4 lg:grid-cols-3">
          <div className="glass p-5 lg:col-span-2">
            <div className="text-[11px] uppercase tracking-widest text-zinc-400">Performance Trend</div>
            <div className="mt-4 h-28 rounded-2xl bg-gradient-to-r from-orange-500/15 via-orange-500/5 to-transparent" />
          </div>
          <div className="glass p-5 flex flex-col items-center justify-center">
            <div className="text-[11px] uppercase tracking-widest text-zinc-400">Loop Health</div>
            <div className="mt-3 text-5xl font-semibold text-orange-400 tracking-tight">94</div>
            <div className="text-xs text-zinc-500">/100</div>
            <div className="mt-2 text-xs font-medium text-emerald-400">Excellent</div>
          </div>
        </section>
      </main>
    </div>
  );
}
