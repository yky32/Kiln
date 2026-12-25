const TOKEN_KEY = "kiln.session.token";
const NAME_KEY = "kiln.session.name";
const ID_KEY = "kiln.session.id";
const LOGIN_KEY = "kiln.session.githubLogin";

export type StoredSession = {
  token: string;
  displayName: string;
  sessionId: string;
  githubLogin: string | null;
};

export function readSession(): StoredSession | null {
  if (typeof window === "undefined") return null;
  const token = window.localStorage.getItem(TOKEN_KEY);
  const displayName = window.localStorage.getItem(NAME_KEY);
  const sessionId = window.localStorage.getItem(ID_KEY);
  if (!token || !displayName || !sessionId) return null;
  return {
    token,
    displayName,
    sessionId,
    githubLogin: window.localStorage.getItem(LOGIN_KEY),
  };
}

export function writeSession(session: StoredSession): void {
  window.localStorage.setItem(TOKEN_KEY, session.token);
  window.localStorage.setItem(NAME_KEY, session.displayName);
  window.localStorage.setItem(ID_KEY, session.sessionId);
  if (session.githubLogin) window.localStorage.setItem(LOGIN_KEY, session.githubLogin);
  else window.localStorage.removeItem(LOGIN_KEY);
}

export function clearSession(): void {
  window.localStorage.removeItem(TOKEN_KEY);
  window.localStorage.removeItem(NAME_KEY);
  window.localStorage.removeItem(ID_KEY);
  window.localStorage.removeItem(LOGIN_KEY);
}
