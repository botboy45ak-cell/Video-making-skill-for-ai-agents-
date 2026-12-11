import { NextResponse } from "next/server";
import { env } from "./env";

// Get the caller's IP. Only trust proxy headers when deployed behind a known proxy
// (Vercel / Cloudflare set these). Otherwise a client could fake its own IP.
export function getClientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded && env.isProduction) {
    return forwarded.split(",")[0].trim().slice(0, 64);
  }
  return req.headers.get("x-real-ip")?.slice(0, 64) ?? "local";
}

// CSRF protection: a malicious site cannot make the browser send a state-changing
// request to us with a matching Origin header. We require the Origin to match our site.
export function isSameOrigin(req: Request): boolean {
  // Browsers set Sec-Fetch-Site themselves and page scripts cannot change it.
  // Behind a proxy the Host header may not match the public address, so trust this first.
  const fetchSite = req.headers.get("sec-fetch-site");
  if (fetchSite === "same-origin") return true;
  if (fetchSite === "cross-site" || fetchSite === "same-site") return false;

  const origin = req.headers.get("origin");
  if (!origin) {
    // Non-browser tools (curl) send no Origin. Browsers always send it on POST.
    return !env.isProduction;
  }
  let originHost: string;
  try {
    originHost = new URL(origin).host;
  } catch {
    return false;
  }
  // Behind a proxy (hosting platform, preview), the public host arrives in x-forwarded-host.
  const forwarded = req.headers.get("x-forwarded-host")?.split(",")[0].trim();
  const host = forwarded || req.headers.get("host");
  if (host && originHost === host) return true;
  try {
    return new URL(env.siteUrl).host === originHost;
  } catch {
    return false;
  }
}

// Read a JSON body with a size limit, so attackers cannot send huge payloads.
export async function readJson(req: Request, maxBytes = 16 * 1024): Promise<unknown | null> {
  const length = Number(req.headers.get("content-length") ?? "0");
  if (length > maxBytes) return null;
  const text = await req.text();
  if (text.length > maxBytes) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

export function apiError(status: number, message: string, headers?: Record<string, string>) {
  // Generic messages only. Never leak stack traces or internal details.
  return NextResponse.json({ error: message }, { status, headers });
}

export const NO_STORE = { "Cache-Control": "no-store" };
