import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError, getClientIp, isSameOrigin, NO_STORE, readJson } from "@/lib/http";
import { checkOtp } from "@/lib/otp";
import { rateLimit } from "@/lib/rate-limit";
import { normalizePhone } from "@/lib/client-validate";
import { createCustomerToken, customerCookieOptions, CUSTOMER_COOKIE, findOrCreateByPhone } from "@/lib/customer-auth";

const schema = z.object({ phone: z.string().min(10).max(16), code: z.string().regex(/^\d{6}$/) }).strict();

export async function POST(req: Request) {
  const ip = getClientIp(req);
  if (!isSameOrigin(req)) return apiError(403, "Request blocked.");
  const limit = rateLimit(`otp-verify-ip:${ip}`, 30, 10 * 60_000);
  if (!limit.ok) return apiError(429, "Too many attempts. Please wait a few minutes.", { "Retry-After": String(limit.retryAfterSeconds) });

  const parsed = schema.safeParse(await readJson(req));
  if (!parsed.success) return apiError(400, "Enter the 6-digit code.");
  const phone = normalizePhone(parsed.data.phone);
  if (!checkOtp(phone, parsed.data.code)) return apiError(401, "That code is wrong or has expired. Please request a new one.");

  const customer = await findOrCreateByPhone(phone);
  const token = await createCustomerToken(customer.id);
  const res = NextResponse.json({ ok: true, name: customer.name, token }, { headers: NO_STORE });
  res.cookies.set(CUSTOMER_COOKIE, token, customerCookieOptions(60 * 60 * 24 * 14));
  return res;
}
