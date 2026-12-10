import { env } from "./env";

// Session cookie settings, shared by the admin and customer logins.
// In production the site can run inside another website's frame (the hosting preview),
// and browsers only keep cookies there if they are SameSite=None + Secure + Partitioned.
// Cross-site request forgery is blocked by the Origin / Sec-Fetch-Site checks in
// lib/http.ts and lib/guard.ts, not by SameSite alone.
export function sessionCookieOptions(maxAgeSeconds: number) {
  if (env.isProduction) {
    return {
      httpOnly: true, // JavaScript on the page cannot read it
      secure: true, // HTTPS only
      sameSite: "none" as const,
      partitioned: true,
      path: "/",
      maxAge: maxAgeSeconds,
    };
  }
  // Local development (plain http://localhost) cannot use Secure cookies.
  return { httpOnly: true, secure: false, sameSite: "lax" as const, path: "/", maxAge: maxAgeSeconds };
}
