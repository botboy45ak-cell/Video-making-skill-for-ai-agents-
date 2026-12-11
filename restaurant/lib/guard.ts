import { NextResponse } from "next/server";
import { getAdminSessionFromRequest, type AdminSession } from "./auth";
import { audit } from "./audit";
import { apiError, getClientIp, isSameOrigin } from "./http";

// Every admin API route calls this. It is the real security check.
// (Middleware redirects are only a convenience; they can be bypassed, so we check here too.)
export async function requireAdmin(req: Request): Promise<{ session: AdminSession; ip: string } | NextResponse> {
  const ip = getClientIp(req);
  const session = await getAdminSessionFromRequest(req);
  if (!session) {
    await audit("admin.unauthorized", { ip, path: new URL(req.url).pathname });
    return apiError(401, "Please log in.");
  }
  // CSRF defence for state-changing requests: the Origin must be our own site.
  if (req.method !== "GET" && !isSameOrigin(req)) {
    await audit("csrf.blocked", { ip, path: new URL(req.url).pathname });
    return apiError(403, "Request blocked.");
  }
  return { session, ip };
}

export function isResponse(x: unknown): x is NextResponse {
  return x instanceof NextResponse;
}
