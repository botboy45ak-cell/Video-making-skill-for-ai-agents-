"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Money } from "./Money";
import { formatMoney } from "@/lib/site";
import { authHeaders, clearToken, getToken } from "@/lib/client-session";
import { useAuth } from "./AuthProvider";
import { orderSteps, bookingSteps } from "@/lib/progress";
import { ProfileForm } from "./ProfileForm";

type Data = {
  customer: { name: string; email: string; phone: string; address: string; emailVerified: boolean; phoneVerified: boolean; createdAt: string };
  orders: { id: string; status: string; paymentMethod: "cod" | "online"; paymentStatus: string; totalPaise: number; createdAt: string; items: { name: string; quantity: number; image?: string }[] }[];
  bookings: { id: string; code: string; status: "confirmed" | "checked_in" | "checked_out" | "cancelled"; roomTypeName: string; checkIn: string; checkOut: string; totalPaise: number; paymentMethod: "online" | "hotel"; paymentStatus: string; createdAt: string; assignedRoomNumber?: string }[];
};

const ORDER_LABEL: Record<string, string> = { placed: "Received", preparing: "Cooking", out_for_delivery: "On the way", delivered: "Delivered", cancelled: "Cancelled" };
const BOOKING_LABEL: Record<string, string> = { confirmed: "Confirmed", checked_in: "Checked in", checked_out: "Checked out", cancelled: "Cancelled" };

export function AccountView() {
  const router = useRouter();
  const auth = useAuth();
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!getToken("customer")) return void router.replace("/login?next=/account");
    fetch("/api/account", { cache: "no-store", headers: authHeaders("customer") }).then(async (r) => {
      if (r.status === 401) {
        clearToken("customer");
        return router.replace("/login?next=/account");
      }
      if (!r.ok) return setError("Could not load your account. Refresh the page.");
      setData(await r.json());
    }).catch(() => setError("Network error. Refresh the page."));
  }, [router]);

  async function logout() {
    await auth.logout();
    router.push("/");
    router.refresh();
  }

  if (error) return <div className="error">{error}</div>;
  if (!data) return <p className="muted">Loading your account…</p>;

  return (
    <div className="account">
      <div className="account-head card">
        <div>
          <p className="eyebrow">Signed in</p>
          <h2>Hello, {data.customer.name.split(" ")[0]}</h2>
          <p className="muted small">{data.customer.email} · {data.customer.phone}</p>
        </div>
        <div className="btn-row">
          <Link className="btn secondary dark-text" href="/menu">Order food</Link>
          <Link className="btn secondary dark-text" href="/rooms">Book a room</Link>
          <button className="btn ghost-dark" onClick={logout}>Log out</button>
        </div>
      </div>

      <ProfileForm
        customer={data.customer}
        onSaved={(c) => setData((d) => (d ? { ...d, customer: { ...d.customer, name: c.name, address: c.address } } : d))}
      />

      <section className="account-section">
        <h3>Food orders</h3>
        {data.orders.length === 0 && <p className="muted">No orders yet. <Link href="/menu">Browse the menu</Link>.</p>}
        {data.orders.map((o) => {
          const { steps, cancelled } = orderSteps(o);
          const current = steps.find((s) => s.current)?.label;
          return (
            <article key={o.id} className="history card">
              <div className="history-head">
                <div>
                  <strong>{new Date(o.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</strong>
                  <span className="muted small"> · {o.items.map((i) => `${i.quantity}× ${i.name}`).join(", ")}</span>
                </div>
                <span className={`pill${cancelled ? " bad" : o.status === "delivered" ? " good" : ""}`}>{cancelled ? "Cancelled" : ORDER_LABEL[o.status]}</span>
              </div>
              {!cancelled && <p className="muted small">Now: {current}</p>}
              <div className="history-foot">
                <Money paise={o.totalPaise} />
                <Link href={`/order/${o.id}`} className="tile-link">Track this order →</Link>
              </div>
            </article>
          );
        })}
      </section>

      <section className="account-section">
        <h3>Room bookings</h3>
        {data.bookings.length === 0 && <p className="muted">No bookings yet. <Link href="/rooms">Check room availability</Link>.</p>}
        {data.bookings.map((b) => {
          const { steps, cancelled } = bookingSteps(b);
          const current = steps.find((s) => s.current)?.label;
          return (
            <article key={b.id} className="history card">
              <div className="history-head">
                <div>
                  <strong>{b.roomTypeName}</strong>
                  <span className="muted small"> · {b.checkIn} → {b.checkOut} · code {b.code}</span>
                </div>
                <span className={`pill${cancelled ? " bad" : b.status === "checked_out" ? " good" : ""}`}>{BOOKING_LABEL[b.status]}</span>
              </div>
              {!cancelled && <p className="muted small">Now: {current}{b.assignedRoomNumber ? ` · Room ${b.assignedRoomNumber}` : ""}</p>}
              <div className="history-foot">
                <span>{formatMoney(b.totalPaise)}</span>
                <Link href={`/booking/${b.id}`} className="tile-link">View booking →</Link>
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
}
