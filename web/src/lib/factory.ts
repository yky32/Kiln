import type {
  BoardResponse,
  ControlTrain,
  FactoryHealth,
  Project,
  PullRequestGraph,
  RepoSetupState,
  RunsResponse,
  TrainDrawer,
} from "@kiln/types";
import { CORE_URL, probeCore, readError } from "./core";
import { mockDrawer, mockHealth, mockProjects, mockRepoSetups, mockRuns } from "./mock";
import { listProjects } from "./setup";
import type { StoredSession } from "./session";

export const JOB_STAGES = ["Queued", "Implementing", "Verifying", "PR · CI", "Needs you", "Green"] as const;
export type JobStage = (typeof JOB_STAGES)[number];

const STATIONS = ["Request", "Implementing", "Verifying", "Review", "Green", "Pull request"] as const;

export function trainsOf(room: RunsResponse | null): ControlTrain[] {
  return room?.lines.flatMap((line) => line.trains) ?? [];
}

export function jobStage(train: ControlTrain): JobStage {
  if (train.waitingOnYou || train.humanQuestion) return "Needs you";
  if (train.status === "queued" || train.stage === "queued" || train.station === 0) return "Queued";
  if (train.workItemStatus === "green" || train.workItemStatus === "merged" || train.station >= 4) return "Green";
  if (train.prUrl || train.workItemStatus === "ci" || train.workItemStatus === "review" || train.station === 3) return "PR · CI";
  if (train.station === 2 || train.status === "testing") return "Verifying";
  return "Implementing";
}

export function jobStatusWord(train: ControlTrain): string {
  if (train.humanQuestion) return "Question";
  if (train.waitingOnYou) return "Needs you";
  if (train.holdReasons.includes("check_failed")) return "Check failed";
  if (train.held) return "Held";
  if (train.motion === "moving") return "Working";
  if (train.status === "queued") return "Waiting for a slot";
  if (train.workItemStatus === "green") return "Ready for GitHub";
  return train.stage.replace(/_/g, " ");
}

export function jobShortId(train: ControlTrain): string {
  const raw = (train.runId ?? train.id).replace(/^mock-/, "");
  return raw.length > 10 ? raw.slice(0, 10) : raw;
}

export function trainAsk(train: ControlTrain): { ask: string; nextAction: string } {
  if (train.architectureStatus === "proposed" && train.architectureProposal) {
    return {
      ask: "Approve the architecture plan, or send it back, before any product code is written.",
      nextAction: "Review architecture",
    };
  }
  if (train.humanQuestion) {
    return {
      ask: train.humanQuestion.prompt,
      nextAction: "Send answer",
    };
  }
  if (train.waitingOnYou && train.prUrl) {
    return {
      ask: "This pull request is ready for a person. Merge stays on GitHub.",
      nextAction: "Open pull request",
    };
  }
  if (train.waitingOnYou) {
    return {
      ask: train.thinkingNote ?? train.error ?? "A person must act on this train.",
      nextAction: train.prUrl ? "Open pull request" : "Open train",
    };
  }
  if (train.held) {
    return {
      ask: train.error ?? train.thinkingNote ?? "This train is held.",
      nextAction: train.prUrl ? "Open pull request" : "Open train",
    };
  }
  return {
    ask: train.thinkingNote ?? "The factory is working this change.",
    nextAction: train.motion === "moving" ? "Steer" : "Open train",
  };
}

export function questionReason(train: ControlTrain): string | null {
  if (!train.humanQuestion) return null;
  if (train.humanQuestion.reason === "irreversible") {
    return "The agent asked because this decision cannot be undone.";
  }
  return "The agent asked because the request is unclear.";
}

export function canSteer(train: ControlTrain): boolean {
  return train.motion === "moving" && !train.held && !train.humanQuestion;
}

function evidenceFromTrain(train: ControlTrain, graph: PullRequestGraph | null): TrainDrawer["evidence"] {
  const evidence: TrainDrawer["evidence"] = [
    { id: "request", label: "Request", value: train.acceptanceExamples?.[0] ?? train.request },
    { id: "ci", label: "CI", value: graph?.pullRequest.checksState ?? train.ciSummary ?? train.ciStatus ?? "Not recorded" },
    {
      id: "review",
      label: "AI reviewer",
      value: train.reviewSummary ?? graph?.pullRequest.reviewState ?? (train.reviewerRan ? "Ran" : "Waiting"),
    },
  ];
  if (train.prUrl) evidence.push({ id: "pr", label: "Pull request", value: train.prUrl });
  return evidence;
}

export function drawerFromTrain(
  train: ControlTrain,
  extras?: { events?: BoardResponse["runEvents"]; graph?: PullRequestGraph | null },
): TrainDrawer {
  const events = (extras?.events ?? []).filter((event) => event.useCaseId === train.useCaseId || event.runId === train.runId);
  const timeline =
    events.length > 0
      ? events.map((event) => ({
          id: event.id,
          station: event.stage.replace(/_/g, " "),
          note: event.note ?? event.stage.replace(/_/g, " "),
          at: event.createdAt,
        }))
      : STATIONS.slice(0, Math.max(train.station, 0) + 1).map((station, index) => ({
          id: `${train.id}-t-${index}`,
          station,
          note: index === train.station ? (train.thinkingNote ?? train.stage.replace(/_/g, " ")) : `${station} recorded`,
          at: train.updatedAt,
        }));

  const history: TrainDrawer["history"] = [
    { id: `${train.id}-opened`, actor: train.requestedBy, note: `Asked for ${train.request}`, at: train.updatedAt },
  ];
  if (train.thinkingNote) {
    history.push({ id: `${train.id}-thought`, actor: "kiln-agent", note: train.thinkingNote, at: train.updatedAt });
  }
  if (train.failureNotes) {
    history.push({ id: `${train.id}-fail`, actor: "kiln-core", note: train.failureNotes, at: train.updatedAt });
  }
  if (extras?.graph) {
    for (const commit of extras.graph.commits) {
      history.push({
        id: commit.sha,
        actor: commit.author,
        note: commit.message,
        at: commit.committedAt,
      });
    }
  }

  return {
    trainId: train.id,
    timeline,
    evidence: evidenceFromTrain(train, extras?.graph ?? null),
    history,
  };
}

export async function loadDrawer(
  session: StoredSession,
  train: ControlTrain,
  mock: boolean,
  graph: PullRequestGraph | null,
): Promise<TrainDrawer> {
  if (mock) return mockDrawer(train);
  try {
    const response = await fetch(`${CORE_URL}/boards`, {
      headers: { authorization: `Bearer ${session.token}` },
    });
    if (!response.ok) return drawerFromTrain(train, { graph });
    const board = (await response.json()) as BoardResponse;
    return drawerFromTrain(train, { events: board.runEvents ?? [], graph });
  } catch {
    return drawerFromTrain(train, { graph });
  }
}

export async function sendArchitectureDecision(
  session: StoredSession,
  train: ControlTrain,
  input: { decision: "approve" | "send_back"; note?: string },
  mock: boolean,
): Promise<void> {
  if (mock) return;
  const runId = train.runId ?? train.id;
  const response = await fetch(`${CORE_URL}/runs/${encodeURIComponent(runId)}/architecture-approvals`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${session.token}`,
    },
    body: JSON.stringify(input),
  });
  if (!response.ok) throw new Error(await readError(response));
  if (typeof window !== "undefined") window.dispatchEvent(new Event("kiln-room"));
}

export async function sendTrainAnswer(
  session: StoredSession,
  train: ControlTrain,
  answer: string,
  mock: boolean,
): Promise<void> {
  if (mock) return;
  const runId = train.runId ?? train.id;
  const response = await fetch(`${CORE_URL}/runs/${encodeURIComponent(runId)}/answers`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${session.token}`,
    },
    body: JSON.stringify({ answer }),
  });
  if (response.status === 404) {
    throw new Error("kiln-core does not take a mid-run answer yet. The train stays held.");
  }
  if (!response.ok) throw new Error(await readError(response));
}

export async function sendTrainSteer(
  session: StoredSession,
  train: ControlTrain,
  input: { note?: string; interrupt?: boolean },
  mock: boolean,
): Promise<void> {
  if (mock) return;
  const runId = train.runId ?? train.id;
  const response = await fetch(`${CORE_URL}/runs/${encodeURIComponent(runId)}/steers`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${session.token}`,
    },
    body: JSON.stringify(input),
  });
  if (response.status === 404) {
    throw new Error("kiln-core does not take a steer yet. The run keeps going.");
  }
  if (!response.ok) throw new Error(await readError(response));
}

export async function loadRepoSetups(session: StoredSession, mock: boolean, repos: string[]): Promise<RepoSetupState[]> {
  if (mock) {
    const known = mockRepoSetups();
    return repos.map(
      (repo) =>
        known.find((item) => item.repo === repo) ?? {
          repo,
          recipe: "unknown",
          setup: "Connected. Setup state is not recorded while kiln-core is offline.",
          policy: "Human merge stays on GitHub.",
        },
    );
  }
  try {
    const projects = await listProjects(session);
    return repos.map((repo) => {
      const project = projects.find((item) => item.repos.includes(repo));
      return {
        repo,
        recipe: project ? "ready" : "missing",
        setup: project
          ? `Connected to ${project.name}. Thinking process is set for this project.`
          : "Connected. No factory recipe is recorded yet.",
        policy: "Human merge stays on GitHub.",
      };
    });
  } catch {
    return repos.map((repo) => ({
      repo,
      recipe: "unknown" as const,
      setup: "Connected. Setup state could not be loaded.",
      policy: "Human merge stays on GitHub.",
    }));
  }
}

export async function loadFactoryHealth(session: StoredSession | null, mock: boolean, room: RunsResponse | null): Promise<FactoryHealth> {
  if (mock || !session) return mockHealth();
  const options = await probeCore();
  const trains = trainsOf(room);
  const moving = trains.some((train) => train.motion === "moving");
  let githubOk = Boolean(session.githubLogin);
  let githubDetail = session.githubLogin ? `Signed in as @${session.githubLogin}.` : "This session is not signed in with GitHub.";
  try {
    const response = await fetch(`${CORE_URL}/health`);
    if (response.ok) {
      const body = (await response.json()) as { live?: boolean };
      if (body.live) {
        githubOk = true;
        githubDetail = "kiln-core reports GitHub is live.";
      } else if (!session.githubLogin) {
        githubDetail = "kiln-core is up. GitHub is not live on this host.";
      }
    }
  } catch {
    githubOk = false;
    githubDetail = "GitHub reachability could not be checked.";
  }

  const byRepo = new Map<string, number>();
  for (const train of trains) byRepo.set(train.repo, (byRepo.get(train.repo) ?? 0) + 1);

  return {
    mock: false,
    spend: {
      total: "Not recorded",
      note: "kiln-core does not record cost yet. Run counts below are from the current board.",
      lines: [...byRepo.entries()].map(([name, runs]) => ({ name, amount: "Not recorded", runs })),
    },
    checks: [
      {
        name: "kiln-core",
        ok: options !== null,
        detail: options ? "kiln-core answered /health." : "kiln-core is unreachable.",
      },
      {
        name: "agent",
        ok: options !== null,
        detail:
          options === null
            ? "The agent has no public site. It is unreachable while kiln-core is offline."
            : moving
              ? "The agent has no public site. A train is moving, so kiln-core is talking to a run."
              : "The agent has no public site. Reachability is inferred from kiln-core runs.",
      },
      { name: "github", ok: githubOk, detail: githubDetail },
    ],
  };
}

export async function loadRoom(session: StoredSession, mock: boolean): Promise<{ room: RunsResponse; projects: Project[] }> {
  if (mock) return { room: mockRuns(session), projects: mockProjects() };
  const response = await fetch(`${CORE_URL}/runs`, {
    headers: { authorization: `Bearer ${session.token}` },
  });
  if (!response.ok) throw new Error(await readError(response));
  const room = (await response.json()) as RunsResponse;
  let projects: Project[] = [];
  try {
    projects = await listProjects(session);
  } catch {
    projects = [];
  }
  return { room: { ...room, lines: room.lines ?? [] }, projects };
}
