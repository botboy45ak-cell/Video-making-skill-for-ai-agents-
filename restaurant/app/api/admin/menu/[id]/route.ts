import { NextResponse } from "next/server";
import { transact } from "@/lib/db";
import { requireAdmin, isResponse } from "@/lib/guard";
import { apiError, NO_STORE, readJson } from "@/lib/http";
import { menuPatchSchema } from "@/lib/validation";
import { audit } from "@/lib/audit";

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const guard = await requireAdmin(req);
  if (isResponse(guard)) return guard;
  const { id } = await ctx.params;
  const parsed = menuPatchSchema.safeParse(await readJson(req));
  if (!parsed.success) return apiError(400, parsed.error.issues[0]?.message ?? "Invalid change.");

  const updated = await transact((db) => {
    const item = db.menu.find((m) => m.id === id);
    if (!item) return null;
    Object.assign(item, parsed.data);
    return item;
  });
  if (!updated) return apiError(404, "Menu item not found.");
  await audit("admin.menu.change", { ip: guard.ip, admin: guard.session.sub, action: "update", itemId: id });
  return NextResponse.json({ item: updated }, { headers: NO_STORE });
}
