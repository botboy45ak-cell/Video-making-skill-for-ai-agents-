"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { emailOk, nameOk, phoneOk } from "@/lib/client-validate";
import { getToken, saveToken } from "@/lib/client-session";

export function AuthForm({ next }: { next: string }) {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "" });

  // What is still missing, shown to the user (button stays muted until this is empty).
  const missing: string[] = [];
  if (!emailOk(form.email) || form.email.trim() === "") missing.push("Your email address");
  if (form.password.length < (mode === "signup" ? 8 : 1)) missing.push(mode === "signup" ? "A password of at least 8 characters" : "Your password");
  if (mode === "signup") {
    if (!nameOk(form.name)) missing.push("Your full name (at least 2 letters)");
    if (!phoneOk(form.phone)) missing.push("A valid 10-digit mobile number");
  }
  const ready = missing.length === 0 && !busy;

  // Already logged in on this tab: go straight to where they were going.
  useEffect(() => {
    if (getToken("customer")) router.replace(next.startsWith("/") && !next.startsWith("//") ? next : "/account");
  }, [next, router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (missing.length) return setError(`Please complete: ${missing[0]}.`);
    setError("");
    setBusy(true);
    const url = mode === "login" ? "/api/auth/login" : "/api/auth/register";
    const body = mode === "login" ? { email: form.email, password: form.password } : form;
    try {
      const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Something went wrong. Please try again.");
        setBusy(false);
        return;
      }
      saveToken("customer", data.token);
      router.replace(next.startsWith("/") && !next.startsWith("//") ? next : "/account");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
      setBusy(false);
    }
  }

  return (
    <div className="auth-card card">
      <div className="auth-tabs" role="tablist">
        <button role="tab" aria-selected={mode === "login"} className={mode === "login" ? "on" : ""} onClick={() => { setMode("login"); setError(""); }}>Log in</button>
        <button role="tab" aria-selected={mode === "signup"} className={mode === "signup" ? "on" : ""} onClick={() => { setMode("signup"); setError(""); }}>Create account</button>
      </div>
      <form onSubmit={submit} noValidate>
        {mode === "signup" && (
          <>
            <label htmlFor="an">Full name</label>
            <input id="an" autoComplete="name" maxLength={60} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <label htmlFor="ap">Mobile number</label>
            <input id="ap" inputMode="tel" autoComplete="tel" placeholder="98765 43210" maxLength={16} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </>
        )}
        <label htmlFor="ae">Email</label>
        <input id="ae" type="email" autoComplete="email" maxLength={120} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <label htmlFor="apw">Password</label>
        <input id="apw" type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} maxLength={128} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        {mode === "signup" && <p className="muted small">At least 8 characters. Your password is stored only as a secure hash.</p>}

        {missing.length > 0 && (
          <div className="missing" role="status">
            <strong>Still needed:</strong>
            <ul>{missing.map((m) => <li key={m}>{m}</li>)}</ul>
          </div>
        )}
        {error && <div className="error" role="alert">{error}</div>}
        <button className={`btn btn-block${ready ? "" : " is-muted"}`} disabled={!ready} aria-disabled={!ready} style={{ marginTop: 16 }}>
          {busy ? "Please wait…" : mode === "login" ? "Log in" : "Create my account"}
        </button>
      </form>
      <p className="muted small" style={{ marginTop: 14 }}>
        Your orders and bookings are saved to your account. <Link href="/menu">Continue as a guest</Link> if you prefer.
      </p>
    </div>
  );
}
