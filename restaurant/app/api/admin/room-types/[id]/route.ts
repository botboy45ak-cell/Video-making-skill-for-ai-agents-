import { NextResponse } from "next/server";
import { transact } from "@/lib/db";
import { requireAdmin, isResponse } from "@/lib/guard";
import { apiError, NO_STORE, readJson } from "@/lib/http";
import { roomTypePatchSchema } from "@/lib/validation";
import { audit } from "@/lib/audit";

// Change a room type's nightly price, capacity, name, or description.
export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const guard = await requireAdmin(req);
  if (isResponse(guard)) return guard;
  const { id } = await ctx.params;
  const parsed = roomTypePatchSchema.safeParse(await readJson(req));
  if (!parsed.success) return apiError(400, parsed.error.issues[0]?.message ?? "Invalid room change.");

  const updated = await transact((db) => {
    const rt = db.roomTypes.find((r) => r.id === id);
    if (!rt) return null;
    Object.assign(rt, parsed.data);
    return rt;
  });
  if (!updated) return apiError(404, "Room type not found.");
  await audit("admin.roomtype.change", { ip: guard.ip, admin: guard.session.sub, roomTypeId: id });
  return NextResponse.json({ roomType: updated }, { headers: NO_STORE });
}
