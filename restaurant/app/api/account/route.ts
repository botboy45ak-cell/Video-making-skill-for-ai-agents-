import { NextResponse } from "next/server";
import { getCustomerSessionFromRequest } from "@/lib/customer-auth";
import { accountData } from "@/lib/account";
import { apiError, getClientIp, isSameOrigin, NO_STORE, readJson } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { profileSchema } from "@/lib/validation";
import { updateProfile } from "@/lib/profile";

export async function GET(req: Request) {
  const session = await getCustomerSessionFromRequest(req);
  if (!session) return apiError(401, "Please log in.");
  const data = await accountData(session.sub);
  if (!data) return apiError(401, "Please log in.");
  return NextResponse.json(data, { headers: NO_STORE });
}

// Lets a signed-in customer update their own name and address.
export async function PATCH(req: Request) {
  if (!isSameOrigin(req)) return apiError(403, "Request blocked.");
  const ip = getClientIp(req);
  const limit = rateLimit(`profile:${ip}`, 20, 60_000);
  if (!limit.ok) return apiError(429, "Too many changes. Please wait a minute.", { "Retry-After": String(limit.retryAfterSeconds) });

  const session = await getCustomerSessionFromRequest(req);
  if (!session) return apiError(401, "Please log in.");
  const parsed = profileSchema.safeParse(await readJson(req));
  if (!parsed.success) return apiError(400, parsed.error.issues[0]?.message ?? "Invalid details.");

  const saved = await updateProfile(session.sub, parsed.data);
  if (!saved) return apiError(401, "Please log in.");
  return NextResponse.json({ customer: saved }, { headers: NO_STORE });
}
