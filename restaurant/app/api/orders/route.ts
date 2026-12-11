import { NextResponse } from "next/server";
import { checkoutSchema } from "@/lib/validation";
import { createOrder } from "@/lib/orders";
import { apiError, getClientIp, isSameOrigin, NO_STORE, readJson } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { audit } from "@/lib/audit";
import { BusinessRuleError } from "@/lib/pricing";
import { env } from "@/lib/env";
import { getCustomerSessionFromRequest, linkToCustomer } from "@/lib/customer-auth";

export async function POST(req: Request) {
  const ip = getClientIp(req);
  if (!isSameOrigin(req)) {
    await audit("csrf.blocked", { ip, path: "/api/orders" });
    return apiError(403, "Request blocked.");
  }
  // Stricter limit for placing orders, so bots cannot spam fake orders.
  const limit = rateLimit(`order:${ip}`, 10, 60_000);
  if (!limit.ok) return apiError(429, "Too many orders. Please wait a minute.", { "Retry-After": String(limit.retryAfterSeconds) });

  // Sign-in is required before any order or booking.
  const session = await getCustomerSessionFromRequest(req);
  if (!session) return apiError(401, "Please verify your phone or Google account to place an order.");
  const body = await readJson(req);
  if (body === null) return apiError(400, "Invalid request.");
  const parsed = checkoutSchema.safeParse(body);
  if (!parsed.success) return apiError(400, parsed.error.issues[0]?.message ?? "Invalid order details.");

  try {
    const { order, token, gatewayOrderId } = await createOrder(parsed.data, ip);
    await linkToCustomer("order", order.id, session.sub);
    return NextResponse.json(
      {
        orderId: order.id,
        // The tracking token is shown ONCE. It is stored only as a hash on the server.
        trackingToken: token,
        totalPaise: order.totalPaise,
        paymentMethod: order.paymentMethod,
        paymentMode: env.paymentMode,
        gatewayOrderId: gatewayOrderId ?? null,
        // Public key ID is safe to expose (it is meant for browsers). The SECRET never leaves the server.
        razorpayKeyId: env.paymentMode === "razorpay" ? env.razorpayKeyId : null,
      },
      { status: 201, headers: NO_STORE },
    );
  } catch (err) {
    if (err instanceof BusinessRuleError) return apiError(400, err.message);
    return apiError(500, "Could not place your order. Please try again.");
  }
}
