import { NextResponse } from "next/server";
import { requireAdmin, isResponse } from "@/lib/guard";
import { read } from "@/lib/db";
import { NO_STORE } from "@/lib/http";

// All data the admin dashboard shows. Requires a valid admin login (header or cookie).
export async function GET(req: Request) {
  const guard = await requireAdmin(req);
  if (isResponse(guard)) return guard;
  const data = await read((db) => ({
    orders: [...db.orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    menu: db.menu,
    bookings: [...db.bookings].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    rooms: db.rooms,
    roomTypes: db.roomTypes,
  }));
  return NextResponse.json({ user: guard.session.sub, ...data }, { headers: NO_STORE });
}
