import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/auth";
import { read } from "@/lib/db";
import { AdminDashboard } from "@/components/AdminDashboard";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminPage() {
  // Real check on the server. Changing the URL or the browser cookie cannot bypass the signature check.
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");

  const data = await read((db) => ({
    orders: [...db.orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    menu: db.menu,
    bookings: [...db.bookings].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    rooms: db.rooms,
    roomTypes: db.roomTypes,
  }));
  return (
    <section style={{ paddingTop: 24 }}>
      <div className="container">
        <AdminDashboard {...data} user={session.sub} />
      </div>
    </section>
  );
}
