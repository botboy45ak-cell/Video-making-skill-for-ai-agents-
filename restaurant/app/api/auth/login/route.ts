import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError, getClientIp, isSameOrigin, NO_STORE, readJson } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { loginCustomer, createCustomerToken, customerCookieOptions, CUSTOMER_COOKIE } from "@/lib/customer-auth";

const schema = z.object({ email: z.email().max(120), password: z.string().min(1).max(128) }).strict();

export async function POST(req: Request) {
  const ip = getClientIp(req);
  if (!isSameOrigin(req)) return apiError(403, "Request blocked.");
  const parsed = schema.safeParse(await readJson(req));
  if (!parsed.success) return apiError(400, "Enter your email and password.");

  const limit = rateLimit(`clogin:${ip}:${parsed.data.email.toLowerCase()}`, 8, 15 * 60_000);
  if (!limit.ok) return apiError(429, "Too many failed attempts. Try again in 15 minutes.", { "Retry-After": String(limit.retryAfterSeconds) });

  const customer = await loginCustomer(parsed.data.email, parsed.data.password, ip);
  if (!customer) return apiError(401, "Incorrect email or password.");

  const token = await createCustomerToken(customer.id);
  const res = NextResponse.json({ ok: true, name: customer.name, token }, { headers: NO_STORE });
  res.cookies.set(CUSTOMER_COOKIE, token, customerCookieOptions(60 * 60 * 24 * 14));
  return res;
}
