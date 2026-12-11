"use client";
import { useEffect, useRef, useState } from "react";
import { saveToken } from "@/lib/client-session";
import { normalizePhone, phoneOk } from "@/lib/client-validate";

type Config = { googleClientId: string | null; phoneCodes: "demo" | "provider" };

declare global {
  interface Window {
    google?: { accounts: { id: { initialize: (o: object) => void; renderButton: (el: HTMLElement, o: object) => void } } };
  }
}

// Sign-in options: Google (verified email) or phone number + one-time code.
export function LoginPanel({ reason, onSignedIn }: { reason?: string; onSignedIn: (name: string) => void }) {
  const [config, setConfig] = useState<Config | null>(null);
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"phone" | "code">("phone");
  const [demoCode, setDemoCode] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const googleRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch("/api/auth/config", { cache: "no-store" })
      .then((r) => r.json())
      .then(setConfig)
      .catch(() => setConfig({ googleClientId: null, phoneCodes: "demo" }));
  }, []);

  async function finish(res: Response) {
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.error ?? "Something went wrong. Please try again.");
      setBusy(false);
      return;
    }
    saveToken("customer", data.token);
    setBusy(false);
    onSignedIn(data.name ?? "");
  }

  async function signInWithGoogle(credential: string) {
    setError("");
    setBusy(true);
    try {
      await finish(await fetch("/api/auth/google", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ credential }) }));
    } catch {
      setError("Network error. Please try again.");
      setBusy(false);
    }
  }

  // Load Google's sign-in button once we know the client ID.
  useEffect(() => {
    const clientId = config?.googleClientId;
    if (!clientId || !googleRef.current) return;
    const init = () => {
      if (!window.google || !googleRef.current) return;
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: (r: { credential: string }) => signInWithGoogle(r.credential),
      });
      window.google.accounts.id.renderButton(googleRef.current, { theme: "outline", size: "large", shape: "pill", text: "continue_with", width: 280 });
    };
    if (window.google) return init();
    const s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client";
    s.async = true;
    s.onload = init;
    s.onerror = () => setError("Could not load Google sign-in. Check your connection, or use your phone number.");
    document.head.appendChild(s);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config]);

  async function sendCode() {
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/auth/otp/request", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ phone: normalizePhone(phone) }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Could not send the code.");
      } else {
        setDemoCode(data.demoCode ?? null);
        setCode("");
        setStep("code");
      }
    } catch {
      setError("Network error. Please try again.");
    }
    setBusy(false);
  }

  async function verifyCode() {
    setError("");
    setBusy(true);
    try {
      await finish(await fetch("/api/auth/otp/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ phone: normalizePhone(phone), code }) }));
    } catch {
      setError("Network error. Please try again.");
      setBusy(false);
    }
  }

  const phoneReady = phoneOk(phone) && !busy;
  const codeReady = code.length === 6 && !busy;

  return (
    <div className="login-panel">
      {reason && <p className="muted login-reason">{reason}</p>}

      <div className="login-google">
        {config?.googleClientId ? (
          <div ref={googleRef} className="gis-wrap" />
        ) : (
          <button type="button" className="btn btn-block is-muted" disabled aria-disabled="true">Continue with Google</button>
        )}
        {config && !config.googleClientId && (
          <p className="small muted">Google sign-in is not connected yet. Use your phone number below.</p>
        )}
      </div>

      <div className="or-line" aria-hidden="true"><span>or sign in with your phone</span></div>

      {step === "phone" ? (
        <form className="login-step" onSubmit={(e) => { e.preventDefault(); if (phoneReady) sendCode(); }} noValidate>
          <label htmlFor="lp-phone">Mobile number</label>
          <input id="lp-phone" inputMode="tel" autoComplete="tel" placeholder="98765 43210" maxLength={16} value={phone} onChange={(e) => setPhone(e.target.value)} />
          <button className={`btn btn-block${phoneReady ? "" : " is-muted"}`} disabled={!phoneReady} aria-disabled={!phoneReady} style={{ marginTop: 14 }}>
            {busy ? "Sending…" : phoneOk(phone) ? "Send code" : "Enter your 10-digit number"}
          </button>
        </form>
      ) : (
        <form className="login-step" onSubmit={(e) => { e.preventDefault(); if (codeReady) verifyCode(); }} noValidate>
          <p className="small muted">Enter the 6-digit code sent to {normalizePhone(phone)}.</p>
          {demoCode && (
            <div className="demo-code" role="status">
              Demo mode: your code is <strong>{demoCode}</strong>. No SMS is sent.
            </div>
          )}
          <label htmlFor="lp-code">6-digit code</label>
          <input id="lp-code" className="otp-input" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} />
          <button className={`btn btn-block${codeReady ? "" : " is-muted"}`} disabled={!codeReady} aria-disabled={!codeReady} style={{ marginTop: 14 }}>
            {busy ? "Checking…" : code.length === 6 ? "Verify and continue" : "Enter the 6-digit code"}
          </button>
          <div className="login-links">
            <button type="button" className="link-btn" onClick={sendCode} disabled={busy}>Resend code</button>
            <button type="button" className="link-btn" onClick={() => { setStep("phone"); setCode(""); setError(""); }}>Change number</button>
          </div>
        </form>
      )}

      {error && <div className="error" role="alert">{error}</div>}
    </div>
  );
}
