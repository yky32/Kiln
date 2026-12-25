const TOKEN_KEY = "kiln.session.token";
const NAME_KEY = "kiln.session.name";

export type StoredSession = {
  token: string;
  displayName: string;
};

export function readSession(): StoredSession | null {
  if (typeof window === "undefined") return null;
  const token = window.localStorage.getItem(TOKEN_KEY);
  const displayName = window.localStorage.getItem(NAME_KEY);
  if (!token || !displayName) return null;
  return { token, displayName };
}

export function writeSession(session: StoredSession): void {
  window.localStorage.setItem(TOKEN_KEY, session.token);
  window.localStorage.setItem(NAME_KEY, session.displayName);
}

export function clearSession(): void {
  window.localStorage.removeItem(TOKEN_KEY);
  window.localStorage.removeItem(NAME_KEY);
}
