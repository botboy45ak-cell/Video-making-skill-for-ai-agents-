import { NextResponse } from "next/server";
import { z } from "zod";
import { adminCookieOptions, ADMIN_COOKIE, attemptAdminLogin, createAdminToken } from "@/lib/auth";
import { apiError, getClientIp, isSameOrigin, NO_STORE, readJson } from "@/lib/http";

const schema = z.object({ username: z.string().min(1).max(64), password: z.string().min(1).max(200) }).strict();

export async function POST(req: Request) {
  const ip = getClientIp(req);
  if (!isSameOrigin(req)) return apiError(403, "Request blocked.");

  const parsed = schema.safeParse(await readJson(req));
  if (!parsed.success) return apiError(400, "Enter your username and password.");

  const result = await attemptAdminLogin(ip, parsed.data.username, parsed.data.password);
  if (!result.ok) {
    if (result.reason === "locked") {
      return apiError(429, "Too many failed attempts. Try again in 15 minutes.", {
        "Retry-After": String(result.retryAfterSeconds),
      });
    }
    // Same generic message for wrong user OR wrong password.
    return apiError(401, "Invalid username or password.");
  }

  const token = await createAdminToken(parsed.data.username);
  const res = NextResponse.json({ ok: true, token }, { headers: NO_STORE });
  res.cookies.set(ADMIN_COOKIE, token, adminCookieOptions(60 * 60 * 2));
  return res;
}
