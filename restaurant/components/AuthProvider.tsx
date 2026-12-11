"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { LoginPanel } from "./LoginPanel";
import { authHeaders, clearToken, getToken } from "@/lib/client-session";

type Ctx = {
  signedIn: boolean;
  ready: boolean;
  name: string;
  openLogin: (reason?: string) => void;
  signIn: (name: string) => void;
  logout: () => Promise<void>;
};

const AuthContext = createContext<Ctx>({
  signedIn: false, ready: false, name: "", openLogin: () => {}, signIn: () => {}, logout: async () => {},
});

export const useAuth = () => useContext(AuthContext);

// Shared sign-in state for every page, plus the side "Sign in" tab and the sign-in sheet.
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [name, setName] = useState("");
  const [signedIn, setSignedIn] = useState(false);
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [reason, setReason] = useState<string | undefined>();
  const path = usePathname();
  const isAdmin = path.startsWith("/admin");

  useEffect(() => {
    if (!getToken("customer")) {
      setReady(true);
      return;
    }
    fetch("/api/account", { cache: "no-store", headers: authHeaders("customer") })
      .then(async (r) => {
        if (r.ok) {
          const d = await r.json();
          setName(d.customer?.name ?? "");
          setSignedIn(true);
        } else {
          clearToken("customer");
        }
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  const close = useCallback(() => {
    setClosing(true);
    setTimeout(() => { setOpen(false); setClosing(false); }, 240);
  }, []);

  const openLogin = useCallback((why?: string) => { setReason(why); setClosing(false); setOpen(true); }, []);

  const signIn = useCallback((n: string) => {
    setName(n);
    setSignedIn(true);
    if (open) close();
  }, [open, close]);

  const logout = useCallback(async () => {
    clearToken("customer");
    setSignedIn(false);
    setName("");
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
  }, []);

  // Escape closes the sheet; the page behind does not scroll while it is open.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [open, close]);

  return (
    <AuthContext.Provider value={{ signedIn, ready, name, openLogin, signIn, logout }}>
      {children}
      {ready && !signedIn && !open && !isAdmin && (
        <button type="button" className="auth-tab" onClick={() => openLogin()} aria-label="Sign in with Google or phone">
          <span>Sign in</span>
        </button>
      )}
      {open && (
        <div className={`sheet-root${closing ? " closing" : ""}`} role="dialog" aria-modal="true" aria-label="Sign in">
          <div className="sheet-backdrop" onClick={close} />
          <div className="sheet">
            <div className="sheet-head">
              <h3>Sign in</h3>
              <button type="button" className="sheet-close" aria-label="Close" onClick={close}>×</button>
            </div>
            <LoginPanel reason={reason} onSignedIn={(n) => signIn(n)} />
          </div>
        </div>
      )}
    </AuthContext.Provider>
  );
}
