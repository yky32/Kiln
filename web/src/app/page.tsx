const stages = ["Building", "CI Checks", "AI Review", "Agent Fixes", "Green", "Human Merge"];

const workItems = [
  { id: "K-102", title: "Add role gate on merge", status: "review", loop: 2, role: "QA" },
  { id: "K-098", title: "Dashboard glass cards", status: "building", loop: 1, role: "Builder" },
  { id: "K-091", title: "Evidence panel", status: "green", loop: 0, role: "Human" },
];

const statusColor: Record<string, string> = {
  building: "bg-orange-500/20 text-orange-300 border-orange-500/30",
  review: "bg-amber-500/20 text-amber-300 border-amber-500/30",
  green: "bg-emerald-500/20 text-emerald-300 border-emerald-500/30",
};

export default function Home() {
  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <header className="mb-10 flex items-end justify-between">
        <div>
          <h1 className="text-4xl font-semibold tracking-tight">Kiln</h1>
          <p className="mt-1 text-zinc-400">Code, refined until green.</p>
        </div>
        <div className="glass px-4 py-2 text-sm text-zinc-300">Human · online</div>
      </header>

      <section className="glass glow mb-10 p-6">
        <h2 className="mb-4 text-sm uppercase tracking-widest text-zinc-400">Factory Loop</h2>
        <div className="flex flex-wrap items-center gap-2">
          {stages.map((s, i) => (
            <div key={s} className="flex items-center gap-2">
              <div className="glass px-4 py-2 text-sm">{s}</div>
              {i < stages.length - 1 && <span className="text-orange-400">→</span>}
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        {workItems.map((item) => (
          <article key={item.id} className="glass p-5">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs text-zinc-500">{item.id}</span>
              <span className={`rounded-full border px-2 py-0.5 text-xs ${statusColor[item.status]}`}>
                {item.status}
              </span>
            </div>
            <h3 className="mb-3 text-lg font-medium">{item.title}</h3>
            <div className="flex items-center justify-between text-sm text-zinc-400">
              <span>Loop {item.loop}</span>
              <span>{item.role}</span>
            </div>
          </article>
        ))}
      </section>
    </main>
  );
}
