"use client";
import { useRouter } from "next/navigation";
import { LoginPanel } from "./LoginPanel";
import { useAuth } from "./AuthProvider";

export function LoginPage({ next }: { next: string }) {
  const router = useRouter();
  const auth = useAuth();
  return (
    <div className="auth-card card reveal-in">
      <LoginPanel
        onSignedIn={(n) => {
          auth.signIn(n);
          router.replace(next);
        }}
      />
    </div>
  );
}
