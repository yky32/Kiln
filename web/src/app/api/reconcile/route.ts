import { NextResponse } from "next/server";
import { getStore } from "@/lib/store";
import { LoopEngine } from "@/lib/engine";
import { GitHubConnector } from "@/lib/connector/github";

/**
 * POST /api/reconcile — poll GitHub for every open PR in tracked repos and
 * correct the projection (ADR-007). Also the cold-start path: point Kiln at a
 * repo and the board builds from scratch. Read-only against GitHub.
 *
 * Protect with a cron secret (CRON_SECRET) if exposed publicly.
 */
export async function POST(req: Request) {
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret && req.headers.get("authorization") !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const token = process.env.GITHUB_TOKEN;
  if (!token) return NextResponse.json({ error: "GITHUB_TOKEN not configured" }, { status: 503 });

  const repos = (process.env.GITHUB_REPOS ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  if (repos.length === 0) return NextResponse.json({ error: "GITHUB_REPOS not configured" }, { status: 503 });

  const connector = new GitHubConnector(token, process.env.GITHUB_WEBHOOK_SECRET ?? "");
  const store = getStore();
  const engine = new LoopEngine(store);
  const report: Record<string, { fetched: number; corrected: number }> = {};

  for (const repo of repos) {
    const prs = await connector.listOpenPullRequests(repo);
    let corrected = 0;
    const seen = new Set<number>();
    for (const pr of prs) {
      seen.add(pr.number);
      const before = store.getItemByPr(pr.repo, pr.number);
      const after = engine.reconcile(pr);
      if (after && (!before || after.status !== before.status)) corrected++;
    }
    // Items on the board that are no longer open — confirm they closed and project the terminal state.
    // Without this, a merged PR vanishes from the open list and is never marked merged_out_of_band.
    for (const item of store.listItems()) {
      if (item.repo !== repo || seen.has(item.prNumber)) continue;
      if (["merged", "merged_out_of_band", "stopped"].includes(item.status)) continue;
      const snap = await connector.fetchPullRequest(item.repo, item.prNumber);
      if (snap) {
        const before = store.getItemByPr(item.repo, item.prNumber);
        const after = engine.reconcile(snap);
        if (after && before && after.status !== before.status) corrected++;
      }
    }
    report[repo] = { fetched: prs.length, corrected };
  }

  return NextResponse.json({ ok: true, report, at: new Date().toISOString() });
}
