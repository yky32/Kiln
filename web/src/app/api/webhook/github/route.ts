import { NextRequest, NextResponse } from "next/server";
import { getStore } from "@/lib/store";
import { LoopEngine } from "@/lib/engine";
import { GitHubConnector } from "@/lib/connector/github";

/**
 * POST /api/webhook/github — GitHub webhook receiver (ADR-007).
 * Verifies HMAC, parses, applies to the projection. Read-only against GitHub.
 * Route is dynamic by construction: it reads request headers + body.
 */
export async function POST(req: NextRequest) {
  const secret = process.env.GITHUB_WEBHOOK_SECRET;
  const token = process.env.GITHUB_TOKEN;
  if (!secret || !token) {
    return NextResponse.json({ error: "GITHUB_WEBHOOK_SECRET / GITHUB_TOKEN not configured" }, { status: 503 });
  }

  const body = new Uint8Array(await req.arrayBuffer());
  const connector = new GitHubConnector(token, secret);
  if (!(await connector.verifyWebhook(req.headers, body))) {
    return NextResponse.json({ error: "invalid signature" }, { status: 401 });
  }

  const event = req.headers.get("x-github-event") ?? "";
  let payload: unknown;
  try { payload = JSON.parse(new TextDecoder().decode(body)); } catch { return NextResponse.json({ error: "bad json" }, { status: 400 }); }

  const kilnEvent = connector.parseWebhook(event, payload);
  if (!kilnEvent) return NextResponse.json({ ok: true, ignored: event });

  // Only track configured repos
  const repos = (process.env.GITHUB_REPOS ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  if (repos.length && !repos.includes("repo" in kilnEvent ? kilnEvent.repo : "")) {
    return NextResponse.json({ ok: true, ignored: "repo not tracked" });
  }

  const store = getStore();
  const engine = new LoopEngine(store);
  const item = engine.apply(kilnEvent);
  return NextResponse.json({ ok: true, item });
}
