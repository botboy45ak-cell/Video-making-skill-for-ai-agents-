import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError, getClientIp, NO_STORE, readJson } from "@/lib/http";
import { env } from "@/lib/env";
import { audit } from "@/lib/audit";
import { fetchPaymentFromGateway, verifyRazorpaySignature } from "@/lib/payments";
import { findPayableForToken, markPayablePaid, isPaid } from "@/lib/payable";

const schema = z
  .object({
    orderId: z.uuid(),
    token: z.string().min(20).max(120),
    razorpay_order_id: z.string().min(5).max(80),
    razorpay_payment_id: z.string().min(5).max(80),
    razorpay_signature: z.string().min(20).max(200),
  })
  .strict();

// Called by the browser after Razorpay says "payment successful" (for orders AND bookings).
// The browser's word is NOT trusted: we check the signature and the gateway's record.
export async function POST(req: Request) {
  const ip = getClientIp(req);
  if (env.paymentMode !== "razorpay") return apiError(404, "Not found.");

  const parsed = schema.safeParse(await readJson(req));
  if (!parsed.success) return apiError(400, "Invalid payment details.");
  const { orderId, token, razorpay_order_id, razorpay_payment_id, razorpay_signature } = parsed.data;

  const payable = await findPayableForToken(orderId, token);
  if (!payable) return apiError(404, "Order not found.");
  if (isPaid(payable)) return NextResponse.json({ ok: true }, { headers: NO_STORE });

  // The gateway order id must match the one WE created. Stops paying a cheap order to confirm an expensive one.
  if (!payable.record.gatewayOrderId || payable.record.gatewayOrderId !== razorpay_order_id) {
    await audit("payment.tampered", { ip, orderId });
    return apiError(400, "Payment could not be verified.");
  }
  if (!verifyRazorpaySignature(razorpay_order_id, razorpay_payment_id, razorpay_signature)) {
    await audit("payment.tampered", { ip, orderId });
    return apiError(400, "Payment could not be verified.");
  }

  const payment = await fetchPaymentFromGateway(razorpay_payment_id);
  const captured = payment && (payment.status === "captured" || payment.status === "authorized");
  if (!payment || !captured || payment.order_id !== razorpay_order_id || payment.amount !== payable.record.totalPaise) {
    await audit("payment.failed", { ip, orderId });
    return apiError(400, "Payment could not be verified.");
  }

  await markPayablePaid(payable, razorpay_payment_id);
  await audit("payment.verified", { ip, orderId, kind: payable.kind, amount: payable.record.totalPaise });
  return NextResponse.json({ ok: true }, { headers: NO_STORE });
}
