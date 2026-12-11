import type { Metadata } from "next";
import { LoginPage } from "@/components/LoginPage";

export const metadata: Metadata = { title: "Sign in" };
export const dynamic = "force-dynamic";

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const safeNext = next && next.startsWith("/") && !next.startsWith("//") ? next : "/account";
  return (
    <section className="page-banner">
      <div className="container">
        <span className="eyebrow" style={{ color: "var(--gold)" }}>Your account</span>
        <h1>Sign in to continue.</h1>
        <p>Use Google or your phone number. Your orders and bookings are saved to your account.</p>
      </div>
      <div className="container auth-wrap">
        <LoginPage next={safeNext} />
      </div>
    </section>
  );
}
