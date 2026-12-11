import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError, getClientIp, isSameOrigin, NO_STORE, readJson } from "@/lib/http";
import { env } from "@/lib/env";
import { audit } from "@/lib/audit";
import { findPayableForToken, markPayablePaid, isPaid } from "@/lib/payable";

const schema = z
  .object({
    orderId: z.uuid(),
    token: z.string().min(20).max(120),
    outcome: z.enum(["success", "failure"]),
  })
  .strict();

// DEMO ONLY: plays the role of the payment gateway on the fake checkout screen (orders and bookings).
// It is disabled automatically when PAYMENT_MODE=razorpay, so it cannot fake payments on the live site.
export async function POST(req: Request) {
  const ip = getClientIp(req);
  if (env.paymentMode !== "demo") return apiError(404, "Not found.");
  if (!isSameOrigin(req)) return apiError(403, "Request blocked.");

  const parsed = schema.safeParse(await readJson(req));
  if (!parsed.success) return apiError(400, "Invalid request.");
  const { orderId, token, outcome } = parsed.data;

  const payable = await findPayableForToken(orderId, token);
  if (!payable) return apiError(404, "Order not found.");
  if (payable.record.paymentMethod !== "online") return apiError(400, "This is not an online payment.");

  if (outcome === "failure") {
    await audit("payment.failed", { ip, orderId, demo: 1 });
    return NextResponse.json({ ok: false }, { headers: NO_STORE });
  }
  if (!isPaid(payable)) {
    await markPayablePaid(payable, `demo_pay_${Date.now()}`);
    await audit("payment.verified", { ip, orderId, kind: payable.kind, demo: 1 });
  }
  return NextResponse.json({ ok: true }, { headers: NO_STORE });
}
