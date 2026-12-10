import { NextResponse } from "next/server";
import { read } from "@/lib/db";
import { requireAdmin, isResponse } from "@/lib/guard";
import { NO_STORE } from "@/lib/http";

export async function GET(req: Request) {
  const guard = await requireAdmin(req);
  if (isResponse(guard)) return guard;
  const orders = await read((db) => [...db.orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
  return NextResponse.json({ orders }, { headers: NO_STORE });
}
