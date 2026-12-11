import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError, getClientIp, isSameOrigin, NO_STORE, readJson } from "@/lib/http";
import { requestOtp } from "@/lib/otp";
import { normalizePhone } from "@/lib/client-validate";

const schema = z.object({ phone: z.string().min(10).max(16) }).strict();

export async function POST(req: Request) {
  if (!isSameOrigin(req)) return apiError(403, "Request blocked.");
  const parsed = schema.safeParse(await readJson(req));
  if (!parsed.success) return apiError(400, "Enter a valid 10-digit mobile number.");
  const phone = normalizePhone(parsed.data.phone);
  if (!/^[6-9]\d{9}$/.test(phone)) return apiError(400, "Enter a valid 10-digit Indian mobile number.");
  try {
    const result = await requestOtp(phone, getClientIp(req));
    if (!result.ok) return apiError(429, result.error, result.retryAfterSeconds ? { "Retry-After": String(result.retryAfterSeconds) } : undefined);
    return NextResponse.json({ ok: true, demoCode: result.demoCode ?? null }, { headers: NO_STORE });
  } catch {
    return apiError(503, "We could not send the code right now. Please try again later.");
  }
}
