import type { SignInOptions } from "@kiln/types";

/** kiln-core's HTTP API. Web is a pure client — it holds no GitHub credential (ADR-009). */
export const CORE_URL = process.env.NEXT_PUBLIC_CORE_URL ?? "http://localhost:8787";

const HEALTH_TIMEOUT_MS = 4_000;

/**
 * Probe kiln-core. Returns sign-in options when the public core answers as kiln-core.
 * Returns null when the backend is missing, unreachable, or not kiln-core.
 */
export async function probeCore(): Promise<SignInOptions | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), HEALTH_TIMEOUT_MS);
  try {
    const response = await fetch(`${CORE_URL}/health`, { signal: controller.signal });
    if (!response.ok) return null;
    const body = (await response.json()) as { ok?: boolean; signIn?: SignInOptions };
    if (body.ok !== true) return null;
    return body.signIn ?? { github: false, local: false };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function readError(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { error?: string };
    return body.error ?? `Request failed (${response.status})`;
  } catch {
    return `Request failed (${response.status})`;
  }
}
