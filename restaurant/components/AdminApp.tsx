"use client";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AdminDashboard } from "./AdminDashboard";
import { authHeaders, clearToken, getToken } from "@/lib/client-session";
import type { Booking, MenuItem, Order, Room, RoomType, SiteSettings } from "@/lib/db";

type Data = { user: string; orders: Order[]; menu: MenuItem[]; bookings: Booking[]; rooms: Room[]; roomTypes: RoomType[]; settings: SiteSettings };

// Loads the dashboard data through the API. The API checks the admin login on every request,
// so nothing is shown without a valid session. Reloads after every change so the screen is never stale.
export function AdminApp() {
  const router = useRouter();
  const [state, setState] = useState<{ status: "loading" } | { status: "error" } | { status: "ready"; data: Data }>({ status: "loading" });

  const load = useCallback(async () => {
    if (!getToken("admin")) {
      router.replace("/admin/login");
      return;
    }
    try {
      const r = await fetch("/api/admin/dashboard", { cache: "no-store", headers: authHeaders("admin") });
      if (r.status === 401) {
        clearToken("admin");
        router.replace("/admin/login");
        return;
      }
      if (!r.ok) return setState({ status: "error" });
      setState({ status: "ready", data: (await r.json()) as Data });
    } catch {
      setState({ status: "error" });
    }
  }, [router]);

  useEffect(() => {
    load();
  }, [load]);

  if (state.status === "loading") return <p className="muted">Loading dashboard…</p>;
  if (state.status === "error") return <div className="error">Could not load the dashboard. Refresh the page.</div>;
  const d = state.data;
  return (
    <AdminDashboard
      orders={d.orders}
      menu={d.menu}
      bookings={d.bookings}
      rooms={d.rooms}
      roomTypes={d.roomTypes}
      settings={d.settings}
      user={d.user}
      onChanged={load}
    />
  );
}
