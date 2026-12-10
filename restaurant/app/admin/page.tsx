import type { Metadata } from "next";
import { AdminApp } from "@/components/AdminApp";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

// The page shell is public; the data behind it is only returned to a valid admin login (see /api/admin/dashboard).
export default function AdminPage() {
  return (
    <section style={{ paddingTop: 24 }}>
      <div className="container">
        <AdminApp />
      </div>
    </section>
  );
}
