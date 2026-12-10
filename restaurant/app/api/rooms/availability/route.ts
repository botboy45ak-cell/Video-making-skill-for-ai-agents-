import { NextResponse } from "next/server";
import { availabilityQuerySchema } from "@/lib/validation";
import { searchAvailability, BookingError } from "@/lib/bookings";
import { apiError, NO_STORE } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";

// Public: which room types are free for the dates, and what they cost. Never shows guest data.
export async function GET(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? req.headers.get("x-real-ip") ?? "local";
  const limit = rateLimit(`avail:${ip}`, 60, 60_000);
  if (!limit.ok) return apiError(429, "Too many searches. Please wait a moment.", { "Retry-After": String(limit.retryAfterSeconds) });

  const url = new URL(req.url);
  const parsed = availabilityQuerySchema.safeParse({
    checkIn: url.searchParams.get("checkIn") ?? "",
    checkOut: url.searchParams.get("checkOut") ?? "",
    guests: url.searchParams.get("guests") ?? "2",
  });
  if (!parsed.success) return apiError(400, parsed.error.issues[0]?.message ?? "Invalid dates.");
  try {
    const results = await searchAvailability(parsed.data.checkIn, parsed.data.checkOut, parsed.data.guests);
    return NextResponse.json({ results }, { headers: NO_STORE });
  } catch (err) {
    if (err instanceof BookingError) return apiError(400, err.message);
    return apiError(500, "Could not check availability. Please try again.");
  }
}
