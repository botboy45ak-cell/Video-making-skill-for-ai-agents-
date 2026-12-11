import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError, getClientIp, isSameOrigin, NO_STORE, readJson } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { GoogleAuthError, verifyGoogleCredential } from "@/lib/google-auth";
import { createCustomerToken, customerCookieOptions, CUSTOMER_COOKIE, findOrCreateByGoogle } from "@/lib/customer-auth";

const schema = z.object({ credential: z.string().min(20).max(4096) }).strict();

export async function POST(req: Request) {
  if (!isSameOrigin(req)) return apiError(403, "Request blocked.");
  const limit = rateLimit(`google-ip:${getClientIp(req)}`, 20, 10 * 60_000);
  if (!limit.ok) return apiError(429, "Too many attempts. Please wait a few minutes.", { "Retry-After": String(limit.retryAfterSeconds) });

  const parsed = schema.safeParse(await readJson(req));
  if (!parsed.success) return apiError(400, "Google sign-in failed. Please try again.");
  try {
    const g = await verifyGoogleCredential(parsed.data.credential);
    const customer = await findOrCreateByGoogle(g);
    const token = await createCustomerToken(customer.id);
    const res = NextResponse.json({ ok: true, name: customer.name, token }, { headers: NO_STORE });
    res.cookies.set(CUSTOMER_COOKIE, token, customerCookieOptions(60 * 60 * 24 * 14));
    return res;
  } catch (err) {
    if (err instanceof GoogleAuthError) return apiError(err.message.includes("not set up") ? 503 : 401, err.message);
    return apiError(500, "Google sign-in failed. Please try again.");
  }
}
