"use client";
import { useEffect, useState, useCallback } from "react";
import { Money } from "./Money";
import { StepTracker } from "./StepTracker";
import { orderSteps } from "@/lib/progress";

type Order = {
  id: string;
  status: string;
  paymentMethod: "cod" | "online";
  paymentStatus: string;
  items: { name: string; quantity: number; lineTotalPaise: number; image?: string }[];
  totalPaise: number;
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
    const t = setInterval(load, 10_000);
    return () => clearInterval(t);
  }, [load]);

  if (!hasToken) {
    return <div className="card"><p>This order was placed from another browser or device, so it cannot be shown here for your privacy.</p></div>;
  }
  if (error) return <div className="error">{error}</div>;
  if (!order) return <p className="muted">Loading your order…</p>;

  const { steps, cancelled } = orderSteps(order);
  const doneCount = steps.filter((s) => s.done).length;

  return (
    <div className="track-layout">
      <div className="card">
        <p className="eyebrow">Order · {order.id.slice(0, 8).toUpperCase()}</p>
        <h2 className="track-title">
          {cancelled ? "Order cancelled" : steps.find((s) => s.current)?.label ?? "Completed"}
        </h2>
        {!cancelled && <p className="muted">{doneCount} of {steps.length} steps complete</p>}
        {order.paymentMethod === "online" && order.paymentStatus === "pending" && !cancelled && (
          <div className="notice">Payment is pending. Your order will be confirmed once payment is verified.</div>
        )}
        <StepTracker steps={steps} cancelled={cancelled} />
        {cancelled && <p className="error">This order was cancelled. Contact the restaurant for help.</p>}
        <p className="muted small">Updates automatically every 10 seconds.</p>
      </div>

      <div className="card">
        <h3>Your items</h3>
        {order.items.map((i) => (
          <div key={i.name} className="item-row">
            {i.image ? <img src={i.image} alt={i.name} loading="lazy" /> : <div className="item-noimg" aria-hidden="true" />}
            <div className="item-meta">
              <strong>{i.name}</strong>
              <span className="muted small">Qty {i.quantity}</span>
            </div>
            <Money paise={i.lineTotalPaise} />
          </div>
        ))}
        <div className="line total"><span>Total</span><Money paise={order.totalPaise} /></div>
        <p className="muted small">Payment: {order.paymentMethod === "cod" ? "Cash on delivery" : "Online"} · {order.paymentStatus.replace("_", " ")}</p>
      </div>
    </div>
  );
}
