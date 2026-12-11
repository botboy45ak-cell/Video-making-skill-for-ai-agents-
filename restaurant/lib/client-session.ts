"use client";
// Keeps the login token for THIS browser tab only (sessionStorage).
// It is cleared when the tab closes. It is sent as an Authorization header, which browsers
// never attach automatically, so other websites cannot make requests with it.
export type SessionKind = "admin" | "customer";

const key = (kind: SessionKind) => `spice:${kind}:token`;

export function saveToken(kind: SessionKind, token?: string) {
  if (token) sessionStorage.setItem(key(kind), token);
}

export function getToken(kind: SessionKind): string | null {
  if (typeof window === "undefined") return null;
  return sessionStorage.getItem(key(kind));
}

export function clearToken(kind: SessionKind) {
  sessionStorage.removeItem(key(kind));
}

export function authHeaders(kind: SessionKind): Record<string, string> {
  const token = getToken(kind);
  // Sent twice: the standard header, and a backup header in case a proxy removes the first.
  return token ? { Authorization: `Bearer ${token}`, "X-Spice-Token": token } : {};
}
