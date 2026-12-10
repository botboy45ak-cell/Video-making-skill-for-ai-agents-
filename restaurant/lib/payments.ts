import { env } from "./env";
import { hmacSha256Hex, safeEqual } from "./security-crypto";

// Payment gateway helpers. Two modes:
//  - "demo": a fake Razorpay-style screen. No money moves. Same code paths otherwise.
//  - "razorpay": real Razorpay API. Needs keys from the Razorpay dashboard.

const RAZORPAY_API = "https://api.razorpay.com/v1";

function razorpayAuthHeader(): string {
  return "Basic " + Buffer.from(`${env.razorpayKeyId}:${env.razorpayKeySecret}`).toString("base64");
}

// Create a payment order on Razorpay. The amount comes from our server, never from the browser.
export async function createGatewayOrder(amountPaise: number, receipt: string): Promise<string> {
  if (env.paymentMode === "demo") {
    return `demo_order_${receipt.slice(0, 8)}_${Date.now()}`;
  }
  const res = await fetch(`${RAZORPAY_API}/orders`, {
    method: "POST",
    headers: { Authorization: razorpayAuthHeader(), "Content-Type": "application/json" },
    body: JSON.stringify({ amount: amountPaise, currency: "INR", receipt }),
  });
  if (!res.ok) throw new Error("Payment gateway error");
  const data = (await res.json()) as { id?: string };
  if (!data.id) throw new Error("Payment gateway error");
  return data.id;
}

// Step 1 of payment verification: the signature proves Razorpay really produced this
// payment and that it belongs to this order. Without it, anyone could type "paid".
export function verifyRazorpaySignature(gatewayOrderId: string, paymentId: string, signature: string): boolean {
  const expected = hmacSha256Hex(`${gatewayOrderId}|${paymentId}`, env.razorpayKeySecret);
  return safeEqual(expected, signature);
}

// Step 2: double-check with Razorpay directly that the money was really captured,
// and that the amount matches what we charged. Defends against replayed or mismatched payments.
export async function fetchPaymentFromGateway(paymentId: string) {
  const res = await fetch(`${RAZORPAY_API}/payments/${encodeURIComponent(paymentId)}`, {
    headers: { Authorization: razorpayAuthHeader() },
  });
  if (!res.ok) return null;
  return (await res.json()) as { id: string; order_id: string; amount: number; status: string };
}

// Webhooks are sent by Razorpay directly to our server. We verify their signature
// using the webhook secret, so fake webhooks from attackers are rejected.
export function verifyWebhookSignature(rawBody: string, signature: string | null): boolean {
  if (!signature || !env.razorpayWebhookSecret) return false;
  const expected = hmacSha256Hex(rawBody, env.razorpayWebhookSecret);
  return safeEqual(expected, signature);
}
