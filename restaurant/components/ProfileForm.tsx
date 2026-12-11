"use client";
import { useState } from "react";
import { authHeaders } from "@/lib/client-session";

type Props = {
  customer: { name: string; email: string; phone: string; address: string; emailVerified: boolean; phoneVerified: boolean };
  onSaved: (c: { name: string; address: string }) => void;
};

// "Your details": name and address can be edited. Email and phone come from sign-in and are shown as verified.
export function ProfileForm({ customer, onSaved }: Props) {
  const [name, setName] = useState(customer.name);
  const [address, setAddress] = useState(customer.address);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const changed = name.trim() !== customer.name || address.trim() !== customer.address;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      const r = await fetch("/api/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", ...authHeaders("customer") },
        body: JSON.stringify({ name: name.trim(), address: address.trim() }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) return setMessage({ ok: false, text: d.error ?? "Could not save. Try again." });
      onSaved({ name: d.customer.name, address: d.customer.address });
      setName(d.customer.name);
      setAddress(d.customer.address);
      setMessage({ ok: true, text: "Your details are saved." });
    } catch {
      setMessage({ ok: false, text: "Network error. Try again." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="account-section" id="details">
      <h3>Your details</h3>
      <form className="card profile-form" onSubmit={save}>
        <div className="profile-grid">
          <label>
            Full name
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} required />
          </label>
          <label>
            Email {customer.emailVerified && <span className="badge">verified</span>}
            <input value={customer.email || "Not added"} readOnly disabled />
          </label>
          <label>
            Phone {customer.phoneVerified && <span className="badge">verified</span>}
            <input value={customer.phone || "Not added"} readOnly disabled />
          </label>
        </div>
        <label>
          Delivery address
          <textarea value={address} onChange={(e) => setAddress(e.target.value)} rows={3} maxLength={300} placeholder="House no., street, area, city, PIN" />
        </label>
        <p className="muted small">Email and phone are your sign-in details, so they can't be changed here.</p>
        <div className="btn-row">
          <button type="submit" className="btn small dark" disabled={busy || !changed || name.trim().length < 2}>
            {busy ? "Saving…" : "Save details"}
          </button>
          {message && <span className={message.ok ? "small" : "error small"} role="status">{message.text}</span>}
        </div>
      </form>
    </section>
  );
}
