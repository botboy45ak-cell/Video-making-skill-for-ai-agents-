import { getOrderForToken, markOrderPaid } from "./orders";
import { getBookingForToken, markBookingPaid } from "./bookings";
import { read, type Order, type Booking } from "./db";

// One payment engine for two kinds of things: restaurant orders and hotel bookings.
export type Payable = { kind: "order"; record: Order } | { kind: "booking"; record: Booking };

export async function findPayableForToken(id: string, token: string): Promise<Payable | null> {
  const order = await getOrderForToken(id, token);
  if (order) return { kind: "order", record: order };
  const booking = await getBookingForToken(id, token);
  if (booking) return { kind: "booking", record: booking };
  return null;
}

export async function findByGatewayOrderId(gatewayOrderId: string): Promise<Payable | null> {
  return read((db) => {
    const order = db.orders.find((o) => o.gatewayOrderId === gatewayOrderId);
    if (order) return { kind: "order" as const, record: order };
    const booking = db.bookings.find((b) => b.gatewayOrderId === gatewayOrderId);
    if (booking) return { kind: "booking" as const, record: booking };
    return null;
  });
}

export function markPayablePaid(p: Payable, paymentId: string): Promise<boolean> {
  return p.kind === "order" ? markOrderPaid(p.record.id, paymentId) : markBookingPaid(p.record.id, paymentId);
}

export function isPaid(p: Payable): boolean {
  return p.kind === "order" ? p.record.paymentStatus === "paid" : p.record.paymentStatus === "paid";
}
