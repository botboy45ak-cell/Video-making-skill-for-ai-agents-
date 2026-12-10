import { NextResponse } from "next/server";
import { getAdminSessionFromRequest } from "@/lib/auth";
import { NO_STORE } from "@/lib/http";

// The login page calls this to confirm the browser actually kept the admin session cookie.
export async function GET(req: Request) {
  const session = await getAdminSessionFromRequest(req);
  if (!session) return NextResponse.json({ ok: false }, { status: 401, headers: NO_STORE });
  return NextResponse.json({ ok: true, user: session.sub }, { headers: NO_STORE });
}
