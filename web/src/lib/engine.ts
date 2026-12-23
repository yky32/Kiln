import type { KilnEvent, WorkItem, WorkItemStatus, FixReason, Evidence, PullRequestSnapshot } from "./types";
import type { KilnStore } from "./store";

/**
 * Loop Engine — applies KilnEvents to the projection (ADR-005 five-state loop, ADR-006 GitHub is truth).
 *
 * Rules encoded here:
 *  - green is computed from evidence, never set by a role
 *  - loop-backs return to building and record fixReason
 *  - merged without green → merged_out_of_band (surfaced, never rewritten)
 */

export class LoopEngine {
  constructor(private store: KilnStore) {}

  /** Apply a normalized event. Returns the updated item (or null if ignored). */
  apply(e: KilnEvent): WorkItem | null {
    switch (e.kind) {
      case "pr_opened": return this.onOpened(e);
      case "pr_synchronize": return this.onSynchronize(e);
      case "pr_review": return this.onReview(e);
      case "pr_checks": return this.onChecks(e);
      case "pr_closed": return this.onClosed(e);
    }
  }

  /** Reconcile: project a full snapshot. Emits a correction event if status differs. */
  reconcile(s: PullRequestSnapshot): WorkItem | null {
    const existing = this.store.getItemByPr(s.repo, s.number);
    if (!existing) {
      if (s.state === "open") {
        return this.apply({ kind: "pr_opened", repo: s.repo, prNumber: s.number, title: s.title, branch: s.branch, at: s.updatedAt });
      }
      return null; // closed PR we never saw — not ours to track
    }

    // Compute what the status *should* be from the snapshot
    let target: WorkItemStatus = existing.status;
    if (s.merged) target = existing.status === "green" ? "merged" : "merged_out_of_band";
    else if (s.state === "closed") target = "stopped";
    else if (s.checksState === "fail") target = "building";
    else if (s.reviewState === "changes_requested") target = "building";
    else if (s.checksState === "pass" && s.reviewState === "approved") target = "green";
    else if (s.reviewState === "approved") target = "review"; // approved but checks pending
    else if (s.checksState === "pass") target = "review"; // checks pass, awaiting review
    else target = s.checksState === "pending" ? "ci" : "building";

    if (target === existing.status) return existing;

    // Record evidence from snapshot so the correction is attributable
    const ev = this.store.addEvidence({
      workItemId: existing.id, type: "ci",
      status: s.checksState === "fail" ? "fail" : s.checksState === "pass" ? "pass" : "pending",
      summary: `reconcile: checks=${s.checksState} review=${s.reviewState}`, createdAt: s.updatedAt,
    });
    const fixReason: FixReason | undefined =
      target === "building" ? (s.checksState === "fail" ? "ci" : s.reviewState === "changes_requested" ? "review" : undefined) : undefined;

    const updated: WorkItem = {
      ...existing,
      status: target,
      loopCount: target === "building" && existing.status !== "building" ? existing.loopCount + 1 : existing.loopCount,
      lastFixReason: fixReason ?? existing.lastFixReason,
      greenAt: target === "green" ? (existing.greenAt ?? s.updatedAt) : target === "merged" ? existing.greenAt : null,
      updatedAt: s.updatedAt,
    };
    this.store.upsertItem(updated);
    this.store.appendEvent({
      workItemId: existing.id, fromStatus: existing.status, toStatus: target, actorRole: "system",
      fixReason, evidenceId: ev.id, note: "reconcile", createdAt: s.updatedAt,
    });
    return updated;
  }

  // ---- Event handlers ----

  private onOpened(e: Extract<KilnEvent, { kind: "pr_opened" }>): WorkItem | null {
    const existing = this.store.getItemByPr(e.repo, e.prNumber);
    if (existing) return existing; // reopened PR — keep history
    const item: WorkItem = {
      id: `${e.repo}#${e.prNumber}`, repo: e.repo, prNumber: e.prNumber, title: e.title, branch: e.branch,
      status: "building", loopCount: 0, lastFixReason: null, blockers: [], createdAt: e.at, updatedAt: e.at, greenAt: null,
    };
    this.store.upsertItem(item);
    this.store.appendEvent({ workItemId: item.id, fromStatus: null, toStatus: "building", actorRole: "builder", createdAt: e.at });
    return item;
  }

  private onSynchronize(e: Extract<KilnEvent, { kind: "pr_synchronize" }>): WorkItem | null {
    const item = this.store.getItemByPr(e.repo, e.prNumber);
    if (!item) return null;
    // New commits after a loop-back: builder has pushed fixes → CI runs next
    if (item.status !== "building") return item;
    const updated = { ...item, updatedAt: e.at };
    this.store.upsertItem(updated);
    this.store.appendEvent({ workItemId: item.id, fromStatus: item.status, toStatus: "ci", actorRole: "builder", createdAt: e.at });
    return { ...updated, status: "ci" as WorkItemStatus };
  }

  private onReview(e: Extract<KilnEvent, { kind: "pr_review" }>): WorkItem | null {
    const item = this.store.getItemByPr(e.repo, e.prNumber);
    if (!item || ["merged", "merged_out_of_band", "stopped"].includes(item.status)) return null;

    const ev = this.store.addEvidence({
      workItemId: item.id, type: "review",
      status: e.state === "approved" ? "pass" : "fail",
      summary: e.state, createdAt: e.at,
    });

    if (e.state === "changes_requested") {
      return this.loopBack(item, "review", ev.id, e.at);
    }
    if (e.state === "approved") {
      return this.maybeGreen(item, ev.id, e.at);
    }
    return item; // dismissed — no transition
  }

  private onChecks(e: Extract<KilnEvent, { kind: "pr_checks" }>): WorkItem | null {
    const item = this.store.getItemByPr(e.repo, e.prNumber);
    if (!item || ["merged", "merged_out_of_band", "stopped"].includes(item.status)) return null;

    const ev = this.store.addEvidence({ workItemId: item.id, type: "ci", status: e.state === "fail" ? "fail" : "pass", summary: e.summary, createdAt: e.at });

    if (e.state === "fail") {
      return this.loopBack(item, "ci", ev.id, e.at);
    }
    return this.maybeGreen(item, ev.id, e.at);
  }

  private onClosed(e: Extract<KilnEvent, { kind: "pr_closed" }>): WorkItem | null {
    const item = this.store.getItemByPr(e.repo, e.prNumber);
    if (!item) return null;
    const target: WorkItemStatus = e.merged ? (item.status === "green" ? "merged" : "merged_out_of_band") : "stopped";
    const updated = { ...item, status: target, updatedAt: e.at };
    this.store.upsertItem(updated);
    this.store.appendEvent({
      workItemId: item.id, fromStatus: item.status, toStatus: target, actorRole: e.merged ? "human" : "system",
      note: e.merged ? (target === "merged_out_of_band" ? "merged on GitHub before Kiln observed green" : undefined) : "closed without merge", createdAt: e.at,
    });
    return updated;
  }

  // ---- Transitions ----

  private loopBack(item: WorkItem, reason: FixReason, evidenceId: string, at: string): WorkItem {
    const updated: WorkItem = { ...item, status: "building", loopCount: item.loopCount + 1, lastFixReason: reason, updatedAt: at, greenAt: null };
    this.store.upsertItem(updated);
    this.store.appendEvent({ workItemId: item.id, fromStatus: item.status, toStatus: "building", actorRole: "qa", fixReason: reason, evidenceId, createdAt: at });
    return updated;
  }

  /** Green is computed: CI pass + review approved. Never set by a role. */
  private maybeGreen(item: WorkItem, evidenceId: string, at: string): WorkItem {
    const ci = this.store.latestEvidence(item.id, "ci");
    const review = this.store.latestEvidence(item.id, "review");
    const ciPass = ci?.status === "pass";
    const reviewPass = review?.status === "pass";
    const target: WorkItemStatus = ciPass && reviewPass ? "green" : "review";
    const updated: WorkItem = { ...item, status: target, updatedAt: at, greenAt: target === "green" ? at : null };
    this.store.upsertItem(updated);
    this.store.appendEvent({ workItemId: item.id, fromStatus: item.status, toStatus: target, actorRole: "system", evidenceId, createdAt: at });
    return updated;
  }

  /** Metrics derived from the event log (METRICS.md). */
  metrics() {
    const items = this.store.listItems();
    const reachedGreen = items.filter((i) => i.greenAt);
    const loops = reachedGreen.map((i) => i.loopCount).sort((a, b) => a - b);
    const median = (xs: number[]) => (xs.length === 0 ? 0 : xs.length % 2 ? xs[(xs.length - 1) / 2] : (xs[xs.length / 2 - 1] + xs[xs.length / 2]) / 2);
    const timeToGreenH = reachedGreen.map((i) => (new Date(i.greenAt!).getTime() - new Date(i.createdAt).getTime()) / 3_600_000).sort((a, b) => a - b);

    const loopDist: Record<string, number> = { "0": 0, "1": 0, "2": 0, "3": 0, "4+": 0 };
    for (const i of reachedGreen) loopDist[i.loopCount >= 4 ? "4+" : String(i.loopCount)]++;

    return {
      count: items.length,
      medianLoopsToGreen: median(loops),
      medianTimeToGreenHours: median(timeToGreenH),
      inGreen: items.filter((i) => i.status === "green"),
      outOfBand: items.filter((i) => i.status === "merged_out_of_band").length,
      loopDist,
      byStatus: items.reduce<Record<string, number>>((acc, i) => { acc[i.status] = (acc[i.status] ?? 0) + 1; return acc; }, {}),
    };
  }
}
