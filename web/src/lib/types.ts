/**
 * Kiln core types — mirror docs/DATA_MODEL.md and docs/adr/ADR-007-git-connector.md.
 */

export type WorkItemStatus =
  | "building"
  | "ci"
  | "review"
  | "green"
  | "merged"
  | "stopped"
  | "merged_out_of_band";

export type FixReason = "ci" | "review";
export type ActorRole = "builder" | "qa" | "human" | "system";

export interface WorkItem {
  id: string;
  repo: string;
  prNumber: number;
  title: string;
  branch: string;
  status: WorkItemStatus;
  loopCount: number;
  lastFixReason: FixReason | null;
  blockers: string[];
  createdAt: string;
  updatedAt: string;
  greenAt: string | null;
}

export interface LoopEvent {
  id: string;
  workItemId: string;
  fromStatus: WorkItemStatus | null;
  toStatus: WorkItemStatus;
  actorRole: ActorRole;
  fixReason?: FixReason;
  evidenceId?: string;
  note?: string;
  createdAt: string;
}

export type EvidenceType = "ci" | "review" | "test" | "diff";

export interface Evidence {
  id: string;
  workItemId: string;
  type: EvidenceType;
  status: "pass" | "fail" | "pending";
  summary: string;
  link?: string;
  createdAt: string;
}

/** Normalized event from any forge connector. */
export type KilnEvent =
  | { kind: "pr_opened"; repo: string; prNumber: number; title: string; branch: string; at: string }
  | { kind: "pr_synchronize"; repo: string; prNumber: number; at: string }
  | { kind: "pr_review"; repo: string; prNumber: number; state: "approved" | "changes_requested" | "dismissed"; at: string }
  | { kind: "pr_checks"; repo: string; prNumber: number; state: "pass" | "fail" | "pending"; summary: string; at: string }
  | { kind: "pr_closed"; repo: string; prNumber: number; merged: boolean; at: string };

export interface PullRequestSnapshot {
  repo: string;
  number: number;
  title: string;
  branch: string;
  state: "open" | "closed";
  merged: boolean;
  mergedAt: string | null;
  checksState: "pass" | "fail" | "pending" | "none";
  reviewState: "approved" | "changes_requested" | "none";
  updatedAt: string;
}

/** One adapter per forge. Everything above is forge-agnostic. */
export interface GitConnector {
  readonly forge: "github" | "gitlab" | "gitea";
  verifyWebhook(headers: Headers, body: Uint8Array): Promise<boolean>;
  parseWebhook(event: string, payload: unknown): KilnEvent | null;
  fetchPullRequest(repo: string, number: number): Promise<PullRequestSnapshot | null>;
  listOpenPullRequests(repo: string): Promise<PullRequestSnapshot[]>;
}
