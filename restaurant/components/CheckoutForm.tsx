"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useCart } from "./CartProvider";
import { Money } from "./Money";
import { SITE, formatMoney } from "@/lib/site";
import { checkoutMissing } from "@/lib/client-validate";
import { authHeaders } from "@/lib/client-session";
import { useAuth } from "./AuthProvider";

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

export type CheckoutSettings = { deliveryFeePaise: number; taxRateBasisPoints: number; acceptingOrders: boolean };

export function CheckoutForm({ settings }: { settings: CheckoutSettings }) {
  const { lines, setQty, clear } = useCart();
  const auth = useAuth();
  const router = useRouter();
  const [menu, setMenu] = useState<MenuLite[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [method, setMethod] = useState<"cod" | "online">("online");
  const [form, setForm] = useState({ customerName: "", customerPhone: "", customerAddress: "" });
  const [loggedIn, setLoggedIn] = useState(false);

  useEffect(() => {
    // Menu prices here are for DISPLAY only. The server recalculates the real total.
    fetch("/api/menu").then((r) => r.json()).then((d) => setMenu(d.menu ?? [])).catch(() => setError("Could not load the menu. Refresh the page."));
    // Logged-in customers get their details filled in, but can still edit them.
    fetch("/api/account", { cache: "no-store", headers: authHeaders("customer") }).then(async (r) => {
      if (!r.ok) return;
      const d = await r.json();
      setLoggedIn(true);
      setForm((f) => ({
        ...f,
        customerName: f.customerName || d.customer.name,
        customerPhone: f.customerPhone || d.customer.phone,
        customerAddress: f.customerAddress || d.customer.address || "",
      }));
    }).catch(() => {});
  }, []);

  const rows = useMemo(
    () => lines.map((l) => { const m = menu.find((x) => x.id === l.menuItemId); return { ...l, name: m?.name ?? "Item", price: m?.pricePaise ?? 0, unavailable: m ? !m.available : false }; }),
    [lines, menu],
  );
  const subtotal = rows.reduce((s, r) => s + r.price * r.quantity, 0);
  const tax = Math.round((subtotal * settings.taxRateBasisPoints) / 10000);
  const total = subtotal + tax + (rows.length ? settings.deliveryFeePaise : 0);

  // Everything still missing. The button stays muted until this list is empty.
  const missing = [
    ...(auth.signedIn ? [] : ["Sign in with Google or your phone number"]),
    ...(settings.acceptingOrders ? [] : ["Ordering is paused right now (the restaurant is not taking orders)"]),
    ...checkoutMissing({
      name: form.customerName,
      phone: form.customerPhone,
      address: form.customerAddress,
      cartCount: lines.length,
      hasUnavailable: rows.some((r) => r.unavailable),
    }),
  ];
  const ready = missing.length === 0 && !busy;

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
      theme: { color: "#b08a3e" },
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
    if (!auth.signedIn) return auth.openLogin("Sign in to place your order. It will be saved to your account.");
    if (missing.length) return setError(`Please complete: ${missing[0]}.`);
    setBusy(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeaders("customer") },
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
    <div className="checkout-grid">
      <div className="card">
        <h3>Your order</h3>
        {rows.map((r) => (
          <div key={r.menuItemId} className="line-item">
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
          <div className="row"><span>Delivery</span><span>{formatMoney(settings.deliveryFeePaise)}</span></div>
          <div className="row total"><span>Total</span><span>{formatMoney(total)}</span></div>
        </div>
        <p className="muted small">The final total is calculated by our server when you place the order.</p>
      </div>

      <form className="card" onSubmit={submit} noValidate>
        <h3>Delivery details</h3>
        {!auth.signedIn && (
          <div className="gate">
            <p>Sign in to place your order. It is saved to your account and history.</p>
            <button type="button" className="btn small" onClick={() => auth.openLogin("Sign in with Google or your phone to place your order.")}>Sign in</button>
          </div>
        )}
        <label htmlFor="n">Full name <span className="muted small">(optional, taken from your account)</span></label>
        <input id="n" autoComplete="name" maxLength={60} value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} />
        <label htmlFor="p">Mobile number <span className="muted small">(optional, taken from your account)</span></label>
        <input id="p" inputMode="tel" autoComplete="tel" placeholder="98765 43210" maxLength={16} value={form.customerPhone} onChange={(e) => setForm({ ...form, customerPhone: e.target.value })} />
        <label htmlFor="a">Delivery address {loggedIn && form.customerAddress && <span className="muted small">(from your profile, you can change it for this order)</span>}</label>
        <textarea id="a" autoComplete="street-address" maxLength={250} value={form.customerAddress} onChange={(e) => setForm({ ...form, customerAddress: e.target.value })} />
        <h3 style={{ marginTop: 18 }}>Payment</h3>
        <label className="radio"><input type="radio" name="pm" checked={method === "online"} onChange={() => setMethod("online")} />Pay online (UPI / Card / Net banking)</label>
        <label className="radio"><input type="radio" name="pm" checked={method === "cod"} onChange={() => setMethod("cod")} />Cash on delivery</label>
        <p className="muted small payment-note" role="note">
          {method === "cod"
            ? "Selected: you pay in cash or UPI while receiving your order. Nothing is charged now."
            : "Selected: you pay securely now. In this demo no real money is charged."}
        </p>

        {missing.length > 0 && (
          <div className="missing" role="status" aria-live="polite">
            <strong>Still needed before you can place your order:</strong>
            <ul>{missing.map((m) => <li key={m}>{m}</li>)}</ul>
          </div>
        )}
        {error && <div className="error" role="alert">{error}</div>}
        <button className={`btn btn-compact${ready ? "" : " is-muted"}`} type="submit" disabled={!ready} aria-disabled={!ready} style={{ marginTop: 16 }}>
          {busy ? "Placing order…" : ready ? `Place order · ${formatMoney(total)}` : "Complete the details above"}
        </button>
      </form>
    </div>
  );
}
