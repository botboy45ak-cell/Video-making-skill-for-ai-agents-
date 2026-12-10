"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { Booking, MenuItem, Order, Room, RoomType } from "@/lib/db";
import { MENU_CATEGORIES } from "@/lib/menu-seed";
import { formatMoney } from "@/lib/site";
import { authHeaders, clearToken } from "@/lib/client-session";

const NEXT: Record<string, { to: string; label: string }[]> = {
  placed: [{ to: "preparing", label: "Start preparing" }, { to: "cancelled", label: "Cancel" }],
  preparing: [{ to: "out_for_delivery", label: "Out for delivery" }, { to: "cancelled", label: "Cancel" }],
  out_for_delivery: [{ to: "delivered", label: "Mark delivered" }],
  delivered: [],
  cancelled: [],
};

type Tab = "orders" | "bookings" | "rooms" | "menu";
const TABS: { id: Tab; label: string }[] = [
  { id: "orders", label: "Orders" },
  { id: "bookings", label: "Bookings" },
  { id: "rooms", label: "Rooms" },
  { id: "menu", label: "Menu" },
];

export function AdminDashboard(props: {
  orders: Order[];
  menu: MenuItem[];
  bookings: Booking[];
  rooms: Room[];
  roomTypes: RoomType[];
  user: string;
}) {
  const { orders, menu, bookings, rooms, roomTypes, user } = props;
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("orders");
  const [msg, setMsg] = useState<{ kind: "ok" | "bad"; text: string } | null>(null);
  const [newItem, setNewItem] = useState({ name: "", description: "", category: MENU_CATEGORIES[0], pricePaise: 20000, vegetarian: true, emoji: "🍽️" });
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

  const typeName = useMemo(() => new Map(roomTypes.map((t) => [t.id, t.name])), [roomTypes]);
  const guestByRoom = useMemo(() => {
    const m = new Map<string, Booking>();
    for (const b of bookings) if (b.status === "checked_in" && b.assignedRoomId) m.set(b.assignedRoomId, b);
    return m;
  }, [bookings]);
  const arrivals = bookings.filter((b) => b.status === "confirmed" && b.checkIn === today).length;
  const departures = bookings.filter((b) => b.status === "checked_in" && b.checkOut === today).length;
  const counts = {
    ready: rooms.filter((r) => r.status === "ready").length,
    occupied: rooms.filter((r) => r.status === "occupied").length,
    cleaning: rooms.filter((r) => r.status === "cleaning").length,
    maintenance: rooms.filter((r) => r.status === "maintenance").length,
  };

  async function call(url: string, method: string, body?: unknown, ok = "Saved.") {
    setMsg(null);
    const res = await fetch(url, { method, headers: { "Content-Type": "application/json", ...authHeaders("admin") }, body: body ? JSON.stringify(body) : undefined });
    const data = await res.json().catch(() => ({}));
    if (res.status === 401) {
      router.replace("/admin/login");
      return false;
    }
    if (!res.ok) {
      setMsg({ kind: "bad", text: data.error ?? "Something went wrong." });
      return false;
    }
    setMsg({ kind: "ok", text: ok });
    router.refresh();
    return true;
  }

  async function logout() {
    clearToken("admin");
    await fetch("/api/admin/logout", { method: "POST" });
    router.replace("/admin/login");
    router.refresh();
  }

  return (
    <>
      <div className="row admin-top">
        <div>
          <span className="eyebrow">Staff console</span>
          <h1 style={{ marginBottom: 0 }}>Spice Garden admin</h1>
        </div>
        <div className="row" style={{ justifyContent: "flex-end" }}>
          <span className="muted small">Signed in as {user} · {today}</span>
          <button className="btn secondary dark-text small" onClick={logout}>Log out</button>
        </div>
      </div>

      <div className="stats">
        <div className="stat"><span>Arrivals today</span><strong>{arrivals}</strong></div>
        <div className="stat"><span>Departures today</span><strong>{departures}</strong></div>
        <div className="stat"><span>Rooms ready</span><strong>{counts.ready}</strong></div>
        <div className="stat"><span>Occupied</span><strong>{counts.occupied}</strong></div>
      </div>

      <div className="tabs" role="tablist" aria-label="Admin sections">
        {TABS.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} className={tab === t.id ? "tab on" : "tab"} onClick={() => setTab(t.id)}>{t.label}</button>
        ))}
      </div>

      {msg && <div className={msg.kind === "ok" ? "success" : "error"} role="status">{msg.text}</div>}

      {tab === "orders" && (
        <>
          <h2>Restaurant orders ({orders.length})</h2>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Placed</th><th>Customer</th><th>Items</th><th>Total</th><th>Payment</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                {orders.length === 0 && <tr><td colSpan={7} className="muted">No orders yet.</td></tr>}
                {orders.map((o) => (
                  <tr key={o.id}>
                    <td>{new Date(o.createdAt).toLocaleString("en-IN")}</td>
                    <td>{o.customerName}<br /><span className="muted">{o.customerPhone}</span><br /><span className="muted">{o.customerAddress}</span></td>
                    <td>{o.items.map((i) => `${i.quantity}× ${i.name}`).join(", ")}</td>
                    <td>{formatMoney(o.totalPaise)}</td>
                    <td><span className={o.paymentStatus === "paid" ? "badge paid" : "badge"}>{o.paymentMethod.toUpperCase()} · {o.paymentStatus}</span></td>
                    <td><span className={o.status === "cancelled" ? "badge cancelled" : "badge"}>{o.status.replace(/_/g, " ")}</span></td>
                    <td>
                      {(NEXT[o.status] ?? []).map((a) => (
                        <button key={a.to} className="btn small secondary dark-text" style={{ margin: "2px 4px 2px 0" }} onClick={() => call(`/api/admin/orders/${o.id}`, "PATCH", { status: a.to }, "Order updated.")}>{a.label}</button>
                      ))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {tab === "bookings" && (
        <>
          <h2>Room bookings ({bookings.length})</h2>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Code</th><th>Guest</th><th>Room</th><th>Stay</th><th>Total</th><th>Payment</th><th>Status</th><th>Front desk</th></tr></thead>
              <tbody>
                {bookings.length === 0 && <tr><td colSpan={8} className="muted">No bookings yet.</td></tr>}
                {bookings.map((b) => (
                  <tr key={b.id}>
                    <td><strong>{b.code}</strong><br /><span className="muted small">{new Date(b.createdAt).toLocaleDateString("en-IN")}</span></td>
                    <td>{b.guestName}<br /><span className="muted">{b.guestPhone}</span><br /><span className="muted small">{b.guests} guest{b.guests > 1 ? "s" : ""}</span>{b.notes && <><br /><span className="muted small">“{b.notes}”</span></>}</td>
                    <td>{typeName.get(b.roomTypeId) ?? b.roomTypeName}{b.assignedRoomNumber && <><br /><span className="badge">Room {b.assignedRoomNumber}</span></>}</td>
                    <td>{b.checkIn} → {b.checkOut}<br /><span className="muted small">{b.nights} night{b.nights > 1 ? "s" : ""}</span></td>
                    <td>{formatMoney(b.totalPaise)}</td>
                    <td><span className={b.paymentStatus === "paid" ? "badge paid" : b.paymentStatus === "refund_due" ? "badge cancelled" : "badge"}>{b.paymentMethod} · {b.paymentStatus.replace(/_/g, " ")}</span></td>
                    <td><span className={b.status === "cancelled" ? "badge cancelled" : "badge"}>{b.status.replace(/_/g, " ")}</span></td>
                    <td className="actions">
                      {b.status === "confirmed" && <button className="btn small" onClick={() => call(`/api/admin/bookings/${b.id}`, "PATCH", { action: "check_in" }, "Checked in.")}>Check in</button>}
                      {b.status === "checked_in" && <button className="btn small dark" onClick={() => call(`/api/admin/bookings/${b.id}`, "PATCH", { action: "check_out" }, "Checked out. Room sent to housekeeping.")}>Check out</button>}
                      {(b.paymentStatus === "due_at_hotel" || b.paymentStatus === "pending") && b.status !== "cancelled" && (
                        <button className="btn small secondary dark-text" onClick={() => call(`/api/admin/bookings/${b.id}`, "PATCH", { action: "mark_paid" }, "Payment recorded.")}>Mark paid</button>
                      )}
                      {b.status === "confirmed" && <button className="btn small danger" onClick={() => { if (confirm(`Cancel booking ${b.code}?`)) call(`/api/admin/bookings/${b.id}`, "PATCH", { action: "cancel" }, "Booking cancelled."); }}>Cancel</button>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {tab === "rooms" && (
        <>
          <h2>Room board ({rooms.length} rooms)</h2>
          <p className="muted small">Ready rooms can be sold and assigned at check-in. Checkout moves a room to <em>cleaning</em>; housekeeping marks it <em>ready</em> again.</p>
          <div className="room-board">
            {roomTypes.map((rt) => (
              <div key={rt.id} className="board-group">
                <h3>{rt.name}</h3>
                <div className="board-grid">
                  {rooms.filter((r) => r.roomTypeId === rt.id).map((r) => {
                    const guest = guestByRoom.get(r.id);
                    return (
                      <div key={r.id} className={`room-tile s-${r.status}`}>
                        <div className="row"><strong>{r.number}</strong><span className={`pill s-${r.status}`}>{r.status}</span></div>
                        <div className="muted small">{guest ? `${guest.guestName} · out ${guest.checkOut}` : "No guest"}</div>
                        <select
                          aria-label={`Status for room ${r.number}`}
                          value={r.status}
                          disabled={r.status === "occupied"}
                          onChange={(e) => call(`/api/admin/rooms/${r.id}`, "PATCH", { status: e.target.value }, `Room ${r.number} updated.`)}
                        >
                          {r.status === "occupied" && <option value="occupied">occupied</option>}
                          <option value="ready">ready</option>
                          <option value="cleaning">cleaning</option>
                          <option value="maintenance">maintenance</option>
                        </select>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
          <p className="muted small" style={{ marginTop: 14 }}>Cleaning {counts.cleaning} · Maintenance {counts.maintenance}</p>
        </>
      )}

      {tab === "menu" && (
        <>
          <h2>Menu ({menu.length} dishes)</h2>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Item</th><th>Category</th><th>Price (₹)</th><th>Available</th></tr></thead>
              <tbody>
                {menu.map((m) => (
                  <tr key={m.id}>
                    <td>{m.emoji} {m.name}</td>
                    <td>{m.category}</td>
                    <td>
                      <input
                        type="number"
                        min={1}
                        max={10000}
                        step={1}
                        defaultValue={m.pricePaise / 100}
                        style={{ width: 110 }}
                        onBlur={(e) => {
                          const rupees = Number(e.target.value);
                          if (Math.round(rupees * 100) !== m.pricePaise) call(`/api/admin/menu/${m.id}`, "PATCH", { pricePaise: Math.round(rupees * 100) }, "Price updated.");
                        }}
                      />
                    </td>
                    <td>
                      <button className="btn small secondary dark-text" onClick={() => call(`/api/admin/menu/${m.id}`, "PATCH", { available: !m.available }, "Availability updated.")}>
                        {m.available ? "Yes · hide" : "No · show"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="card" style={{ marginTop: 18, maxWidth: 560 }}>
            <h3>Add a dish</h3>
            <label>Name</label>
            <input value={newItem.name} maxLength={80} onChange={(e) => setNewItem({ ...newItem, name: e.target.value })} />
            <label>Description</label>
            <input value={newItem.description} maxLength={300} onChange={(e) => setNewItem({ ...newItem, description: e.target.value })} />
            <label>Category</label>
            <select value={newItem.category} onChange={(e) => setNewItem({ ...newItem, category: e.target.value })}>
              {MENU_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
            <label>Price (₹)</label>
            <input type="number" min={1} max={10000} value={newItem.pricePaise / 100} onChange={(e) => setNewItem({ ...newItem, pricePaise: Math.round(Number(e.target.value) * 100) })} />
            <label><input type="checkbox" checked={newItem.vegetarian} onChange={(e) => setNewItem({ ...newItem, vegetarian: e.target.checked })} style={{ width: "auto", marginRight: 8 }} />Vegetarian</label>
            <button className="btn" style={{ marginTop: 12 }} onClick={async () => {
              const ok = await call("/api/admin/menu", "POST", { ...newItem, available: true }, "Dish added.");
              if (ok) setNewItem({ ...newItem, name: "", description: "" });
            }}>Add dish</button>
          </div>
        </>
      )}
    </>
  );
}
