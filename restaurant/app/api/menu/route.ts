import { NextResponse } from "next/server";
import { read } from "@/lib/db";

export async function GET() {
  const menu = await read((db) => db.menu);
  return NextResponse.json({ menu }, { headers: { "Cache-Control": "public, max-age=30" } });
}
