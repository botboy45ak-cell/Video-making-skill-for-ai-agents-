import { NextResponse } from "next/server";
import { apiError, isSameOrigin, NO_STORE } from "@/lib/http";
import { CUSTOMER_COOKIE, customerCookieOptions } from "@/lib/customer-auth";

export async function POST(req: Request) {
  if (!isSameOrigin(req)) return apiError(403, "Request blocked.");
  const res = NextResponse.json({ ok: true }, { headers: NO_STORE });
  res.cookies.set(CUSTOMER_COOKIE, "", customerCookieOptions(0));
  return res;
}
