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

  const [orders, menu] = await Promise.all([
    read((db) => [...db.orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt))),
    read((db) => db.menu),
  ]);
  return (
    <section style={{ paddingTop: 24 }}>
      <div className="container">
        <AdminDashboard orders={orders} menu={menu} user={session.sub} />
      </div>
    </section>
  );
}
