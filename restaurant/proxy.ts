import { NextResponse, type NextRequest } from "next/server";
import { rateLimit } from "./lib/rate-limit";

// Runs before every request (Next.js 16 "proxy", formerly "middleware").
// 1) Global rate limit on the API: stops one client from hammering the server.
// 2) Quick redirect for admin pages without a session cookie.
// IMPORTANT: this is NOT the only protection. Each admin page and API route also
// verifies the signed session on the server. Nothing here can be trusted alone.
export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? req.headers.get("x-real-ip") ?? "local";

  if (pathname.startsWith("/api/")) {
    // Payment webhooks come from Razorpay's servers; they get a higher limit.
    const isWebhook = pathname === "/api/payments/webhook";
    const limit = isWebhook ? 600 : 120;
    const result = rateLimit(`api:${ip}`, limit, 60_000);
    if (!result.ok) {
      return NextResponse.json(
        { error: "Too many requests. Please slow down." },
        { status: 429, headers: { "Retry-After": String(result.retryAfterSeconds) } },
      );
    }
  }

  if (pathname.startsWith("/admin") && !pathname.startsWith("/admin/login")) {
    if (!req.cookies.get("admin_session")) {
      const url = req.nextUrl.clone();
      url.pathname = "/admin/login";
      return NextResponse.redirect(url);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/api/:path*", "/admin/:path*"],
};
