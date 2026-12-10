"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useCart } from "./CartProvider";
import { Money } from "./Money";
import { SITE, formatMoney } from "@/lib/site";

type MenuLite = { id: string; name: string; pricePaise: number; available: boolean };
type Created = {
  orderId: string;
  trackingToken: string;
  totalPaise: number;
  paymentMethod: "cod" | "online";
  paymentMode: "demo" | "razorpay";
  gatewayOrderId: string | null;
  razorpayKeyId: string | null;
};

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

export function CheckoutForm() {
  const { lines, setQty, clear } = useCart();
  const router = useRouter();
  const [menu, setMenu] = useState<MenuLite[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [method, setMethod] = useState<"cod" | "online">("online");
  const [form, setForm] = useState({ customerName: "", customerPhone: "", customerAddress: "" });

  useEffect(() => {
    // Menu prices here are for DISPLAY only. The server recalculates the real total.
    fetch("/api/menu").then((r) => r.json()).then((d) => setMenu(d.menu ?? [])).catch(() => setError("Could not load the menu. Refresh the page."));
  }, []);

  const rows = useMemo(
    () => lines.map((l) => { const m = menu.find((x) => x.id === l.menuItemId); return { ...l, name: m?.name ?? "Item", price: m?.pricePaise ?? 0, unavailable: m ? !m.available : false }; }),
    [lines, menu],
  );
  const subtotal = rows.reduce((s, r) => s + r.price * r.quantity, 0);
  const tax = Math.round((subtotal * SITE.taxRateBasisPoints) / 10000);
  const total = subtotal + tax + (rows.length ? SITE.deliveryFee : 0);

  async function openRazorpay(created: Created, token: string) {
    await new Promise<void>((resolve, reject) => {
      if (window.Razorpay) return resolve();
      const s = document.createElement("script");
      s.src = "https://checkout.razorpay.com/v1/checkout.js";
      s.onload = () => resolve();
      s.onerror = () => reject(new Error("Could not load payment window."));
      document.body.appendChild(s);
    });
    const rzp = new window.Razorpay!({
      key: created.razorpayKeyId,
      amount: created.totalPaise,
      currency: "INR",
      name: SITE.name,
      order_id: created.gatewayOrderId,
      prefill: { name: form.customerName, contact: form.customerPhone },
      theme: { color: "#c2410c" },
      handler: async (resp: Record<string, string>) => {
        // The browser only forwards Razorpay's answer. The SERVER verifies it.
        const res = await fetch("/api/payments/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            orderId: created.orderId,
            token,
            razorpay_order_id: resp.razorpay_order_id,
            razorpay_payment_id: resp.razorpay_payment_id,
            razorpay_signature: resp.razorpay_signature,
          }),
        });
        if (res.ok) router.push(`/order/${created.orderId}`);
        else setError("Payment could not be verified. If money was deducted, contact us with your order number.");
      },
    });
    rzp.open();
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (lines.length === 0) return setError("Your cart is empty.");
    setBusy(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: lines, ...form, paymentMethod: method }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Something went wrong.");
        setBusy(false);
        return;
      }
      const created = data as Created;
      // Keep the secret tracking token in sessionStorage (not the URL), and only for this tab.
      sessionStorage.setItem(`order:${created.orderId}`, created.trackingToken);
      clear();
      if (created.paymentMethod === "cod") return router.push(`/order/${created.orderId}`);
      if (created.paymentMode === "demo") return router.push(`/pay/${created.orderId}`);
      await openRazorpay(created, created.trackingToken);
      setBusy(false);
    } catch {
      setError("Network error. Please try again.");
      setBusy(false);
    }
  }

  if (lines.length === 0) {
    return <div className="card"><p>Your cart is empty.</p><Link className="btn" href="/menu">Browse the menu</Link></div>;
  }

  return (
    <div className="grid" style={{ gridTemplateColumns: "1fr 1fr", alignItems: "start" }}>
      <div className="card">
        <h3>Your order</h3>
        {rows.map((r) => (
          <div key={r.menuItemId} className="row" style={{ padding: "6px 0", borderBottom: "1px solid var(--line)" }}>
            <div>
              <div>{r.name} {r.unavailable && <span className="tag off">Unavailable</span>}</div>
              <div className="muted"><Money paise={r.price} /> each</div>
            </div>
            <div className="stepper">
              <button aria-label="Decrease" onClick={() => setQty(r.menuItemId, r.quantity - 1)}>−</button>
              <strong>{r.quantity}</strong>
              <button aria-label="Increase" onClick={() => setQty(r.menuItemId, r.quantity + 1)}>+</button>
            </div>
          </div>
        ))}
        <div style={{ marginTop: 12 }}>
          <div className="row"><span>Subtotal</span><span>{formatMoney(subtotal)}</span></div>
          <div className="row"><span>Tax (5%)</span><span>{formatMoney(tax)}</span></div>
          <div className="row"><span>Delivery</span><span>{formatMoney(SITE.deliveryFee)}</span></div>
          <div className="row" style={{ fontWeight: 800, fontSize: "1.1rem" }}><span>Total</span><span>{formatMoney(total)}</span></div>
        </div>
        <p className="muted" style={{ fontSize: ".85rem" }}>The final total is calculated by our server when you place the order.</p>
      </div>

      <form className="card" onSubmit={submit}>
        <h3>Delivery details</h3>
        <label htmlFor="n">Full name</label>
        <input id="n" required minLength={2} maxLength={60} autoComplete="name" value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} />
        <label htmlFor="p">Mobile number</label>
        <input id="p" required inputMode="tel" autoComplete="tel" placeholder="98765 43210" value={form.customerPhone} onChange={(e) => setForm({ ...form, customerPhone: e.target.value })} />
        <label htmlFor="a">Delivery address</label>
        <textarea id="a" required minLength={10} maxLength={250} autoComplete="street-address" value={form.customerAddress} onChange={(e) => setForm({ ...form, customerAddress: e.target.value })} />
        <h3 style={{ marginTop: 18 }}>Payment</h3>
        <label><input type="radio" name="pm" checked={method === "online"} onChange={() => setMethod("online")} style={{ width: "auto", marginRight: 8 }} />Pay online (UPI / Card / Net banking)</label>
        <label><input type="radio" name="pm" checked={method === "cod"} onChange={() => setMethod("cod")} style={{ width: "auto", marginRight: 8 }} />Cash on delivery</label>
        {error && <div className="error" role="alert">{error}</div>}
        <button className="btn" type="submit" disabled={busy || rows.some((r) => r.unavailable)} style={{ marginTop: 16, width: "100%" }}>
          {busy ? "Placing order…" : `Place order · ${formatMoney(total)}`}
        </button>
      </form>
    </div>
  );
}
