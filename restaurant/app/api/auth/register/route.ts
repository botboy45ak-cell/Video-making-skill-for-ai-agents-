import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError, getClientIp, isSameOrigin, NO_STORE, readJson } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { indianPhone } from "@/lib/validation";
import { registerCustomer, AuthError, createCustomerToken, customerCookieOptions, CUSTOMER_COOKIE } from "@/lib/customer-auth";

const schema = z
  .object({
    name: z.string().trim().min(2).max(60).regex(/^[\p{L} .'-]+$/u, "Invalid name"),
    email: z.email().max(120),
    phone: indianPhone,
    password: z.string().min(8, "Password must be at least 8 characters").max(128),
  })
  .strict();

export async function POST(req: Request) {
  const ip = getClientIp(req);
  if (!isSameOrigin(req)) return apiError(403, "Request blocked.");
  const limit = rateLimit(`register:${ip}`, 10, 15 * 60_000);
  if (!limit.ok) return apiError(429, "Too many attempts. Please try again later.", { "Retry-After": String(limit.retryAfterSeconds) });

  const parsed = schema.safeParse(await readJson(req));
  if (!parsed.success) return apiError(400, parsed.error.issues[0]?.message ?? "Please check your details.");
  try {
    const customer = await registerCustomer(parsed.data, ip);
    const token = await createCustomerToken(customer.id);
    const res = NextResponse.json({ ok: true, name: customer.name, token }, { status: 201, headers: NO_STORE });
    res.cookies.set(CUSTOMER_COOKIE, token, customerCookieOptions(60 * 60 * 24 * 14));
    return res;
  } catch (err) {
    if (err instanceof AuthError) return apiError(409, err.message);
    return apiError(500, "Could not create your account. Please try again.");
  }
}
