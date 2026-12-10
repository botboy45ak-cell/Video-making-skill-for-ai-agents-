import { NextResponse } from "next/server";
import { requireAdmin, isResponse } from "@/lib/guard";
import { apiError, NO_STORE, readJson } from "@/lib/http";
import { bookingActionSchema } from "@/lib/validation";
import { bookingAction, BookingError } from "@/lib/bookings";

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const guard = await requireAdmin(req);
  if (isResponse(guard)) return guard;
  const { id } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return apiError(404, "Booking not found.");
  const parsed = bookingActionSchema.safeParse(await readJson(req));
  if (!parsed.success) return apiError(400, "Invalid action.");
  try {
    const result = await bookingAction(id, parsed.data.action, guard.ip, guard.session.sub);
    return NextResponse.json({ ok: true, result }, { headers: NO_STORE });
  } catch (err) {
    if (err instanceof BookingError) return apiError(409, err.message);
    return apiError(500, "Something went wrong.");
  }
}
