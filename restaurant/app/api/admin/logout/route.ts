import { NextResponse } from "next/server";
import { adminCookieOptions, ADMIN_COOKIE } from "@/lib/auth";
import { isSameOrigin, NO_STORE, apiError } from "@/lib/http";

export async function POST(req: Request) {
  if (!isSameOrigin(req)) return apiError(403, "Request blocked.");
  const res = NextResponse.json({ ok: true }, { headers: NO_STORE });
  res.cookies.set(ADMIN_COOKIE, "", adminCookieOptions(0));
  return res;
}
