"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "./AuthProvider";
import { authHeaders } from "@/lib/client-session";

type Details = { name: string; email: string; phone: string; address: string };

// Round avatar in the top corner. Opens a small card with the customer's details and shortcuts.
export function ProfileMenu() {
  const { name, logout } = useAuth();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [details, setDetails] = useState<Details | null>(null);
  const [failed, setFailed] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  // Load the details when the card opens, so they are always current.
  useEffect(() => {
    if (!open) return;
    fetch("/api/account", { cache: "no-store", headers: authHeaders("customer") })
      .then(async (r) => {
        if (!r.ok) return setFailed(true);
        const d = await r.json();
        setDetails(d.customer);
      })
      .catch(() => setFailed(true));
  }, [open]);

  // Close on Escape or a tap outside the card.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    const onDown = (e: MouseEvent) => { if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDown);
    return () => { document.removeEventListener("keydown", onKey); document.removeEventListener("mousedown", onDown); };
  }, [open]);

  const initial = name.trim().charAt(0).toUpperCase();

  async function signOut() {
    setOpen(false);
    await logout();
    router.push("/");
    router.refresh();
  }

  return (
    <div className="profile-wrap" ref={wrapRef}>
      <button
        type="button"
        className="avatar-btn"
        aria-label="Your profile"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        {initial || (
          <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
            <circle cx="12" cy="8" r="4" />
            <path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7z" />
          </svg>
        )}
      </button>
      {open && (
        <div className="profile-panel" role="dialog" aria-label="Your profile">
          <p className="eyebrow" style={{ margin: 0 }}>Signed in</p>
          <h3 className="profile-name">{details?.name || name || "Guest"}</h3>
          {failed && <p className="error small">Could not load your details.</p>}
          {details && (
            <dl className="profile-facts">
              <dt>Email</dt><dd>{details.email || "Not added"}</dd>
              <dt>Phone</dt><dd>{details.phone || "Not added"}</dd>
              <dt>Address</dt><dd>{details.address || "Not added"}</dd>
            </dl>
          )}
          <div className="profile-actions">
            <Link href="/account#details" className="btn small dark" onClick={() => setOpen(false)}>Edit details</Link>
            <Link href="/account" className="btn small light-ghost" onClick={() => setOpen(false)}>Orders &amp; stays</Link>
            <button type="button" className="btn small light-ghost" onClick={signOut}>Log out</button>
          </div>
        </div>
      )}
    </div>
  );
}
