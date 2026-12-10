import { NextResponse } from "next/server";
import { apiError, NO_STORE } from "@/lib/http";
import { getBookingForToken, publicBookingView } from "@/lib/bookings";

// Guests view a booking with the id AND the secret token (header, not URL).
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const token = req.headers.get("x-order-token") ?? "";
  if (!/^[0-9a-f-]{36}$/i.test(id) || token.length < 20) return apiError(404, "Booking not found.");
  const booking = await getBookingForToken(id, token);
  if (!booking) return apiError(404, "Booking not found.");
  return NextResponse.json({ booking: publicBookingView(booking) }, { headers: NO_STORE });
}
