import type { ControlTrain, PullRequestGraph, RunsResponse } from "@kiln/types";
import type { StoredSession } from "./session";

const MOCK_TOKEN_PREFIX = "mock.";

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

/**
 * A few realistic Factory-line trains for the hosted board while no backend exists.
 * One train waits on the signed-in person. One train is moving.
 */
export function mockRuns(session: StoredSession): RunsResponse {
  const now = "2026-12-27T15:00:00.000Z";
  const you = session.displayName;

  const trains: ControlTrain[] = [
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
      updatedAt: now,
    }),
    train({
      id: "mock-held-merge",
      useCaseId: "mock-uc-merge",
      runId: "mock-run-merge",
      request: "Restyle the board as a Line Map station board",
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
      reviewSummary: "The Line Map restyle matches the requested stations.",
      loopCount: 1,
      loopLimit: 3,
      lastFixReason: "ci",
      acceptanceExamples: ["The board uses Line Map stations"],
      ciStatus: "pass",
      ciSummary: "check passed",
      failureNotes: "CI failed: station labels were missing",
      thinkingPlaybook: "feature",
      thinkingStep: "opening_pr",
      thinkingNote: "Opened the pull request and stopped for merge on GitHub",
      updatedAt: now,
    }),
  ];

  return {
    live: false,
    lines: [{ id: "factory", name: "Factory", trains }],
  };
}

/** A mock train queued from the New use case form while kiln-core is unreachable. */
export function queueMockUseCase(
  session: StoredSession,
  request: string,
  acceptanceExamples: string[] = [],
): ControlTrain {
  const id = `mock-queued-${crypto.randomUUID()}`;
  return train({
    id,
    useCaseId: id,
    runId: id,
    request,
    requestedBy: session.displayName,
    mine: true,
    repo: "mock/factory",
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
    acceptanceExamples,
    ciStatus: null,
    ciSummary: null,
    failureNotes: null,
    thinkingPlaybook: "auto",
    thinkingStep: "queued",
    thinkingNote: "Queued in mock mode. Connect kiln-core to start a real factory run.",
    updatedAt: new Date().toISOString(),
  });
}

export function withQueuedMockTrain(room: RunsResponse, queued: ControlTrain): RunsResponse {
  const lines = room.lines.length ? room.lines : [{ id: "factory", name: "Factory", trains: [] }];
  const [first, ...rest] = lines;
  return {
    ...room,
    lines: [{ ...first, trains: [queued, ...first.trains] }, ...rest],
  };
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
