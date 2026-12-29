import type {
  GitHubRepoOption,
  GitHubReposResponse,
  Project,
  ProjectsResponse,
  ThinkingProcess,
  UpdateThinkingProcessRequest,
} from "@kiln/types";
import { CORE_URL, probeCore, readError } from "./core";
import { isMockSession } from "./mock";
import { readSession, type StoredSession } from "./session";

export type SetupBoot = {
  session: StoredSession | null;
  mock: boolean;
};

export async function bootSetup(): Promise<SetupBoot> {
  const options = await probeCore();
  const mock = options === null;
  const stored = readSession();
  if (!stored) return { session: null, mock };
  if (mock) return { session: isMockSession(stored) ? stored : null, mock: true };
  if (isMockSession(stored)) return { session: null, mock: false };
  try {
    const response = await fetch(`${CORE_URL}/sessions/${stored.sessionId}`, {
      headers: { authorization: `Bearer ${stored.token}` },
    });
    if (!response.ok) return { session: null, mock: false };
    return { session: stored, mock: false };
  } catch {
    return { session: stored, mock: true };
  }
}

export async function listProjects(session: StoredSession): Promise<Project[]> {
  const response = await fetch(`${CORE_URL}/projects`, {
    headers: { authorization: `Bearer ${session.token}` },
  });
  if (!response.ok) throw new Error(await readError(response));
  return ((await response.json()) as ProjectsResponse).projects ?? [];
}

export async function createProject(session: StoredSession, name: string): Promise<Project> {
  const response = await fetch(`${CORE_URL}/projects`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${session.token}`,
    },
    body: JSON.stringify({ name }),
  });
  if (!response.ok) throw new Error(await readError(response));
  return (await response.json()) as Project;
}

export async function listGitHubRepos(session: StoredSession): Promise<GitHubRepoOption[]> {
  const response = await fetch(`${CORE_URL}/github-repos`, {
    headers: { authorization: `Bearer ${session.token}` },
  });
  if (!response.ok) throw new Error(await readError(response));
  return ((await response.json()) as GitHubReposResponse).repos ?? [];
}

export async function getThinkingProcess(session: StoredSession, projectId: string): Promise<ThinkingProcess> {
  const response = await fetch(`${CORE_URL}/projects/${encodeURIComponent(projectId)}/thinking-processes`, {
    headers: { authorization: `Bearer ${session.token}` },
  });
  if (!response.ok) throw new Error(await readError(response));
  return (await response.json()) as ThinkingProcess;
}

export async function updateThinkingProcess(
  session: StoredSession,
  projectId: string,
  body: UpdateThinkingProcessRequest,
): Promise<ThinkingProcess> {
  const response = await fetch(`${CORE_URL}/projects/${encodeURIComponent(projectId)}/thinking-processes`, {
    method: "PUT",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${session.token}`,
    },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error(await readError(response));
  return (await response.json()) as ThinkingProcess;
}

export async function connectProjectRepo(session: StoredSession, projectId: string, repo: string): Promise<Project> {
  const response = await fetch(`${CORE_URL}/projects/${encodeURIComponent(projectId)}/repos`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${session.token}`,
    },
    body: JSON.stringify({ repo }),
  });
  if (!response.ok) throw new Error(await readError(response));
  return (await response.json()) as Project;
}
