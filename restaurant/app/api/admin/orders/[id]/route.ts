import { NextResponse } from "next/server";
import { requireAdmin, isResponse } from "@/lib/guard";
import { apiError, NO_STORE, readJson } from "@/lib/http";
import { orderStatusSchema as statusSchema } from "@/lib/validation";
import { changeOrderStatus } from "@/lib/orders";

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const guard = await requireAdmin(req);
  if (isResponse(guard)) return guard;
  const { id } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return apiError(404, "Order not found.");
  const parsed = statusSchema.safeParse(await readJson(req));
  if (!parsed.success) return apiError(400, "Invalid status.");

  const result = await changeOrderStatus(id, parsed.data.status, guard.ip, guard.session.sub);
  if (!result.ok) {
    return apiError(result.reason === "not_found" ? 404 : 409, result.reason === "not_found" ? "Order not found." : "That status change is not allowed.");
  }
  return NextResponse.json({ ok: true }, { headers: NO_STORE });
}
