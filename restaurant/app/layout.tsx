import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "./globals.css";
import { SITE } from "@/lib/site";
import { CartProvider } from "@/components/CartProvider";
import { CartBadge } from "@/components/CartBadge";

export const metadata: Metadata = {
  title: { default: SITE.name, template: `%s · ${SITE.name}` },
  description: SITE.tagline,
  robots: { index: true, follow: true },
};

export const viewport: Viewport = { themeColor: "#2a1d12", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <CartProvider>
          <header className="site">
            <div className="container">
              <Link href="/" className="brand">🍛 {SITE.name}</Link>
              <nav>
                <Link href="/menu">Menu</Link>
                <Link href="/checkout">Cart <CartBadge /></Link>
              </nav>
            </div>
          </header>
          <main>{children}</main>
          <footer className="site">
            <div className="container">
              <div>{SITE.name} · {SITE.city} · {SITE.phone} · {SITE.hours}</div>
              <div style={{ marginTop: 8 }}>
                <Link href="/privacy">Privacy</Link> · <Link href="/terms">Terms</Link> · <Link href="/admin">Staff login</Link>
              </div>
            </div>
          </footer>
        </CartProvider>
      </body>
    </html>
  );
}
