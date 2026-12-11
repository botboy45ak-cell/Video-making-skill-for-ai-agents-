"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { authHeaders, saveToken } from "@/lib/client-session";

export function AdminLogin() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        // Keep the login token in this tab (works inside the Arena preview, where cookies are blocked).
        saveToken("admin", data.token);
        const check = await fetch("/api/admin/session", { cache: "no-store", headers: authHeaders("admin") });
        if (check.ok) {
          router.replace("/admin");
          return;
        }
        setError(`Login worked, but this browser did not keep the session (check failed with code ${check.status}). Please try again, or tell the site owner this code.`);
        setBusy(false);
        return;
      }
      setError(data.error ?? "Login failed. Please try again.");
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    }
    setBusy(false);
  }

  return (
    <form className="card form" onSubmit={submit} style={{ margin: "0 auto" }}>
      <h2>Staff login</h2>
      <p className="muted">Restricted area. All login attempts are logged.</p>
      <label htmlFor="u">Username</label>
      <input id="u" autoComplete="username" required maxLength={64} value={username} onChange={(e) => setUsername(e.target.value)} />
      <label htmlFor="pw">Password</label>
      <input id="pw" type="password" autoComplete="current-password" required maxLength={200} value={password} onChange={(e) => setPassword(e.target.value)} />
      {error && <div className="error" role="alert">{error}</div>}
      <button className="btn" disabled={busy} style={{ marginTop: 16, width: "100%" }}>{busy ? "Checking…" : "Log in"}</button>
    </form>
  );
}
