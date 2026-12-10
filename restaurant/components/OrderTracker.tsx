"use client";
import { useEffect, useState, useCallback } from "react";
import { Money } from "./Money";

type Order = {
  id: string;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  items: { name: string; quantity: number; lineTotalPaise: number }[];
  totalPaise: number;
};

const STEPS = ["placed", "preparing", "out_for_delivery", "delivered"];
const LABELS: Record<string, string> = {
  placed: "Order placed",
  preparing: "Being prepared",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export function OrderTracker({ orderId }: { orderId: string }) {
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState("");
  const [hasToken, setHasToken] = useState(true);

  const load = useCallback(async () => {
    const token = sessionStorage.getItem(`order:${orderId}`);
    if (!token) {
      setHasToken(false);
      return;
    }
    const res = await fetch(`/api/orders/${orderId}`, { headers: { "x-order-token": token }, cache: "no-store" });
    if (!res.ok) return setError("We could not find this order on this device.");
    const data = await res.json();
    setOrder(data.order);
  }, [orderId]);

  useEffect(() => {
    load();
    const t = setInterval(load, 10_000); // refresh status every 10 seconds
    return () => clearInterval(t);
  }, [load]);

  if (!hasToken) {
    return <div className="card"><p>This order was placed from another browser or device, so it cannot be shown here for your privacy.</p></div>;
  }
  if (error) return <div className="error">{error}</div>;
  if (!order) return <p className="muted">Loading your order…</p>;

  const stepIndex = STEPS.indexOf(order.status);
  return (
    <div className="grid" style={{ gridTemplateColumns: "1fr 1fr" }}>
      <div className="card">
        <h3>Status: {LABELS[order.status] ?? order.status}</h3>
        {order.paymentMethod === "online" && order.paymentStatus === "pending" && (
          <div className="notice">Payment is pending. Your order will be confirmed once payment is verified.</div>
        )}
        <ol style={{ paddingLeft: 18 }}>
          {STEPS.map((s, i) => (
            <li key={s} style={{ color: order.status === "cancelled" ? "var(--muted)" : i <= stepIndex ? "var(--ok)" : "var(--muted)", fontWeight: i === stepIndex ? 700 : 400 }}>
              {LABELS[s]}
            </li>
          ))}
        </ol>
        {order.status === "cancelled" && <p className="error">This order was cancelled. Contact the restaurant for help.</p>}
        <p className="muted" style={{ fontSize: ".85rem" }}>Updates automatically every 10 seconds.</p>
      </div>
      <div className="card">
        <h3>Items</h3>
        {order.items.map((i) => (
          <div key={i.name} className="row"><span>{i.quantity} × {i.name}</span><Money paise={i.lineTotalPaise} /></div>
        ))}
        <hr style={{ border: 0, borderTop: "1px solid var(--line)", margin: "12px 0" }} />
        <div className="row"><strong>Total</strong><Money paise={order.totalPaise} /></div>
        <p className="muted">Payment: {order.paymentMethod === "cod" ? "Cash on delivery" : "Online"} · {order.paymentStatus.replace("_", " ")}</p>
      </div>
    </div>
  );
}
