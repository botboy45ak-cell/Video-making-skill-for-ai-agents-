import { apiError, NO_STORE } from "@/lib/http";
import { getOrderForToken, publicOrderView } from "@/lib/orders";
import { NextResponse } from "next/server";

// Customers track an order with the order id AND the secret token (sent in a header, not the URL,
// so the token does not end up in server logs or browser history).
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const token = req.headers.get("x-order-token") ?? "";
  if (!/^[0-9a-f-]{36}$/i.test(id) || token.length < 20) return apiError(404, "Order not found.");
  const order = await getOrderForToken(id, token);
  // Same message whether the order is missing or the token is wrong, so attackers learn nothing.
  if (!order) return apiError(404, "Order not found.");
  return NextResponse.json({ order: publicOrderView(order) }, { headers: NO_STORE });
}
