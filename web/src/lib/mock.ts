import type {
  ControlTrain,
  FactoryHealth,
  Project,
  PullRequestGraph,
  RepoSetupState,
  RunsResponse,
  TrainDrawer,
} from "@kiln/types";
import { DEFAULT_THINKING_PROCESS } from "./thinking";
import type { StoredSession } from "./session";

const MOCK_TOKEN_PREFIX = "mock.";
const MOCK_STORE_KEY = "kiln.mock.factory";

export function isMockSession(session: StoredSession): boolean {
  return session.token.startsWith(MOCK_TOKEN_PREFIX);
}

/** Local name sign-in used only while kiln-core is unreachable. */
export function createMockSession(displayName: string): StoredSession {
  const id = `mock-${crypto.randomUUID()}`;
  return {
    token: `${MOCK_TOKEN_PREFIX}${id}`,
    displayName,
    sessionId: id,
    githubLogin: null,
  };
}

function train(partial: ControlTrain): ControlTrain {
  return partial;
}

type MockAnswer = { trainId: string; answer: string; at: string };
type MockSteer = { trainId: string; note: string; interrupt: boolean; at: string };

type MockArchitecture = { trainId: string; decision: "approve" | "send_back"; note: string; at: string };

type MockStore = {
  queued: ControlTrain[];
  answers: MockAnswer[];
  steers: MockSteer[];
  architecture: MockArchitecture[];
};

function emptyStore(): MockStore {
  return { queued: [], answers: [], steers: [], architecture: [] };
}

function readStore(): MockStore {
  if (typeof window === "undefined") return emptyStore();
  try {
    const raw = sessionStorage.getItem(MOCK_STORE_KEY);
    if (!raw) return emptyStore();
    const parsed = JSON.parse(raw) as Partial<MockStore>;
    return {
      queued: parsed.queued ?? [],
      answers: parsed.answers ?? [],
      steers: parsed.steers ?? [],
      architecture: parsed.architecture ?? [],
    };
  } catch {
    return emptyStore();
  }
}

function notifyRoomChanged() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event("kiln-room"));
}

function writeStore(store: MockStore) {
  if (typeof window === "undefined") return;
  sessionStorage.setItem(MOCK_STORE_KEY, JSON.stringify(store));
  notifyRoomChanged();
}

/** Two repos so the quiet composer can show project and repo choice. */
export function mockProjects(): Project[] {
  const now = "2026-12-27T15:00:00.000Z";
  return [
    {
      id: "factory",
      name: "Factory",
      repos: ["yky32/kiln-core", "yky32/Kiln"],
      thinkingProcess: DEFAULT_THINKING_PROCESS,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "travel",
      name: "My Travel Planner App",
      repos: ["yky32/travel-planner"],
      thinkingProcess: DEFAULT_THINKING_PROCESS,
      createdAt: now,
      updatedAt: now,
    },
  ];
}

/**
 * A few realistic Factory-line trains for the hosted board while no backend exists.
 * One train waits on the signed-in person for merge on GitHub.
 * One train holds with a mid-run question.
 * One train is moving.
 */
export function mockRuns(session: StoredSession): RunsResponse {
  const now = "2026-12-27T15:00:00.000Z";
  const you = session.displayName;

  const trains: ControlTrain[] = [
    train({
      id: "mock-architecture",
      useCaseId: "mock-uc-architecture",
      runId: "mock-run-architecture",
      request: "I want to build a user registration referencing an Uber-like app",
      requestedBy: you,
      mine: true,
      repo: "yky32/kiln-core",
      status: "waiting_human",
      stage: "waiting_human",
      station: 1,
      motion: "held",
      held: true,
      holdReasons: ["person_must_act"],
      waitingOnYou: true,
      prUrl: null,
      prNumber: null,
      workItemStatus: null,
      error: null,
      reviewerRan: false,
      reviewVerdict: null,
      reviewSummary: null,
      loopCount: 0,
      loopLimit: 3,
      lastFixReason: null,
      acceptanceExamples: ["A registration form exists"],
      ciStatus: null,
      ciSummary: null,
      failureNotes: null,
      thinkingPlaybook: "feature",
      thinkingStep: "waiting_human",
      thinkingNote: "Architecture plan ready for approval",
      humanQuestion: null,
      apiSpec: null,
      architectureStatus: "proposed",
      architectureNote: null,
      architectureProposal: {
        architecture: "One web registration flow on the connected repo. No extra services.",
        dataDesign: "A user record with id, email, and created time.",
        taskSplit: [
          { id: "contract", title: "Write the registration contract", dependsOn: [] },
          { id: "form", title: "Add the registration form", dependsOn: ["contract"] },
          { id: "prove", title: "Prove a person can register", dependsOn: ["form"] },
        ],
        summary: "Mock plan. Approve it before any product code.",
      },
      updatedAt: now,
    }),
    train({
      id: "mock-queued",
      useCaseId: "mock-uc-queued",
      runId: "mock-run-queued",
      request: "Add dark mode to the settings page",
      requestedBy: you,
      mine: true,
      repo: "yky32/Kiln",
      status: "queued",
      stage: "queued",
      station: 0,
      motion: "held",
      held: false,
      holdReasons: [],
      waitingOnYou: false,
      prUrl: null,
      prNumber: null,
      workItemStatus: null,
      error: null,
      reviewerRan: false,
      reviewVerdict: null,
      reviewSummary: null,
      loopCount: 0,
      loopLimit: 3,
      lastFixReason: null,
      acceptanceExamples: ["Settings has a dark theme toggle"],
      ciStatus: null,
      ciSummary: null,
      failureNotes: null,
      thinkingPlaybook: "feature",
      thinkingStep: "queued",
      thinkingNote: "Waiting for a slot",
      humanQuestion: null,
      updatedAt: now,
    }),
    train({
      id: "mock-building",
      useCaseId: "mock-uc-building",
      runId: "mock-run-building",
      request: "Cache product search results in Redis",
      requestedBy: "Builder",
      mine: false,
      repo: "yky32/kiln-core",
      status: "building",
      stage: "building",
      station: 1,
      motion: "moving",
      held: false,
      holdReasons: [],
      waitingOnYou: false,
      prUrl: null,
      prNumber: null,
      workItemStatus: null,
      error: null,
      reviewerRan: false,
      reviewVerdict: null,
      reviewSummary: null,
      loopCount: 0,
      loopLimit: 3,
      lastFixReason: null,
      acceptanceExamples: ["Repeated searches hit the cache"],
      ciStatus: null,
      ciSummary: null,
      failureNotes: null,
      thinkingPlaybook: "feature",
      thinkingStep: "implementing",
      thinkingNote: "Writing the cache layer",
      humanQuestion: null,
      updatedAt: now,
    }),
    train({
      id: "mock-waiting-review",
      useCaseId: "mock-uc-review",
      runId: "mock-run-review",
      request: "Add a retry for GitHub webhook delivery",
      requestedBy: you,
      mine: true,
      repo: "yky32/kiln-core",
      status: "pr_open",
      stage: "review",
      station: 3,
      motion: "held",
      held: true,
      holdReasons: ["review_open"],
      waitingOnYou: true,
      prUrl: "https://github.com/yky32/kiln-core/pull/5",
      prNumber: 5,
      workItemStatus: "review",
      error: null,
      reviewerRan: true,
      reviewVerdict: "approved",
      reviewSummary: "The retry path matches the request and the tests cover a failed delivery.",
      loopCount: 0,
      loopLimit: 3,
      lastFixReason: null,
      acceptanceExamples: ["A failed webhook delivery is retried"],
      ciStatus: "pass",
      ciSummary: "check passed",
      failureNotes: null,
      thinkingPlaybook: "feature",
      thinkingStep: "waiting_human",
      thinkingNote: "Pull request is ready for a person to merge on GitHub",
      humanQuestion: null,
      updatedAt: now,
    }),
    train({
      id: "mock-waiting-question",
      useCaseId: "mock-uc-question",
      runId: "mock-run-question",
      request: "Limit GitHub webhook retries",
      requestedBy: you,
      mine: true,
      repo: "yky32/kiln-core",
      status: "waiting_human",
      stage: "waiting_human",
      station: 1,
      motion: "held",
      held: true,
      holdReasons: ["person_must_act"],
      waitingOnYou: true,
      prUrl: null,
      prNumber: null,
      workItemStatus: null,
      error: null,
      reviewerRan: false,
      reviewVerdict: null,
      reviewSummary: null,
      loopCount: 0,
      loopLimit: 3,
      lastFixReason: null,
      acceptanceExamples: ["Retries stop after a bounded count"],
      ciStatus: null,
      ciSummary: null,
      failureNotes: null,
      thinkingPlaybook: "feature",
      thinkingStep: "waiting_human",
      thinkingNote: "A person must choose the retry policy. This write cannot be undone without another pull request.",
      humanQuestion: {
        prompt: "Should webhook retries apply only to failed deliveries, or also to timeouts?",
        reason: "irreversible",
        options: ["Failed deliveries only", "Failed deliveries and timeouts", "Leave retries off"],
      },
      updatedAt: now,
    }),
    train({
      id: "mock-verifying",
      useCaseId: "mock-uc-verifying",
      runId: "mock-run-verifying",
      request: "Retry flaky checkout test on Safari",
      requestedBy: "QA",
      mine: false,
      repo: "yky32/Kiln",
      status: "testing",
      stage: "testing",
      station: 2,
      motion: "moving",
      held: false,
      holdReasons: [],
      waitingOnYou: false,
      prUrl: null,
      prNumber: null,
      workItemStatus: null,
      error: null,
      reviewerRan: false,
      reviewVerdict: null,
      reviewSummary: null,
      loopCount: 1,
      loopLimit: 3,
      lastFixReason: "ci",
      acceptanceExamples: ["Checkout test passes on Safari"],
      ciStatus: "pending",
      ciSummary: "Local tests are running",
      failureNotes: null,
      thinkingPlaybook: "bug-fix",
      thinkingStep: "proving",
      thinkingNote: "Proving the change on the real artifact",
      humanQuestion: null,
      updatedAt: now,
    }),
    train({
      id: "mock-moving-ci",
      useCaseId: "mock-uc-ci",
      runId: "mock-run-ci",
      request: "Show loop count on each factory train",
      requestedBy: "Builder",
      mine: false,
      repo: "yky32/Kiln",
      status: "testing",
      stage: "testing",
      station: 2,
      motion: "moving",
      held: false,
      holdReasons: [],
      waitingOnYou: false,
      prUrl: "https://github.com/yky32/Kiln/pull/19",
      prNumber: 19,
      workItemStatus: "ci",
      error: null,
      reviewerRan: false,
      reviewVerdict: null,
      reviewSummary: null,
      loopCount: 0,
      loopLimit: 3,
      lastFixReason: null,
      acceptanceExamples: [],
      ciStatus: "pending",
      ciSummary: "CI is running",
      failureNotes: null,
      thinkingPlaybook: "feature",
      thinkingStep: "proving",
      thinkingNote: "Proving the change on the real artifact",
      humanQuestion: null,
      updatedAt: now,
    }),
    train({
      id: "mock-held-check",
      useCaseId: "mock-uc-check",
      runId: "mock-run-check",
      request: "Fix failing factory test",
      requestedBy: "QA",
      mine: false,
      repo: "yky32/kiln-core",
      status: "building",
      stage: "loop_limit",
      station: 1,
      motion: "held",
      held: true,
      holdReasons: ["check_failed", "person_must_act"],
      waitingOnYou: false,
      prUrl: "https://github.com/yky32/kiln-core/pull/3",
      prNumber: 3,
      workItemStatus: "building",
      error: "Loop limit 3 reached after ci. A person must act.",
      reviewerRan: false,
      reviewVerdict: null,
      reviewSummary: null,
      loopCount: 3,
      loopLimit: 3,
      lastFixReason: "ci",
      acceptanceExamples: ["bun test passes"],
      ciStatus: "fail",
      ciSummary: "bun test failed",
      failureNotes: "CI failed: bun test failed",
      thinkingPlaybook: "bug-fix",
      thinkingStep: "proving",
      thinkingNote: "The original repro still fails after the loop limit",
      humanQuestion: null,
      updatedAt: now,
    }),
    train({
      id: "mock-held-merge",
      useCaseId: "mock-uc-merge",
      runId: "mock-run-merge",
      request: "Show loop count on the jobs board",
      requestedBy: "Reviewer",
      mine: false,
      repo: "yky32/Kiln",
      status: "pr_open",
      stage: "green",
      station: 4,
      motion: "held",
      held: true,
      holdReasons: ["person_must_act"],
      waitingOnYou: false,
      prUrl: "https://github.com/yky32/Kiln/pull/17",
      prNumber: 17,
      workItemStatus: "green",
      error: null,
      reviewerRan: true,
      reviewVerdict: "approved",
      reviewSummary: "The jobs board shows loop count on each card.",
      loopCount: 1,
      loopLimit: 3,
      lastFixReason: "ci",
      acceptanceExamples: ["Each job card shows its loop count"],
      ciStatus: "pass",
      ciSummary: "check passed",
      failureNotes: "CI failed: station labels were missing",
      thinkingPlaybook: "feature",
      thinkingStep: "opening_pr",
      thinkingNote: "Opened the pull request and stopped for merge on GitHub",
      humanQuestion: null,
      updatedAt: now,
    }),
  ];

  return applyMockStore({
    live: false,
    lines: [{ id: "factory", name: "Factory", trains }],
  });
}

function applyArchitectureDecision(
  item: ControlTrain,
  decision: MockArchitecture | undefined,
): ControlTrain {
  if (!decision || item.architectureStatus !== "proposed") return item;
  if (decision.decision === "approve") {
    return {
      ...item,
      architectureStatus: "approved",
      waitingOnYou: false,
      held: false,
      holdReasons: [],
      motion: "moving",
      status: "building",
      stage: "building",
      station: 1,
      thinkingStep: "implementing",
      thinkingNote: "Architecture approved. The builder can start.",
    };
  }
  return {
    ...item,
    architectureStatus: "proposed",
    architectureNote: decision.note,
    waitingOnYou: true,
    held: true,
    holdReasons: ["person_must_act"],
    motion: "held",
    status: "waiting_human",
    stage: "waiting_human",
    thinkingNote: `Plan sent back: ${decision.note}. A revised mock plan is ready.`,
  };
}

function applyMockStore(room: RunsResponse): RunsResponse {
  const store = readStore();
  const answered = new Map(store.answers.map((item) => [item.trainId, item]));
  const architecture = new Map(store.architecture.map((item) => [item.trainId, item]));
  const interrupted = new Set(store.steers.filter((item) => item.interrupt).map((item) => item.trainId));
  const steered = new Map<string, MockSteer>();
  for (const item of store.steers) steered.set(item.trainId, item);

  const lines = room.lines.map((line) => ({
    ...line,
    trains: [
      ...store.queued.map((item) => applyArchitectureDecision(item, architecture.get(item.id))),
      ...line.trains.map((item) => {
        const decided = applyArchitectureDecision(item, architecture.get(item.id));
        if (decided !== item) return decided;
        const answer = answered.get(item.id);
        if (answer && item.humanQuestion) {
          return {
            ...item,
            humanQuestion: null,
            waitingOnYou: false,
            held: false,
            holdReasons: [],
            motion: "moving" as const,
            status: "building",
            stage: "building",
            station: 1,
            thinkingStep: "implementing",
            thinkingNote: `Person answered: ${answer.answer}`,
          };
        }
        if (interrupted.has(item.id)) {
          return {
            ...item,
            held: true,
            motion: "held" as const,
            holdReasons: ["person_must_act"] as ControlTrain["holdReasons"],
            thinkingNote: "A person interrupted this run.",
          };
        }
        const lastSteer = steered.get(item.id);
        if (lastSteer) {
          return {
            ...item,
            thinkingNote: `Person steered: ${lastSteer.note}`,
          };
        }
        return item;
      }),
    ],
  }));

  return { ...room, lines };
}

/** A mock train queued from the New use case form while kiln-core is unreachable. */
export function queueMockUseCase(
  session: StoredSession,
  request: string,
  acceptanceExamples: string[] = [],
  repo = "yky32/kiln-core",
  apiSpec?: string,
): ControlTrain {
  const id = `mock-queued-${crypto.randomUUID()}`;
  const queued = train({
    id,
    useCaseId: id,
    runId: id,
    request,
    requestedBy: session.displayName,
    mine: true,
    repo,
    status: "waiting_human",
    stage: "waiting_human",
    station: 1,
    motion: "held",
    held: true,
    holdReasons: ["person_must_act"],
    waitingOnYou: true,
    prUrl: null,
    prNumber: null,
    workItemStatus: null,
    error: null,
    reviewerRan: false,
    reviewVerdict: null,
    reviewSummary: null,
    loopCount: 0,
    loopLimit: 3,
    lastFixReason: null,
    acceptanceExamples,
    ciStatus: null,
    ciSummary: null,
    failureNotes: null,
    thinkingPlaybook: "auto",
    thinkingStep: "queued",
    thinkingNote: "Mock architecture plan. Approve it before any product code.",
    humanQuestion: null,
    apiSpec: apiSpec?.trim() || null,
    architectureStatus: "proposed",
    architectureNote: null,
    architectureProposal: {
      architecture: `Mock plan for ${repo}. One service change in the connected repo.`,
      dataDesign: "Keep the records this request names. Do not invent extra fields.",
      taskSplit: [
        { id: "contract", title: "Write the data and API contract", dependsOn: [] },
        { id: "implement", title: "Implement the change", dependsOn: ["contract"] },
        { id: "prove", title: "Prove the acceptance examples", dependsOn: ["implement"] },
      ],
      summary: "Mock plan while kiln-core is unreachable.",
    },
    updatedAt: new Date().toISOString(),
  });
  const store = readStore();
  store.queued = [queued, ...store.queued.filter((item) => item.id !== queued.id)];
  writeStore(store);
  return queued;
}

export function withQueuedMockTrain(room: RunsResponse, queued: ControlTrain): RunsResponse {
  const lines = room.lines.length ? room.lines : [{ id: "factory", name: "Factory", trains: [] }];
  const [first, ...rest] = lines;
  const already = first.trains.some((item) => item.id === queued.id);
  return {
    ...room,
    lines: [{ ...first, trains: already ? first.trains : [queued, ...first.trains] }, ...rest],
  };
}

export function decideMockArchitecture(trainId: string, decision: "approve" | "send_back", note = "") {
  const store = readStore();
  store.architecture = [
    ...store.architecture.filter((item) => item.trainId !== trainId),
    { trainId, decision, note, at: new Date().toISOString() },
  ];
  writeStore(store);
}

export function answerMockQuestion(trainId: string, answer: string) {
  const store = readStore();
  store.answers = [...store.answers.filter((item) => item.trainId !== trainId), { trainId, answer, at: new Date().toISOString() }];
  writeStore(store);
}

export function steerMockTrain(trainId: string, note: string, interrupt = false) {
  const store = readStore();
  store.steers = [...store.steers, { trainId, note, interrupt, at: new Date().toISOString() }];
  writeStore(store);
}

export function mockRepoSetups(): RepoSetupState[] {
  return [
    {
      repo: "yky32/kiln-core",
      recipe: "ready",
      setup: "Thinking process is set. The factory can start a run on this repo.",
      policy: "Human merge stays on GitHub.",
    },
    {
      repo: "yky32/Kiln",
      recipe: "missing",
      setup: "Connected. No factory recipe is recorded yet.",
      policy: "Human merge stays on GitHub.",
    },
    {
      repo: "yky32/travel-planner",
      recipe: "unknown",
      setup: "Connected. Setup state is not recorded while kiln-core is offline.",
      policy: "Human merge stays on GitHub.",
    },
  ];
}

export function mockHealth(): FactoryHealth {
  return {
    mock: true,
    spend: {
      total: "$1.84",
      note: "Mock estimate for the trains on this board. Not a bill.",
      lines: [
        { name: "yky32/kiln-core", amount: "$1.12", runs: 4 },
        { name: "yky32/Kiln", amount: "$0.72", runs: 3 },
      ],
    },
    checks: [
      { name: "kiln-core", ok: false, detail: "Unreachable. The board is using the mock room." },
      { name: "agent", ok: false, detail: "The agent has no public site. It is unreachable while kiln-core is offline." },
      { name: "github", ok: false, detail: "GitHub is off in mock mode." },
    ],
  };
}

export function mockDrawer(train: ControlTrain): TrainDrawer {
  const now = train.updatedAt;
  const store = readStore();
  const history: TrainDrawer["history"] = [
    { id: `${train.id}-opened`, actor: train.requestedBy, note: `Asked for ${train.request}`, at: now },
  ];
  if (train.thinkingNote) {
    history.push({ id: `${train.id}-thought`, actor: "kiln-agent", note: train.thinkingNote, at: now });
  }
  for (const answer of store.answers.filter((item) => item.trainId === train.id)) {
    history.push({ id: `${train.id}-answer-${answer.at}`, actor: "Person", note: `Answered: ${answer.answer}`, at: answer.at });
  }
  for (const steer of store.steers.filter((item) => item.trainId === train.id)) {
    history.push({
      id: `${train.id}-steer-${steer.at}`,
      actor: "Person",
      note: steer.interrupt ? "Interrupted the run." : `Steered: ${steer.note}`,
      at: steer.at,
    });
  }

  const stations =
    train.architectureStatus === "proposed"
      ? ["Request", "Architecture"]
      : ["Request", "Implementing", "Verifying", "Review", "Green", "Pull request"];
  const timeline = stations.slice(0, Math.min(train.station, stations.length - 1) + 1).map((station, index) => ({
    id: `${train.id}-t-${index}`,
    station,
    note: index === stations.slice(0, Math.min(train.station, stations.length - 1) + 1).length - 1
      ? (train.thinkingNote ?? train.stage.replace(/_/g, " "))
      : `${station} recorded`,
    at: now,
  }));

  const evidence: TrainDrawer["evidence"] = [
    { id: "request", label: "Request", value: train.acceptanceExamples?.[0] ?? train.request },
    { id: "ci", label: "CI", value: train.ciSummary ?? "Not recorded" },
    { id: "review", label: "AI reviewer", value: train.reviewSummary ?? (train.reviewerRan ? "Ran" : "Waiting") },
  ];
  if (train.prUrl) evidence.push({ id: "pr", label: "Pull request", value: train.prUrl });

  return { trainId: train.id, timeline, evidence, history };
}

/** Sample pull request graph used only while kiln-core is unreachable. */
export function mockPullRequestGraph(train: ControlTrain): PullRequestGraph | null {
  if (train.prNumber == null || !train.prUrl) return null;
  const failed = train.holdReasons.includes("check_failed");
  const approved = train.workItemStatus === "green";
  const sha = failed ? "c0ffee1c0ffee1c0ffee1c0ffee1c0ffee1c0ff" : "a11ce00a11ce00a11ce00a11ce00a11ce00a11c";
  return {
    live: false,
    pullRequest: {
      repo: train.repo,
      number: train.prNumber,
      title: train.request,
      branch: "agent/mock-pr",
      state: "open",
      merged: false,
      htmlUrl: train.prUrl,
      headSha: sha,
      author: "kiln-agent",
      checksState: failed ? "fail" : "pass",
      reviewState: train.reviewVerdict === "approved" || approved ? "approved" : train.reviewVerdict === "changes_requested" ? "changes_requested" : "none",
      updatedAt: train.updatedAt,
    },
    commits: [
      {
        sha: "b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b",
        shortSha: "b0b0b0b",
        message: "Start the change on a factory branch",
        author: "kiln-agent",
        committedAt: train.updatedAt,
        htmlUrl: `${train.prUrl}/commits`,
        parents: [],
      },
      {
        sha,
        shortSha: sha.slice(0, 7),
        message: train.request,
        author: "kiln-agent",
        committedAt: train.updatedAt,
        htmlUrl: `${train.prUrl}/commits`,
        parents: ["b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b"],
      },
    ],
    checks: [
      {
        name: "check",
        status: "completed",
        conclusion: failed ? "failure" : "success",
        state: failed ? "fail" : "pass",
        htmlUrl: train.prUrl,
      },
    ],
    reviews: train.reviewerRan
      ? [
          {
            id: 1,
            reviewer: "Kiln AI reviewer",
            state: train.reviewVerdict === "changes_requested" ? "changes_requested" : "approved",
            submittedAt: train.updatedAt,
            htmlUrl: train.prUrl,
          },
        ]
      : [],
  };
}
