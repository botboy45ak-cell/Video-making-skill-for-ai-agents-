import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCustomerSession } from "@/lib/customer-auth";
import { AccountView } from "@/components/AccountView";

export const metadata: Metadata = { title: "My account", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AccountPage() {
  // Server-side check: the account page is never sent to a visitor without a valid customer session.
  if (!(await getCustomerSession())) redirect("/login?next=/account");
  return (
    <section className="page-banner">
      <div className="container">
        <span className="eyebrow" style={{ color: "var(--gold)" }}>My account</span>
        <h1>Your orders &amp; stays</h1>
      </div>
      <div className="container">
        <AccountView />
      </div>
    </section>
  );
}
