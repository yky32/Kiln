import type { GitConnector, KilnEvent, PullRequestSnapshot } from "../types";

/**
 * GitHub connector — read-only (ADR-007).
 *
 * Credentials:
 *   GITHUB_TOKEN           fine-grained PAT, pull_request:read + checks:read + contents:read
 *   GITHUB_WEBHOOK_SECRET   shared secret for webhook signature verification
 *
 * Kiln never writes to GitHub. No merge, no push, no labels, no comments.
 */

const API = "https://api.github.com";

type GHReview = { state: string; user?: { login?: string }; submitted_at?: string };
type GHCheckRun = { status: string; conclusion: string | null };

function checksToState(runs: GHCheckRun[]): "pass" | "fail" | "pending" | "none" {
  if (runs.length === 0) return "none";
  if (runs.some((r) => r.status !== "completed")) return "pending";
  if (runs.some((r) => r.conclusion === "failure" || r.conclusion === "cancelled" || r.conclusion === "timed_out")) return "fail";
  return "pass";
}

export class GitHubConnector implements GitConnector {
  readonly forge = "github" as const;

  constructor(
    private readonly token: string,
    private readonly webhookSecret: string,
  ) {}

  private async gh<T>(path: string): Promise<T> {
    const res = await fetch(`${API}${path}`, {
      headers: {
        Authorization: `Bearer ${this.token}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
      },
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`GitHub ${res.status} ${path}: ${await res.text()}`);
    return res.json() as Promise<T>;
  }

  /** HMAC-SHA256 over raw body with x-hub-signature-256. */
  async verifyWebhook(headers: Headers, body: Uint8Array): Promise<boolean> {
    const sig = headers.get("x-hub-signature-256") ?? "";
    if (!sig.startsWith("sha256=")) return false;
    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey("raw", enc.encode(this.webhookSecret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    // Copy into a fresh ArrayBuffer — TS narrows Uint8Array's buffer to ArrayBufferLike; subtle needs ArrayBuffer.
    const bodyBytes = new Uint8Array(body.byteLength);
    bodyBytes.set(body);
    const mac = await crypto.subtle.sign("HMAC", key, bodyBytes);
    const expected = "sha256=" + Array.from(new Uint8Array(mac)).map((b) => b.toString(16).padStart(2, "0")).join("");
    return timingSafeEqual(sig, expected);
  }

  parseWebhook(event: string, payload: unknown): KilnEvent | null {
    const p = payload as Record<string, unknown>;
    const pr = p.pull_request as Record<string, unknown> | undefined;
    const repo = (p.repository as { full_name?: string } | undefined)?.full_name;

    if (event === "pull_request" && pr && repo) {
      const number = pr.number as number;
      const action = p.action as string;
      const at = (pr.updated_at as string) ?? new Date().toISOString();
      if (action === "opened" || action === "reopened") {
        return { kind: "pr_opened", repo, prNumber: number, title: (pr.title as string) ?? "", branch: (pr.head as { ref: string }).ref, at };
      }
      if (action === "synchronize") return { kind: "pr_synchronize", repo, prNumber: number, at };
      if (action === "closed") return { kind: "pr_closed", repo, prNumber: number, merged: Boolean(pr.merged), at };
      if (action === "review_requested") return null;
    }

    if (event === "pull_request_review" && pr && repo) {
      const state = (p.review as { state?: string })?.state;
      if (state === "approved") return { kind: "pr_review", repo, prNumber: pr.number as number, state: "approved", at: (p.review as GHReview).submitted_at ?? new Date().toISOString() };
      if (state === "changes_requested") return { kind: "pr_review", repo, prNumber: pr.number as number, state: "changes_requested", at: (p.review as GHReview).submitted_at ?? new Date().toISOString() };
      if (state === "dismissed") return { kind: "pr_review", repo, prNumber: pr.number as number, state: "dismissed", at: new Date().toISOString() };
      return null;
    }

    if (event === "check_run" && repo) {
      const cr = p.check_run as { status: string; conclusion: string | null; pull_requests?: { number: number }[] };
      const prNumber = cr.pull_requests?.[0]?.number;
      if (!prNumber) return null; // check run not attached to a PR
      if (cr.status !== "completed") return null;
      const fail = cr.conclusion === "failure" || cr.conclusion === "cancelled" || cr.conclusion === "timed_out";
      return { kind: "pr_checks", repo, prNumber, state: fail ? "fail" : "pass", summary: `${cr.conclusion ?? cr.status}`, at: new Date().toISOString() };
    }

    return null;
  }

  async fetchPullRequest(repo: string, number: number): Promise<PullRequestSnapshot | null> {
    const pr = await this.gh<Record<string, unknown>>(`/repos/${repo}/pulls/${number}`);
    return this.snapshot(repo, pr);
  }

  async listOpenPullRequests(repo: string): Promise<PullRequestSnapshot[]> {
    const prs = await this.gh<Record<string, unknown>[]>(`/repos/${repo}/pulls?state=open&per_page=100`);
    const out: PullRequestSnapshot[] = [];
    for (const pr of prs) {
      const s = await this.snapshot(repo, pr);
      if (s) out.push(s);
    }
    return out;
  }

  private async snapshot(repo: string, pr: Record<string, unknown>): Promise<PullRequestSnapshot | null> {
    const number = pr.number as number;
    const sha = (pr.head as { sha: string }).sha;
    const [checksRaw, reviews] = await Promise.all([
      this.gh<{ check_runs?: GHCheckRun[] }>(`/repos/${repo}/commits/${sha}/check-runs`).catch(() => ({ check_runs: [] as GHCheckRun[] })),
      this.gh<GHReview[]>(`/repos/${repo}/pulls/${number}/reviews`).catch(() => [] as GHReview[]),
    ]);
    const runs = Array.isArray(checksRaw) ? checksRaw : (checksRaw.check_runs ?? []);
    const lastReview = [...reviews].reverse().find((r) => r.state === "APPROVED" || r.state === "CHANGES_REQUESTED");
    return {
      repo,
      number,
      title: (pr.title as string) ?? "",
      branch: (pr.head as { ref: string }).ref,
      state: pr.merged_at ? "closed" : ((pr.state as string) === "closed" ? "closed" : "open"),
      merged: Boolean(pr.merged_at),
      mergedAt: (pr.merged_at as string | null) ?? null,
      checksState: checksToState(runs),
      reviewState: !lastReview ? "none" : lastReview.state === "APPROVED" ? "approved" : "changes_requested",
      updatedAt: (pr.updated_at as string) ?? new Date().toISOString(),
    };
  }
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
