import { NextResponse } from "next/server";
import { env } from "@/lib/env";

// Public settings the sign-in panel needs. The Google client ID is public by design.
export async function GET() {
  return NextResponse.json({
    googleClientId: env.googleClientId || null,
    phoneCodes: env.smsMode, // "demo" shows the code on screen
  });
}
