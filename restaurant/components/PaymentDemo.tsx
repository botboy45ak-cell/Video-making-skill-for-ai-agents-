"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { formatMoney } from "@/lib/site";

// A DEMO imitation of the Razorpay checkout window. It looks real so you can show the flow,
// but no money moves. In the real site, the actual Razorpay window is used instead.
export function PaymentDemo({ orderId, kind = "order" }: { orderId: string; kind?: "order" | "booking" }) {
  const detailsUrl = kind === "booking" ? `/api/bookings/${orderId}` : `/api/orders/${orderId}`;
  const successPath = kind === "booking" ? `/booking/${orderId}` : `/order/${orderId}`;
  const router = useRouter();
  const [total, setTotal] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [method, setMethod] = useState("UPI");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const token = sessionStorage.getItem(`order:${orderId}`);
    if (!token) return setError("Payment session not found on this device.");
    fetch(detailsUrl, { headers: { "x-order-token": token } })
      .then((r) => r.json())
      .then((d) => setTotal((d.order ?? d.booking)?.totalPaise ?? null))
      .catch(() => setError("Could not load the payment."));
  }, [orderId]);

  async function pay(outcome: "success" | "failure") {
    const token = sessionStorage.getItem(`order:${orderId}`);
    if (!token) return;
    setBusy(true);
    const res = await fetch("/api/payments/demo/complete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId, token, outcome }),
    });
    if (res.ok && outcome === "success") return router.push(successPath);
    setBusy(false);
    setError(outcome === "failure" ? "Payment failed (demo). Please try again." : "Payment could not be verified.");
  }

  return (
    <div className="pay-box">
      <div className="pay-demo-note">DEMO MODE: this is a simulated payment screen. No real money is charged.</div>
      <div className="pay-head">
        <div style={{ fontWeight: 700 }}>Spice Garden (Demo)</div>
        <div style={{ fontSize: "1.6rem", fontWeight: 800 }}>{total === null ? "…" : formatMoney(total)}</div>
      </div>
      <div className="pay-body">
        <div className="row" style={{ justifyContent: "flex-start", gap: 8 }}>
          {["UPI", "Card", "Net banking"].map((m) => (
            <button key={m} className={method === m ? "btn small" : "btn small secondary"} onClick={() => setMethod(m)}>{m}</button>
          ))}
        </div>
        <p className="muted">Selected: {method}. (Demo: no details are needed.)</p>
        {error && <div className="error" role="alert">{error}</div>}
        <button className="btn" disabled={busy || total === null} onClick={() => pay("success")} style={{ width: "100%" }}>Pay {total === null ? "" : formatMoney(total)} (demo success)</button>
        <button className="btn secondary" disabled={busy} onClick={() => pay("failure")} style={{ width: "100%", marginTop: 8 }}>Simulate a failed payment</button>
      </div>
    </div>
  );
}
