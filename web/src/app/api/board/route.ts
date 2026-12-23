import { NextResponse } from "next/server";
import { connection } from "next/server";
import { getStore } from "@/lib/store";
import { LoopEngine } from "@/lib/engine";

/** GET /api/board — items, recent events, metrics derived from the event log. */
export async function GET() {
  await connection(); // opt out of caching — board must reflect current projection
  const store = getStore();
  const engine = new LoopEngine(store);
  const items = store.listItems();
  const events = store.listEvents(undefined, 30).map((e) => ({
    ...e,
    item: items.find((i) => i.id === e.workItemId) ?? null,
  }));
  return NextResponse.json({ items, events, metrics: engine.metrics(), live: Boolean(process.env.GITHUB_TOKEN) });
}
