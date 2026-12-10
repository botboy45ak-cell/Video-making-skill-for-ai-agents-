import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCustomerSession } from "@/lib/customer-auth";
import { AuthForm } from "@/components/AuthForm";

export const metadata: Metadata = { title: "Log in or sign up" };
export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const safeNext = next && next.startsWith("/") && !next.startsWith("//") ? next : "/account";
  if (await getCustomerSession()) redirect(safeNext);
  return (
    <section className="page-banner">
      <div className="container">
        <span className="eyebrow" style={{ color: "var(--gold)" }}>Your account</span>
        <h1>Welcome back.</h1>
        <p>Log in to see your orders and bookings in one place.</p>
      </div>
      <div className="container auth-wrap">
        <AuthForm next={safeNext} />
      </div>
    </section>
  );
}
