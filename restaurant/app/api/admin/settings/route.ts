import { NextResponse } from "next/server";
import { transact } from "@/lib/db";
import { requireAdmin, isResponse } from "@/lib/guard";
import { apiError, NO_STORE, readJson } from "@/lib/http";
import { settingsPatchSchema } from "@/lib/validation";
import { mergeSettings } from "@/lib/settings";
import { audit } from "@/lib/audit";

// Owner settings: delivery fee, tax, open or closed for orders and bookings, banner and contact details.
export async function PATCH(req: Request) {
  const guard = await requireAdmin(req);
  if (isResponse(guard)) return guard;
  const parsed = settingsPatchSchema.safeParse(await readJson(req));
  if (!parsed.success) return apiError(400, parsed.error.issues[0]?.message ?? "Invalid settings.");

  const settings = await transact((db) => {
    db.settings = { ...(db.settings ?? {}), ...parsed.data };
    return mergeSettings(db.settings);
  });
  await audit("admin.settings.change", { ip: guard.ip, admin: guard.session.sub, fields: Object.keys(parsed.data).join(",") });
  return NextResponse.json({ settings }, { headers: NO_STORE });
}
