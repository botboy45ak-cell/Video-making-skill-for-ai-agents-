"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AdminDashboard } from "./AdminDashboard";
import { authHeaders, clearToken, getToken } from "@/lib/client-session";

// Loads the dashboard data through the API. The API checks the admin login on every request,
// so nothing is shown without a valid session.
export function AdminApp() {
  const router = useRouter();
  const [state, setState] = useState<{ status: "loading" } | { status: "error" } | { status: "ready"; data: Record<string, unknown> }>({ status: "loading" });

  useEffect(() => {
    if (!getToken("admin")) {
      router.replace("/admin/login");
      return;
    }
    fetch("/api/admin/dashboard", { cache: "no-store", headers: authHeaders("admin") })
      .then(async (r) => {
        if (r.status === 401) {
          clearToken("admin");
          router.replace("/admin/login");
          return;
        }
        if (!r.ok) return setState({ status: "error" });
        setState({ status: "ready", data: await r.json() });
      })
      .catch(() => setState({ status: "error" }));
  }, [router]);

  if (state.status === "loading") return <p className="muted">Loading dashboard…</p>;
  if (state.status === "error") return <div className="error">Could not load the dashboard. Refresh the page.</div>;
  const d = state.data as never as Parameters<typeof AdminDashboard>[0] & { user: string };
  return <AdminDashboard orders={d.orders} menu={d.menu} bookings={d.bookings} rooms={d.rooms} roomTypes={d.roomTypes} user={d.user} />;
}
