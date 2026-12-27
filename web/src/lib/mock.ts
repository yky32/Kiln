import type { ControlTrain, RunsResponse } from "@kiln/types";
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
      stage: "testing",
      station: 2,
      motion: "held",
      held: true,
      holdReasons: ["check_failed"],
      waitingOnYou: false,
      prUrl: "https://github.com/yky32/kiln-core/pull/3",
      prNumber: 3,
      workItemStatus: "ci",
      error: "CI checks failed on the latest head.",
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
      updatedAt: now,
    }),
  ];

  return {
    live: false,
    lines: [{ id: "factory", name: "Factory", trains }],
  };
}
