import { sessionCookieOptions } from "./cookie-options";
import { cookies } from "next/headers";
import { tokenFromRequest } from "./session-token";
import { SignJWT, jwtVerify } from "jose";
import { env, requireSessionSecret } from "./env";
import { rateLimit } from "./rate-limit";
import { verifyPassword } from "./password";
import { audit } from "./audit";

export const ADMIN_COOKIE = "admin_session";
const SESSION_HOURS = 2;

export type AdminSession = { sub: string; role: "admin" };

// Create a signed session token. The browser cannot change it without the secret,
// so changing a cookie or the URL cannot grant admin access.
export async function createAdminToken(username: string): Promise<string> {
  return new SignJWT({ role: "admin" })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(username)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_HOURS}h`)
    .sign(requireSessionSecret());
}

export async function verifyAdminToken(token: string | undefined): Promise<AdminSession | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, requireSessionSecret(), { algorithms: ["HS256"] });
    if (payload.role !== "admin" || typeof payload.sub !== "string") return null;
    return { sub: payload.sub, role: "admin" };
  } catch {
    return null;
  }
}

// Used by server components and route handlers. Always checks the signature on the server.
export async function getAdminSession(): Promise<AdminSession | null> {
  const store = await cookies();
  return verifyAdminToken(store.get(ADMIN_COOKIE)?.value);
}

export async function getAdminSessionFromRequest(req: Request): Promise<AdminSession | null> {
  return verifyAdminToken(await tokenFromRequest(req, ADMIN_COOKIE));
}

export function adminCookieOptions(maxAgeSeconds: number) {
  return sessionCookieOptions(maxAgeSeconds);
}

// Brute-force protection: after 5 wrong passwords, lock that IP+username for 15 minutes.
export async function attemptAdminLogin(ip: string, username: string, password: string) {
  const key = `login:${ip}:${username.toLowerCase()}`;
  const limit = rateLimit(key, 5, 15 * 60_000);
  if (!limit.ok) {
    await audit("admin.login.locked", { ip });
    return { ok: false as const, reason: "locked", retryAfterSeconds: limit.retryAfterSeconds };
  }

  const userOk = username === env.adminUsername;
  // Always run the password check, so response time does not reveal whether the username exists.
  const passOk = await verifyPassword(password, env.adminPasswordHash);
  if (!userOk || !passOk) {
    await audit("admin.login.failure", { ip });
    return { ok: false as const, reason: "invalid" };
  }

  await audit("admin.login.success", { ip });
  return { ok: true as const };
}
