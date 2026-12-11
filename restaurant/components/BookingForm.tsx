"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { SITE } from "@/lib/site";
import { bookingMissing } from "@/lib/client-validate";
import { authHeaders } from "@/lib/client-session";
import { useAuth } from "./AuthProvider";

type Created = {
  bookingId: string;
  code: string;
  trackingToken: string;
  totalPaise: number;
  paymentMethod: "online" | "hotel";
  paymentMode: "demo" | "razorpay";
  gatewayOrderId: string | null;
  razorpayKeyId: string | null;
};

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

export function BookingForm({ roomTypeId, checkIn, checkOut, guests, maxGuests }: { roomTypeId: string; checkIn: string; checkOut: string; guests: number; maxGuests: number }) {
  const router = useRouter();
  const auth = useAuth();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [method, setMethod] = useState<"online" | "hotel">("online");
  const [form, setForm] = useState({ guestName: "", guestPhone: "", guestEmail: "", notes: "", guests });
  const missing = [
    ...(auth.signedIn ? [] : ["Sign in with Google or your phone number"]),
    ...bookingMissing({ name: form.guestName, phone: form.guestPhone, email: form.guestEmail }),
  ];
  const ready = missing.length === 0 && !busy;

  async function openRazorpay(c: Created) {
    await new Promise<void>((resolve, reject) => {
      if (window.Razorpay) return resolve();
      const s = document.createElement("script");
      s.src = "https://checkout.razorpay.com/v1/checkout.js";
      s.onload = () => resolve();
      s.onerror = () => reject(new Error("Could not load the payment window."));
      document.body.appendChild(s);
    });
    const rzp = new window.Razorpay!({
      key: c.razorpayKeyId,
      amount: c.totalPaise,
      currency: "INR",
      name: SITE.name,
      order_id: c.gatewayOrderId,
      prefill: { name: form.guestName, contact: form.guestPhone },
      theme: { color: "#c9a24d" },
      handler: async (resp: Record<string, string>) => {
        const res = await fetch("/api/payments/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            orderId: c.bookingId,
            token: c.trackingToken,
            razorpay_order_id: resp.razorpay_order_id,
            razorpay_payment_id: resp.razorpay_payment_id,
            razorpay_signature: resp.razorpay_signature,
          }),
        });
        if (res.ok) router.push(`/booking/${c.bookingId}`);
        else setError("Payment could not be verified. Please contact us with your booking code.");
      },
    });
    rzp.open();
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!auth.signedIn) return auth.openLogin("Sign in to book your room. The booking is saved to your account.");
    if (missing.length) return setError(`Please complete: ${missing[0]}.`);
    setBusy(true);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeaders("customer") },
        body: JSON.stringify({ roomTypeId, checkIn, checkOut, ...form, guests: Number(form.guests), paymentMethod: method }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Something went wrong.");
        setBusy(false);
        return;
      }
      const c = data as Created;
      sessionStorage.setItem(`booking:${c.bookingId}`, c.trackingToken);
      if (c.paymentMethod === "hotel") return router.push(`/booking/${c.bookingId}`);
      if (c.paymentMode === "demo") return router.push(`/pay-booking/${c.bookingId}`);
      await openRazorpay(c);
      setBusy(false);
    } catch {
      setError("Network error. Please try again.");
      setBusy(false);
    }
  }

  return (
    <form className="card" onSubmit={submit} noValidate>
      <h3>Guest details</h3>
      {!auth.signedIn && (
        <div className="gate">
          <p>Sign in with Google or your phone to confirm. The booking is saved to your account and history.</p>
          <button type="button" className="btn small" onClick={() => auth.openLogin("Sign in with Google or your phone to book your room.")}>Sign in</button>
        </div>
      )}
      <div className="two-col">
        <div>
          <label htmlFor="gn">Full name <span className="muted small">(optional, taken from your account)</span></label>
          <input id="gn" minLength={2} maxLength={60} autoComplete="name" value={form.guestName} onChange={(e) => setForm({ ...form, guestName: e.target.value })} />
        </div>
        <div>
          <label htmlFor="gp">Mobile number <span className="muted small">(optional)</span></label>
          <input id="gp" inputMode="tel" autoComplete="tel" placeholder="98765 43210" value={form.guestPhone} onChange={(e) => setForm({ ...form, guestPhone: e.target.value })} />
        </div>
      </div>
      <div className="two-col">
        <div>
          <label htmlFor="ge">Email (optional)</label>
          <input id="ge" type="email" maxLength={120} autoComplete="email" value={form.guestEmail} onChange={(e) => setForm({ ...form, guestEmail: e.target.value })} />
        </div>
        <div>
          <label htmlFor="gg">Number of guests</label>
          <select id="gg" value={form.guests} onChange={(e) => setForm({ ...form, guests: Number(e.target.value) })}>
            {Array.from({ length: maxGuests }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </div>
      </div>
      <label htmlFor="gnotes">Special requests (optional)</label>
      <textarea id="gnotes" maxLength={300} placeholder="Late arrival, extra pillow, celebration…" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />

      <h3 style={{ marginTop: 22 }}>How would you like to pay?</h3>
      <div className="choice-grid">
        <label className={`choice${method === "online" ? " on" : ""}`}>
          <input type="radio" name="pm" checked={method === "online"} onChange={() => setMethod("online")} />
          <strong>Pay online now</strong>
          <span className="muted small">UPI, card or net banking. Confirmed instantly.</span>
        </label>
        <label className={`choice${method === "hotel" ? " on" : ""}`}>
          <input type="radio" name="pm" checked={method === "hotel"} onChange={() => setMethod("hotel")} />
          <strong>Pay at the hotel</strong>
          <span className="muted small">Settle at the front desk on arrival.</span>
        </label>
      </div>

      {missing.length > 0 && (
        <div className="missing" role="status" aria-live="polite">
          <strong>Still needed before you can confirm:</strong>
          <ul>{missing.map((m) => <li key={m}>{m}</li>)}</ul>
        </div>
      )}
      {error && <div className="error" role="alert">{error}</div>}
      <button className={`btn btn-block${ready ? "" : " is-muted"}`} disabled={!ready} aria-disabled={!ready} style={{ marginTop: 18 }}>
        {busy ? "Booking…" : !ready && missing.length ? "Complete the details above" : method === "online" ? "Confirm & pay online" : "Confirm booking"}
      </button>
      <p className="muted small" style={{ marginTop: 12 }}>Your room is held the moment you confirm. Availability is re-checked on our server.</p>
    </form>
  );
}
