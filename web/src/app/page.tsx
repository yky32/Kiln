const metrics = [
  { label: "Production Rate", value: "1,842", unit: "items/hr", change: "+8.7%" },
  { label: "Loop Efficiency", value: "92.4%", unit: "", change: "+3.1%" },
  { label: "OEE", value: "85.7%", unit: "", change: "+4.6%" },
  { label: "Energy Index", value: "0.68", unit: "", change: "-6.3%" },
];

const stages = [
  { name: "Building", status: "active" },
  { name: "CI Checks", status: "active" },
  { name: "AI Review", status: "active" },
  { name: "Agent Fixes", status: "idle" },
  { name: "Green", status: "idle" },
  { name: "Human Merge", status: "idle" },
];

export default function Home() {
  return (
    <div className="flex min-h-screen">
      {/* Sidebar */}
      <aside className="glass m-4 w-60 shrink-0 p-4">
        <div className="mb-8 flex items-center gap-3 px-2">
          <div className="h-8 w-8 rounded-full bg-orange-500/20 ring-1 ring-orange-500/40" />
          <div>
            <div className="font-semibold tracking-tight">Kiln</div>
            <div className="text-[10px] uppercase tracking-widest text-zinc-500">Industrial Intelligence</div>
          </div>
        </div>
        <nav className="space-y-1 text-sm">
          {["Overview", "Production", "Assets", "Analytics", "Alerts", "Settings"].map((item, i) => (
            <div
              key={item}
              className={`rounded-lg px-3 py-2 ${i === 0 ? "bg-orange-500/15 text-orange-300" : "text-zinc-400 hover:bg-white/5"}`}
            >
              {item}
            </div>
          ))}
        </nav>
      </aside>

      {/* Main */}
      <main className="flex-1 p-6">
        <header className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-semibold">Overview</h1>
            <p className="text-sm text-zinc-400">Real-time factory loop status</p>
          </div>
          <div className="glass px-3 py-1.5 text-xs text-zinc-300">Live · Updated just now</div>
        </header>

        {/* Metrics */}
        <section className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {metrics.map((m) => (
            <div key={m.label} className="glass p-4">
              <div className="text-xs uppercase tracking-wider text-zinc-500">{m.label}</div>
              <div className="mt-1 text-2xl font-semibold">
                {m.value} <span className="text-sm font-normal text-zinc-400">{m.unit}</span>
              </div>
              <div className={`mt-1 text-xs ${m.change.startsWith("+") ? "text-emerald-400" : "text-orange-400"}`}>{m.change}</div>
            </div>
          ))}
        </section>

        {/* Loop Visualization */}
        <section className="glass glow mb-6 p-6">
          <div className="mb-4 text-sm uppercase tracking-widest text-zinc-400">Factory Loop Visualization</div>
          <div className="flex flex-wrap items-center justify-center gap-3 py-6">
            {stages.map((s, i) => (
              <div key={s.name} className="flex items-center gap-3">
                <div className={`glass px-4 py-2 text-sm ${s.status === "active" ? "ring-1 ring-orange-500/50" : ""}`}>
                  {s.name}
                </div>
                {i < stages.length - 1 && <span className="text-orange-500/70">→</span>}
              </div>
            ))}
          </div>
        </section>

        {/* Bottom row */}
        <section className="grid gap-4 lg:grid-cols-3">
          <div className="glass p-5 lg:col-span-2">
            <div className="text-sm uppercase tracking-widest text-zinc-400">Performance Trend</div>
            <div className="mt-4 h-32 rounded-lg bg-gradient-to-r from-orange-500/10 to-transparent" />
          </div>
          <div className="glass p-5">
            <div className="text-sm uppercase tracking-widest text-zinc-400">Loop Health</div>
            <div className="mt-4 text-center text-4xl font-semibold text-orange-400">94<span className="text-lg text-zinc-500">/100</span></div>
            <div className="mt-2 text-center text-xs text-emerald-400">Excellent</div>
          </div>
        </section>
      </main>
    </div>
  );
}
