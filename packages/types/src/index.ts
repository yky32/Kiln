/**
 * @kiln/types — the contract shared by kiln-core, kiln-agent, and web.
 *
 * Every type here mirrors a section of docs/DATA_MODEL.md. Change them in the
 * same PR as the doc and the ADR that motivated the change (ADR-009).
 */

// ─── Work item ───────────────────────────────────────────────────────────────

export type WorkItemStatus =
  | "building"
  | "ci"
  | "review"
  | "green"
  | "merged"
  | "stopped"
  | "merged_out_of_band";

export type FixReason = "ci" | "review";

/**
 * Exactly two (ADR-008 §2). Neither is "the agent wants to ask something" —
 * an ambiguity produces a DecisionRecord and the agent proceeds.
 */
export type BlockerType = "verification-missing" | "agent-blocked";

export type Blocker = {
  type: BlockerType;
  /** The agent's own words about why it cannot proceed. Only for agent-blocked. */
  note?: string;
  openedAt: string;
};

export type Playbook =
  | "feature"
  | "bug-fix"
  | "refactoring"
  | "investigation"
  | "prototype"
  | "babysit"
  | "shipping";

export type WorkItem = {
  id: string;
  repo: string;
  prNumber: number;
  title: string;
  branch: string;
  status: WorkItemStatus;
  loopCount: number;
  lastFixReason: FixReason | null;
  blockers: Blocker[];
  playbook: Playbook;
  playbookStep: number;
  playbookStepCount: number;
  /** git patch-id of the head that reached green. Unchanged patch-id keeps the verdict. */
  greenPatchId: string | null;
  /** Features whose paths this PR touches. */
  featureRefs: string[];
  createdAt: string;
  updatedAt: string;
  greenAt: string | null;
};

// ─── Events ──────────────────────────────────────────────────────────────────

export type ActorRole = "builder" | "qa" | "human" | "system";

export type LoopEvent = {
  id: string;
  workItemId: string;
  fromStatus: WorkItemStatus | null;
  toStatus: WorkItemStatus;
  actorRole: ActorRole;
  fixReason?: FixReason;
  evidenceId?: string;
  note?: string;
  createdAt: string;
};

/** Normalized event from a forge. One shape per transition the engine knows. */
export type KilnEvent =
  | { kind: "pr_opened"; repo: string; prNumber: number; title: string; branch: string; at: string }
  | { kind: "pr_synchronize"; repo: string; prNumber: number; at: string; headSha: string }
  | { kind: "pr_review"; repo: string; prNumber: number; state: "approved" | "changes_requested" | "dismissed"; at: string }
  | { kind: "pr_checks"; repo: string; prNumber: number; state: "pass" | "fail" | "pending"; summary: string; at: string }
  | { kind: "pr_closed"; repo: string; prNumber: number; merged: boolean; at: string };

// ─── Evidence ────────────────────────────────────────────────────────────────

export type EvidenceType = "ci" | "review" | "test" | "diff" | "journey" | "tool";

export type Evidence = {
  id: string;
  workItemId: string;
  type: EvidenceType;
  status: "pass" | "fail" | "pending";
  summary: string;
  link?: string;
  featureRef?: string;
  /** The head SHA the evidence was produced at. Verdicts are per-head. */
  headSha?: string;
  /** For review: normalized rule key. Read by the Rules Ladder Detector (v3). */
  ruleKey?: string;
  createdAt: string;
};

// ─── Decision records ────────────────────────────────────────────────────────

export type DecisionOption = {
  id: string;
  label: string;
  consequence: string;
};

/** A fact about a call the agent already made. Not a request — nothing is pending. */
export type DecisionRecord = {
  id: string;
  workItemId: string;
  question: string;
  chosen: string;
  options: DecisionOption[];
  rationale: string;
  source: "pr-tradeoffs";
  createdAt: string;
  headSha: string;
};

// ─── Feature map ─────────────────────────────────────────────────────────────

export type JourneyStep = {
  n: number;
  action: string;
  command: string;
  expect: string;
};

export type FeatureEntry = {
  ref: string;
  title: string;
  subFeatures: string[];
  howToReach: string[];
  journey: JourneyStep[];
  gotchas: string[];
  paths: string[];
  lastJourneyAt: string | null;
  lastJourneyHead: string | null;
  lastJourneyResult: "pass" | "fail" | null;
};

export type FeatureLink = {
  featureRef: string;
  workItemId: string;
};

/** Derived, never stored. */
export type FeatureState = "unmapped" | "unverified" | "stale" | "verified";

// ─── Approval ────────────────────────────────────────────────────────────────

export type Approval = {
  id: string;
  workItemId: string;
  action: "merge" | "deploy" | "config-change" | "force-push";
  approvedBy: string;
  status: "approved" | "rejected";
  reason?: string;
  createdAt: string;
};

// ─── Connector ───────────────────────────────────────────────────────────────

/** Full PR snapshot, fetched on reconcile. */
export type PullRequestSnapshot = {
  repo: string;
  number: number;
  title: string;
  branch: string;
  state: "open" | "closed";
  merged: boolean;
  mergedAt: string | null;
  /** `none` = no check runs configured for this repo. Distinct from pending. */
  checksState: "pass" | "fail" | "pending" | "none";
  reviewState: "approved" | "changes_requested" | "none";
  updatedAt: string;
};

/** One adapter per forge. Everything above is forge-agnostic. */
export interface GitConnector {
  readonly forge: "github" | "gitlab" | "gitea";
  verifyWebhook(headers: Headers, body: Uint8Array): Promise<boolean>;
  parseWebhook(event: string, payload: unknown): KilnEvent | null;
  fetchPullRequest(repo: string, number: number): Promise<PullRequestSnapshot | null>;
  listOpenPullRequests(repo: string): Promise<PullRequestSnapshot[]>;
}

// ─── Use cases and factory runs ──────────────────────────────────────────────

/** Signed-in person. GitHub identity on the hosted path; local fallback is development only. */
export type Session = {
  id: string;
  displayName: string;
  githubLogin: string | null;
  githubId: number | null;
  createdAt: string;
};

/** Which sign-in paths kiln-core will accept right now. */
export type SignInOptions = {
  github: boolean;
  local: boolean;
};

export type UseCaseStatus =
  | "queued"
  | "starting"
  | "building"
  | "testing"
  | "opening_pr"
  | "pr_open"
  | "failed"
  | "waiting_human";

/** A person's request. Visible on the board before a pull request exists. */
export type UseCase = {
  id: string;
  request: string;
  acceptanceExamples: string[];
  requestedBy: string;
  repo: string;
  /** Project this use case belongs to. Null only on rows created before projects existed. */
  projectId: string | null;
  status: UseCaseStatus;
  stage: string;
  issueNumber: number | null;
  issueUrl: string | null;
  prNumber: number | null;
  prUrl: string | null;
  error: string | null;
  runId: string | null;
  createdAt: string;
  updatedAt: string;
  /** Thinking process the factory will use, copied from the project at read time. */
  thinkingProcess?: ThinkingProcess;
  /** Optional API spec supplied at intake. Null when the person left it empty. */
  apiSpec?: string | null;
  architectureProposal?: ArchitectureProposal | null;
  architectureStatus?: ArchitectureStatus;
  /** Note from the last architecture send-back. */
  architectureNote?: string | null;
};

export type FactoryRun = {
  id: string;
  useCaseId: string;
  status: UseCaseStatus;
  stage: string;
  error: string | null;
  startedAt: string;
  updatedAt: string;
};

export type RunEvent = {
  id: string;
  runId: string;
  useCaseId: string;
  stage: string;
  note?: string;
  createdAt: string;
};

export type CreateSessionRequest = {
  displayName?: string;
  ticket?: string;
};

export type CreateSessionResponse = {
  session: Session;
  token: string;
};

export type ArchitectureStatus = "pending" | "proposed" | "approved" | "sent_back";

export type ArchitectureTask = {
  id: string;
  title: string;
  dependsOn: string[];
};

/** Plan shown before any product code is written. A person approves or sends it back. */
export type ArchitectureProposal = {
  architecture: string;
  dataDesign: string;
  taskSplit: ArchitectureTask[];
  summary?: string;
};

export type ArchitectureApprovalRequest = {
  decision: "approve" | "send_back";
  note?: string;
};

export type CreateUseCaseRequest = {
  request: string;
  acceptanceExamples?: string[];
  repo?: string;
  projectId?: string;
  /** Optional OpenAPI, Swagger, or plain API notes for this request. */
  apiSpec?: string;
};

// ─── Projects and GitHub repos ───────────────────────────────────────────────

/**
 * The product people work on. One project is one line on the control room.
 * Every signed-in person on this Kiln can see every project.
 */
export type Project = {
  id: string;
  name: string;
  repos: string[];
  thinkingProcess: ThinkingProcess;
  createdAt: string;
  updatedAt: string;
};

// ─── Thinking process (from pstack skills, not a pyramid) ─────────────────────

/** Principle groups named in pstack `poteto-mode`. */
export type PrincipleGroup = "core" | "architecture" | "verification" | "delegation" | "meta";

/**
 * Playbooks the factory can match. `auto` lets the agent match the request,
 * as `poteto-mode` does. Investigation is read-only.
 */
export type ThinkingPlaybook = "auto" | "feature" | "bug-fix" | "refactoring" | "investigation";

/** Reasoning budget names from pstack `setup-pstack`. Kiln maps them to rigor, not Cursor model slugs. */
export type ReasoningBudget = "large" | "medium" | "small";

/**
 * The factory owner's configuration of the agent's thinking process.
 * One process per project. Defaults match the pstack skill defaults that Kiln can apply.
 */
export type ThinkingProcess = {
  playbook: ThinkingPlaybook;
  principleGroups: PrincipleGroup[];
  reasoningBudget: ReasoningBudget;
  ownerNotes: string;
  neverBlockOnHuman: boolean;
  proveItWorks: boolean;
};

export const PRINCIPLE_GROUPS: PrincipleGroup[] = ["core", "architecture", "verification", "delegation", "meta"];

export const THINKING_PLAYBOOKS: ThinkingPlaybook[] = ["auto", "feature", "bug-fix", "refactoring", "investigation"];

export const REASONING_BUDGETS: ReasoningBudget[] = ["large", "medium", "small"];

export const DEFAULT_THINKING_PROCESS: ThinkingProcess = {
  playbook: "auto",
  principleGroups: ["core", "architecture", "verification", "delegation", "meta"],
  reasoningBudget: "large",
  ownerNotes: "",
  neverBlockOnHuman: true,
  proveItWorks: true,
};

export type UpdateThinkingProcessRequest = Partial<ThinkingProcess>;

export type CreateProjectRequest = {
  name: string;
};

/** Attach an existing GitHub owner/name the signed-in person can reach. */
export type ConnectProjectRepoRequest = {
  repo: string;
};

/** A GitHub repository the signed-in person can reach. */
export type GitHubRepoOption = {
  fullName: string;
  private: boolean;
  description: string | null;
};

export type GitHubReposResponse = {
  repos: GitHubRepoOption[];
};

export type ProjectsResponse = {
  projects: Project[];
};

// ─── Control room ────────────────────────────────────────────────────────────

/** Why a train is stopped. Matches the confirmed control-room holds. */
export type HoldReason = "check_failed" | "review_open" | "person_must_act";

export type TrainMotion = "moving" | "held" | "arrived";

/** One factory run on a line. Derived. Not stored. */
export type ControlTrain = {
  id: string;
  useCaseId: string | null;
  runId: string | null;
  request: string;
  requestedBy: string;
  mine: boolean;
  repo: string;
  status: string;
  stage: string;
  /** Index into Request, Build, CI, Review, Green, Merge. */
  station: number;
  motion: TrainMotion;
  held: boolean;
  holdReasons: HoldReason[];
  waitingOnYou: boolean;
  prUrl: string | null;
  prNumber: number | null;
  workItemStatus: WorkItemStatus | null;
  error: string | null;
  /** True after the AI reviewer recorded a verdict on this run. */
  reviewerRan?: boolean;
  reviewVerdict?: "approved" | "changes_requested" | null;
  reviewSummary?: string | null;
  loopCount?: number;
  loopLimit?: number;
  lastFixReason?: "ci" | "review" | null;
  /** Original acceptance examples from the use case. */
  acceptanceExamples?: string[];
  /** Latest CI result a person needs before merging. */
  ciStatus?: "pass" | "fail" | "pending" | null;
  ciSummary?: string | null;
  /** Notes from the last CI or review retry, when a retry happened. */
  failureNotes?: string | null;
  /** Playbook the builder matched or the owner pinned. */
  thinkingPlaybook?: string | null;
  /** Current thinking-process step, such as restating or proving. */
  thinkingStep?: string | null;
  /** Latest thinking-process note from the run. */
  thinkingNote?: string | null;
  /**
   * A mid-run question. Present only when a decision cannot be undone,
   * or when the request is unclear. The train holds until a person answers.
   */
  humanQuestion?: HumanQuestion | null;
  apiSpec?: string | null;
  architectureProposal?: ArchitectureProposal | null;
  architectureStatus?: ArchitectureStatus;
  architectureNote?: string | null;
  updatedAt: string;
};

/** Why the agent stopped to ask a person. */
export type HumanQuestionReason = "irreversible" | "unclear";

export type HumanQuestion = {
  prompt: string;
  reason: HumanQuestionReason;
  options: string[];
};

/** Timeline, evidence, and history for one train. Derived. Not stored. */
export type TrainDrawer = {
  trainId: string;
  timeline: TrainTimelineEntry[];
  evidence: TrainEvidenceEntry[];
  history: TrainHistoryEntry[];
};

export type TrainTimelineEntry = {
  id: string;
  station: string;
  note: string;
  at: string;
};

export type TrainEvidenceEntry = {
  id: string;
  label: string;
  value: string;
};

export type TrainHistoryEntry = {
  id: string;
  actor: string;
  note: string;
  at: string;
};

export type TrainAnswerRequest = {
  answer: string;
};

export type TrainSteerRequest = {
  note?: string;
  interrupt?: boolean;
};

/** Recipe or setup state for a connected GitHub repo. */
export type RepoSetupState = {
  repo: string;
  recipe: "ready" | "missing" | "unknown";
  setup: string;
  policy: string;
};

export type SpendLine = {
  name: string;
  amount: string;
  runs: number;
};

/** Cost and reachability for the factory. Derived. */
export type FactoryHealth = {
  mock: boolean;
  spend: {
    total: string;
    note: string;
    lines: SpendLine[];
  };
  checks: Array<{
    name: "kiln-core" | "agent" | "github";
    ok: boolean;
    detail: string;
  }>;
};

/** One project is a line. Each run on that project is a train. */
export type ControlLine = {
  id: string;
  name: string;
  trains: ControlTrain[];
};

export type RunsResponse = {
  live: boolean;
  lines: ControlLine[];
};

// ─── Pull request graph ──────────────────────────────────────────────────────

export type CheckVerdict = "pass" | "fail" | "pending" | "none";

export type PullRequestCommit = {
  sha: string;
  shortSha: string;
  message: string;
  author: string;
  committedAt: string;
  htmlUrl: string;
  parents: string[];
};

export type PullRequestCheck = {
  name: string;
  status: string;
  conclusion: string | null;
  state: CheckVerdict;
  htmlUrl: string | null;
};

export type PullRequestReview = {
  id: number;
  reviewer: string;
  state: "approved" | "changes_requested" | "commented" | "dismissed" | "pending";
  submittedAt: string | null;
  htmlUrl: string | null;
};

export type PullRequestSummary = {
  repo: string;
  number: number;
  title: string;
  branch: string;
  state: "open" | "closed";
  merged: boolean;
  htmlUrl: string;
  headSha: string;
  author: string;
  checksState: CheckVerdict;
  reviewState: "approved" | "changes_requested" | "none";
  updatedAt: string;
};

/** Live GitHub graph of one pull request. Derived. Not stored. Merge stays on GitHub. */
export type PullRequestGraph = {
  live: boolean;
  pullRequest: PullRequestSummary;
  commits: PullRequestCommit[];
  checks: PullRequestCheck[];
  reviews: PullRequestReview[];
};

// ─── API ─────────────────────────────────────────────────────────────────────

export type BoardResponse = {
  items: WorkItem[];
  useCases: UseCase[];
  runEvents: RunEvent[];
  events: Array<LoopEvent & { item: { title: string; prNumber: number; repo: string } | null }>;
  metrics: {
    count: number;
    medianLoopsToGreen: number;
    medianTimeToGreenHours: number;
    inGreen: Array<Pick<WorkItem, "id" | "title" | "prNumber" | "greenAt">>;
    outOfBand: number;
    loopDist: Record<string, number>;
    byStatus: Record<string, number>;
  };
  live: boolean;
};

export type ReconcileResponse = {
  ok: boolean;
  report: Record<string, { fetched: number; corrected: number }>;
  at: string;
};
