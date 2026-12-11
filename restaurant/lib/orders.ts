import { audit } from "./audit";
import { createGatewayOrder } from "./payments";
import { newToken, hashToken, safeEqual } from "./security-crypto";
import { transact, read, newId, type Order, type OrderStatus, type MenuItem } from "./db";
import { priceOrder, BusinessRuleError, type CartLine } from "./pricing";
import { mergeSettings } from "./settings";
import { env } from "./env";

export async function createOrder(input: {
  items: CartLine[];
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  paymentMethod: "cod" | "online";
}, ip: string) {
  // Price and create in ONE transaction, so the menu cannot change in between.
  const token = newToken();
  const order = await transact((db) => {
    const s = mergeSettings(db.settings);
    if (!s.acceptingOrders) throw new BusinessRuleError("We are not taking orders right now. Please try again later.");
    const priced = priceOrder(input.items, db.menu as MenuItem[], {
      deliveryFeePaise: s.deliveryFeePaise,
      taxRateBasisPoints: s.taxRateBasisPoints,
    });
    const now = new Date().toISOString();
    const record: Order = {
      id: newId(),
      trackingTokenHash: hashToken(token),
      customerName: input.customerName,
      customerPhone: input.customerPhone,
      customerAddress: input.customerAddress,
      items: priced.items,
      subtotalPaise: priced.subtotalPaise,
      deliveryFeePaise: priced.deliveryFeePaise,
      taxPaise: priced.taxPaise,
      totalPaise: priced.totalPaise,
      paymentMethod: input.paymentMethod,
      paymentStatus: input.paymentMethod === "cod" ? "cod_due" : "pending",
      status: "placed",
      createdAt: now,
      updatedAt: now,
    };
    db.orders.push(record);
    return record;
  });

  let gatewayOrderId: string | undefined;
  if (order.paymentMethod === "online") {
    gatewayOrderId = await createGatewayOrder(order.totalPaise, order.id);
    await transact((db) => {
      const o = db.orders.find((x) => x.id === order.id);
      if (o) o.gatewayOrderId = gatewayOrderId;
    });
  }

  await audit("order.created", { ip, orderId: order.id, total: order.totalPaise, method: order.paymentMethod });
  return { order, token, gatewayOrderId };
}

// Find an order and check the caller knows its secret tracking token.
// Knowing the order number alone is NOT enough (this stops ID guessing / IDOR attacks).
export async function getOrderForToken(orderId: string, token: string): Promise<Order | null> {
  const order = await read((db) => db.orders.find((o) => o.id === orderId) ?? null);
  if (!order) return null;
  return safeEqual(hashToken(token), order.trackingTokenHash) ? order : null;
}

export function publicOrderView(o: Order) {
  // Only return what the customer needs. Never return hashes or other customers' data.
  return {
    id: o.id,
    status: o.status,
    paymentMethod: o.paymentMethod,
    paymentStatus: o.paymentStatus,
    items: o.items.map((i) => ({ name: i.name, quantity: i.quantity, lineTotalPaise: i.lineTotalPaise, image: i.image })),
    subtotalPaise: o.subtotalPaise,
    taxPaise: o.taxPaise,
    deliveryFeePaise: o.deliveryFeePaise,
    totalPaise: o.totalPaise,
    createdAt: o.createdAt,
  };
}

// Mark an online payment as paid. Idempotent: running it twice does nothing the second time,
// so a replayed webhook cannot double-count.
export async function markOrderPaid(orderId: string, paymentId: string): Promise<boolean> {
  return transact((db) => {
    const o = db.orders.find((x) => x.id === orderId);
    if (!o || o.paymentStatus === "paid") return false;
    o.paymentStatus = "paid";
    o.paymentId = paymentId;
    o.updatedAt = new Date().toISOString();
    return true;
  });
}

const TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  placed: ["preparing", "cancelled"],
  preparing: ["out_for_delivery", "cancelled"],
  out_for_delivery: ["delivered"],
  delivered: [],
  cancelled: [],
};

export async function changeOrderStatus(orderId: string, next: OrderStatus, ip: string, admin: string) {
  return transact((db) => {
    const o = db.orders.find((x) => x.id === orderId);
    if (!o) return { ok: false as const, reason: "not_found" };
    if (!TRANSITIONS[o.status].includes(next)) return { ok: false as const, reason: "invalid_transition" };
    o.status = next;
    if (next === "delivered" && o.paymentMethod === "cod") o.paymentStatus = "paid";
    o.updatedAt = new Date().toISOString();
    return { ok: true as const };
  }).then(async (r) => {
    await audit("admin.order.status", { ip, admin, orderId, to: next });
    return r;
  });
}

export const isDemo = () => env.paymentMode === "demo";
