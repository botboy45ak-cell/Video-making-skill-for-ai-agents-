import { NextResponse } from "next/server";
import { bookingSchema } from "@/lib/validation";
import { createBooking, BookingError } from "@/lib/bookings";
import { apiError, getClientIp, isSameOrigin, NO_STORE, readJson } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { env } from "@/lib/env";
import { getCustomerById, getCustomerSessionFromRequest, linkToCustomer } from "@/lib/customer-auth";

export async function POST(req: Request) {
  const ip = getClientIp(req);
  if (!isSameOrigin(req)) return apiError(403, "Request blocked.");
  const limit = rateLimit(`booking:${ip}`, 6, 60_000);
  if (!limit.ok) return apiError(429, "Too many booking attempts. Please wait a minute.", { "Retry-After": String(limit.retryAfterSeconds) });

  // Sign-in is required before any order or booking.
  const session = await getCustomerSessionFromRequest(req);
  if (!session) return apiError(401, "Please verify your phone or Google account to book a room.");
  const parsed = bookingSchema.safeParse(await readJson(req));
  if (!parsed.success) return apiError(400, parsed.error.issues[0]?.message ?? "Please check your booking details.");

  const account = await getCustomerById(session.sub);
  if (!account) return apiError(401, "Please sign in again to book a room.");
  // Name, phone, and email come from the account when the form leaves them empty.
  const details = {
    ...parsed.data,
    guestName: parsed.data.guestName || account.name || "Guest",
    guestPhone: parsed.data.guestPhone || account.phone || "",
    guestEmail: parsed.data.guestEmail || account.email || undefined,
  };

  try {
    const { booking, token, gatewayOrderId } = await createBooking(details, ip);
    await linkToCustomer("booking", booking.id, session.sub);
    return NextResponse.json(
      {
        bookingId: booking.id,
        code: booking.code,
        trackingToken: token,
        totalPaise: booking.totalPaise,
        paymentMethod: booking.paymentMethod,
        paymentMode: env.paymentMode,
        gatewayOrderId: gatewayOrderId ?? null,
        razorpayKeyId: env.paymentMode === "razorpay" ? env.razorpayKeyId : null,
      },
      { status: 201, headers: NO_STORE },
    );
  } catch (err) {
    if (err instanceof BookingError) return apiError(409, err.message);
    return apiError(500, "Could not complete your booking. Please try again.");
  }
}
