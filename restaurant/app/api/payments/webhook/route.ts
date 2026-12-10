import { NextResponse } from "next/server";
import { apiError, getClientIp } from "@/lib/http";
import { audit } from "@/lib/audit";
import { fetchPaymentFromGateway, verifyWebhookSignature } from "@/lib/payments";
import { read } from "@/lib/db";
import { markOrderPaid } from "@/lib/orders";
import { env } from "@/lib/env";

// Razorpay calls this server-to-server, even if the customer closes the browser.
// This is the most reliable way to learn that money was received.
export async function POST(req: Request) {
  const ip = getClientIp(req);
  if (env.paymentMode !== "razorpay") return apiError(404, "Not found.");

  // Read the RAW body: the signature is calculated over the exact bytes sent.
  const raw = await req.text();
  if (raw.length > 64 * 1024) return apiError(413, "Payload too large.");
  if (!verifyWebhookSignature(raw, req.headers.get("x-razorpay-signature"))) {
    await audit("webhook.invalid_signature", { ip });
    return apiError(400, "Invalid signature.");
  }

  let event: { event?: string; payload?: { payment?: { entity?: { id: string; order_id: string; amount: number } } } };
  try {
    event = JSON.parse(raw);
  } catch {
    return apiError(400, "Invalid body.");
  }

  if (event.event === "payment.captured") {
    const entity = event.payload?.payment?.entity;
    if (entity) {
      const order = await read((db) => db.orders.find((o) => o.gatewayOrderId === entity.order_id) ?? null);
      // Double-check the amount with the gateway before trusting the webhook.
      const verified = await fetchPaymentFromGateway(entity.id);
      if (order && verified?.status === "captured" && verified.amount === order.totalPaise) {
        await markOrderPaid(order.id, entity.id);
        await audit("payment.verified", { ip, orderId: order.id, source: "webhook" });
      }
    }
  }
  // Always answer 200 quickly for events we handled or ignored, so Razorpay does not keep retrying.
  return NextResponse.json({ received: true });
}
