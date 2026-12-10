"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { MenuItem, Order } from "@/lib/db";
import { MENU_CATEGORIES } from "@/lib/menu-seed";
import { formatMoney } from "@/lib/site";

const NEXT: Record<string, { to: string; label: string }[]> = {
  placed: [{ to: "preparing", label: "Start preparing" }, { to: "cancelled", label: "Cancel" }],
  preparing: [{ to: "out_for_delivery", label: "Out for delivery" }, { to: "cancelled", label: "Cancel" }],
  out_for_delivery: [{ to: "delivered", label: "Mark delivered" }],
  delivered: [],
  cancelled: [],
};

export function AdminDashboard({ orders, menu, user }: { orders: Order[]; menu: MenuItem[]; user: string }) {
  const router = useRouter();
  const [msg, setMsg] = useState("");
  const [newItem, setNewItem] = useState({ name: "", description: "", category: MENU_CATEGORIES[0], pricePaise: 20000, vegetarian: true, emoji: "🍽️" });

  async function call(url: string, method: string, body?: unknown) {
    setMsg("");
    const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
    const data = await res.json().catch(() => ({}));
    if (res.status === 401) {
      router.replace("/admin/login");
      return false;
    }
    if (!res.ok) {
      setMsg(data.error ?? "Something went wrong.");
      return false;
    }
    router.refresh();
    return true;
  }

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.replace("/admin/login");
    router.refresh();
  }

  return (
    <>
      <div className="row">
        <h1>Admin dashboard</h1>
        <div className="row" style={{ justifyContent: "flex-end" }}>
          <span className="muted">Signed in as {user}</span>
          <button className="btn secondary small" onClick={logout}>Log out</button>
        </div>
      </div>
      {msg && <div className="error" role="alert">{msg}</div>}

      <h2>Orders ({orders.length})</h2>
      <div style={{ overflowX: "auto" }}>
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
                    <button key={a.to} className="btn small secondary" style={{ margin: "2px 4px 2px 0" }} onClick={() => call(`/api/admin/orders/${o.id}`, "PATCH", { status: a.to })}>{a.label}</button>
                  ))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 style={{ marginTop: 32 }}>Menu</h2>
      <div style={{ overflowX: "auto" }}>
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
                      if (Math.round(rupees * 100) !== m.pricePaise) call(`/api/admin/menu/${m.id}`, "PATCH", { pricePaise: Math.round(rupees * 100) });
                    }}
                  />
                </td>
                <td>
                  <button className="btn small secondary" onClick={() => call(`/api/admin/menu/${m.id}`, "PATCH", { available: !m.available })}>
                    {m.available ? "Yes · hide" : "No · show"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="card" style={{ marginTop: 16, maxWidth: 560 }}>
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
          const ok = await call("/api/admin/menu", "POST", { ...newItem, available: true });
          if (ok) setNewItem({ ...newItem, name: "", description: "" });
        }}>Add dish</button>
      </div>
    </>
  );
}
