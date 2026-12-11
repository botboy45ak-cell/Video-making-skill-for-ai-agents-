import { NextResponse } from "next/server";
import { transact, newId, type MenuItem } from "@/lib/db";
import { requireAdmin, isResponse } from "@/lib/guard";
import { apiError, NO_STORE, readJson } from "@/lib/http";
import { menuItemSchema } from "@/lib/validation";
import { audit } from "@/lib/audit";

export async function POST(req: Request) {
  const guard = await requireAdmin(req);
  if (isResponse(guard)) return guard;
  const parsed = menuItemSchema.safeParse(await readJson(req));
  if (!parsed.success) return apiError(400, parsed.error.issues[0]?.message ?? "Invalid menu item.");

  const item: MenuItem = { id: newId(), ...parsed.data };
  await transact((db) => {
    db.menu.push(item);
  });
  await audit("admin.menu.change", { ip: guard.ip, admin: guard.session.sub, action: "create", itemId: item.id });
  return NextResponse.json({ item }, { status: 201, headers: NO_STORE });
}
