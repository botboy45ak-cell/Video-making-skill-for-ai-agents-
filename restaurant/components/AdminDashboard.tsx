"use client";
import { Fragment, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { Booking, MenuItem, Order, Room, RoomType, SiteSettings } from "@/lib/db";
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

type Tab = "orders" | "bookings" | "rooms" | "menu" | "settings";
const TABS: { id: Tab; label: string }[] = [
  { id: "orders", label: "Orders" },
  { id: "bookings", label: "Bookings" },
  { id: "rooms", label: "Rooms" },
  { id: "menu", label: "Menu & prices" },
  { id: "settings", label: "Settings" },
];

type Draft = { name: string; description: string; category: string; vegetarian: boolean; rupees: string };

export function AdminDashboard(props: {
  orders: Order[];
  menu: MenuItem[];
  bookings: Booking[];
  rooms: Room[];
  roomTypes: RoomType[];
  settings: SiteSettings;
  user: string;
  onChanged: () => void | Promise<void>;
}) {
  const { orders, menu, bookings, rooms, roomTypes, settings, user, onChanged } = props;
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("orders");
  const [msg, setMsg] = useState<{ kind: "ok" | "bad"; text: string } | null>(null);
  const [newItem, setNewItem] = useState({ name: "", description: "", category: MENU_CATEGORIES[0], pricePaise: 20000, vegetarian: true, emoji: "🍽️" });
  const [catFilter, setCatFilter] = useState<string>("all");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [cfg, setCfg] = useState({
    deliveryRupees: String(settings.deliveryFeePaise / 100),
    taxPercent: String(settings.taxRateBasisPoints / 100),
    announcement: settings.announcement,
    phone: settings.phone,
    email: settings.email,
    hours: settings.hours,
  });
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
  const shownMenu = catFilter === "all" ? menu : menu.filter((m) => m.category === catFilter);

  async function call(url: string, method: string, body?: unknown, ok = "Saved."): Promise<boolean> {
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
    await onChanged();
    return true;
  }

  async function setCategoryAvailable(category: string, available: boolean) {
    const items = menu.filter((m) => m.category === category && m.available !== available);
    if (items.length === 0) return setMsg({ kind: "ok", text: "Nothing to change in this category." });
    let failed = 0;
    for (const item of items) {
      const res = await fetch(`/api/admin/menu/${item.id}`, { method: "PATCH", headers: { "Content-Type": "application/json", ...authHeaders("admin") }, body: JSON.stringify({ available }) });
      if (!res.ok) failed++;
    }
    setMsg(failed ? { kind: "bad", text: `${failed} dish(es) could not be changed.` } : { kind: "ok", text: `${items.length} dish(es) ${available ? "shown" : "hidden"} in ${category}.` });
    await onChanged();
  }

  async function saveDish(id: string) {
    if (!draft) return;
    const ok = await call(`/api/admin/menu/${id}`, "PATCH", {
      name: draft.name,
      description: draft.description,
      category: draft.category,
      vegetarian: draft.vegetarian,
      pricePaise: Math.round(Number(draft.rupees) * 100),
    }, "Dish saved.");
    if (ok) {
      setEditingId(null);
      setDraft(null);
    }
  }

  async function saveSettings() {
    await call("/api/admin/settings", "PATCH", {
      deliveryFeePaise: Math.round(Number(cfg.deliveryRupees) * 100),
      taxRateBasisPoints: Math.round(Number(cfg.taxPercent) * 100),
      announcement: cfg.announcement,
      phone: cfg.phone,
      email: cfg.email,
      hours: cfg.hours,
    }, "Settings saved. The website shows them now.");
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
          <h2>Room types and prices</h2>
          <p className="muted small">Changes apply to new bookings straight away. Existing bookings keep the price they were booked at.</p>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Room type</th><th>Price per night (₹)</th><th>Guests</th><th>Rooms</th></tr></thead>
              <tbody>
                {roomTypes.map((rt) => (
                  <tr key={rt.id}>
                    <td>{rt.name}</td>
                    <td>
                      <input
                        type="number"
                        min={100}
                        max={100000}
                        defaultValue={rt.pricePaise / 100}
                        style={{ width: 120 }}
                        aria-label={`Price per night for ${rt.name}`}
                        onBlur={(e) => {
                          const rupees = Number(e.target.value);
                          if (Math.round(rupees * 100) !== rt.pricePaise) call(`/api/admin/room-types/${rt.id}`, "PATCH", { pricePaise: Math.round(rupees * 100) }, `${rt.name} price updated.`);
                        }}
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        min={1}
                        max={8}
                        defaultValue={rt.capacity}
                        style={{ width: 80 }}
                        aria-label={`Guests for ${rt.name}`}
                        onBlur={(e) => {
                          const n = Number(e.target.value);
                          if (n !== rt.capacity) call(`/api/admin/room-types/${rt.id}`, "PATCH", { capacity: n }, `${rt.name} capacity updated.`);
                        }}
                      />
                    </td>
                    <td>{rooms.filter((r) => r.roomTypeId === rt.id).length}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h2 style={{ marginTop: 28 }}>Room board ({rooms.length} rooms)</h2>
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
          <h2>Menu and prices ({menu.length} dishes)</h2>
          <div className="row" style={{ gap: 10, flexWrap: "wrap", marginBottom: 12 }}>
            <label className="small" htmlFor="catf" style={{ margin: 0 }}>Category</label>
            <select id="catf" value={catFilter} onChange={(e) => setCatFilter(e.target.value)} style={{ width: "auto" }}>
              <option value="all">All categories</option>
              {MENU_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            {catFilter !== "all" && (
              <>
                <button className="btn small secondary dark-text" onClick={() => setCategoryAvailable(catFilter, true)}>Show all in {catFilter}</button>
                <button className="btn small danger" onClick={() => { if (confirm(`Hide every dish in ${catFilter}?`)) setCategoryAvailable(catFilter, false); }}>Hide all in {catFilter}</button>
              </>
            )}
          </div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Dish</th><th>Category</th><th>Price (₹)</th><th>On the menu</th><th>Edit</th></tr></thead>
              <tbody>
                {shownMenu.map((m) => (
                  <Fragment key={m.id}>
                    <tr>
                      <td>{m.emoji} {m.name}<br /><span className="muted small">{m.vegetarian ? "Veg" : "Non-veg"}</span></td>
                      <td>{m.category}</td>
                      <td>
                        <input
                          type="number"
                          min={1}
                          max={10000}
                          step={1}
                          defaultValue={m.pricePaise / 100}
                          style={{ width: 110 }}
                          aria-label={`Price for ${m.name}`}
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
                      <td>
                        <button
                          className="btn small secondary dark-text"
                          onClick={() => {
                            if (editingId === m.id) return setEditingId(null);
                            setEditingId(m.id);
                            setDraft({ name: m.name, description: m.description, category: m.category, vegetarian: m.vegetarian, rupees: String(m.pricePaise / 100) });
                          }}
                        >
                          {editingId === m.id ? "Close" : "Edit"}
                        </button>
                      </td>
                    </tr>
                    {editingId === m.id && draft && (
                      <tr>
                        <td colSpan={5}>
                          <div className="dish-editor">
                            <label>Name<input value={draft.name} maxLength={80} onChange={(e) => setDraft({ ...draft, name: e.target.value })} /></label>
                            <label>Description<input value={draft.description} maxLength={300} onChange={(e) => setDraft({ ...draft, description: e.target.value })} /></label>
                            <label>Category
                              <select value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })}>
                                {MENU_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                              </select>
                            </label>
                            <label>Price (₹)<input type="number" min={1} max={10000} value={draft.rupees} onChange={(e) => setDraft({ ...draft, rupees: e.target.value })} /></label>
                            <label className="check"><input type="checkbox" checked={draft.vegetarian} onChange={(e) => setDraft({ ...draft, vegetarian: e.target.checked })} />Vegetarian</label>
                            <div className="row" style={{ gap: 8 }}>
                              <button className="btn small" onClick={() => saveDish(m.id)}>Save dish</button>
                              <button className="btn small secondary dark-text" onClick={() => { setEditingId(null); setDraft(null); }}>Cancel</button>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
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

      {tab === "settings" && (
        <>
          <h2>Store controls</h2>
          <p className="muted small">These switches take effect immediately on the website.</p>
          <div className="switch-grid">
            <div className="card switch-card">
              <div>
                <strong>Taking online orders</strong>
                <p className="muted small">When off, customers can see the menu but cannot place an order.</p>
              </div>
              <button
                className={settings.acceptingOrders ? "btn small" : "btn small danger"}
                onClick={() => call("/api/admin/settings", "PATCH", { acceptingOrders: !settings.acceptingOrders }, settings.acceptingOrders ? "Orders paused." : "Orders are open.")}
              >
                {settings.acceptingOrders ? "Open · click to pause" : "Paused · click to open"}
              </button>
            </div>
            <div className="card switch-card">
              <div>
                <strong>Taking online room bookings</strong>
                <p className="muted small">When off, guests are told to call the hotel instead.</p>
              </div>
              <button
                className={settings.acceptingBookings ? "btn small" : "btn small danger"}
                onClick={() => call("/api/admin/settings", "PATCH", { acceptingBookings: !settings.acceptingBookings }, settings.acceptingBookings ? "Bookings paused." : "Bookings are open.")}
              >
                {settings.acceptingBookings ? "Open · click to pause" : "Paused · click to open"}
              </button>
            </div>
          </div>

          <div className="card" style={{ marginTop: 18, maxWidth: 640 }}>
            <h3>Money and announcements</h3>
            <div className="two-col">
              <div>
                <label htmlFor="s-del">Delivery fee (₹)</label>
                <input id="s-del" type="number" min={0} max={500} value={cfg.deliveryRupees} onChange={(e) => setCfg({ ...cfg, deliveryRupees: e.target.value })} />
              </div>
              <div>
                <label htmlFor="s-tax">Tax (%)</label>
                <input id="s-tax" type="number" min={0} max={20} step={0.5} value={cfg.taxPercent} onChange={(e) => setCfg({ ...cfg, taxPercent: e.target.value })} />
              </div>
            </div>
            <label htmlFor="s-ann">Banner message at the top of every page (leave empty to hide)</label>
            <input id="s-ann" maxLength={160} placeholder="e.g. Diwali special: 10% off all sweets this weekend" value={cfg.announcement} onChange={(e) => setCfg({ ...cfg, announcement: e.target.value })} />
            <h3 style={{ marginTop: 18 }}>Contact details (footer)</h3>
            <div className="two-col">
              <div>
                <label htmlFor="s-ph">Phone</label>
                <input id="s-ph" maxLength={20} value={cfg.phone} onChange={(e) => setCfg({ ...cfg, phone: e.target.value })} />
              </div>
              <div>
                <label htmlFor="s-em">Email</label>
                <input id="s-em" type="email" maxLength={120} value={cfg.email} onChange={(e) => setCfg({ ...cfg, email: e.target.value })} />
              </div>
            </div>
            <label htmlFor="s-hrs">Opening hours</label>
            <input id="s-hrs" maxLength={80} value={cfg.hours} onChange={(e) => setCfg({ ...cfg, hours: e.target.value })} />
            <button className="btn" style={{ marginTop: 16 }} onClick={saveSettings}>Save settings</button>
          </div>
        </>
      )}
    </>
  );
}
