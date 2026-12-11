import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "@fontsource/cormorant-garamond/400.css";
import "@fontsource/cormorant-garamond/500.css";
import "@fontsource/cormorant-garamond/600.css";
import "@fontsource/cormorant-garamond/400-italic.css";
import "@fontsource/cormorant-garamond/500-italic.css";
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/inter/700.css";
import "./globals.css";
import { SITE } from "@/lib/site";
import { getSettings } from "@/lib/settings";

// Settings change in the admin panel, so the layout is rendered fresh on each request.
export const dynamic = "force-dynamic";
import { CartProvider } from "@/components/CartProvider";
import { SiteHeader } from "@/components/SiteHeader";
import { AuthProvider } from "@/components/AuthProvider";
import { Motion } from "@/components/Motion";

export const metadata: Metadata = {
  title: { default: SITE.name, template: `%s · ${SITE.name}` },
  description: SITE.tagline,
  robots: { index: true, follow: true },
};

export const viewport: Viewport = { themeColor: "#17110d", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const settings = await getSettings();
  return (
    <html lang="en">
      <body>
        <CartProvider>
        <Motion />
        <AuthProvider>
          {settings.announcement && <div className="announce" role="status">{settings.announcement}</div>}
          <a className="skip" href="#content">Skip to content</a>
          <SiteHeader />
          <main id="content">{children}</main>
          <footer className="site">
            <div className="container">
              <div className="visit-strip" aria-label="Visit and contact">
                <div><span>Hours</span>{settings.hours}</div>
                <div><span>Location</span>{SITE.city}</div>
                <div><span>Call</span><a href={`tel:${settings.phone.replace(/\s/g, "")}`}>{settings.phone}</a></div>
                <div><span>Email</span><a href={`mailto:${settings.email}`}>{settings.email}</a></div>
              </div>
              <div className="foot-grid">
                <div>
                  <div className="logo">Spice<span style={{ color: "var(--gold)" }}> Garden</span></div>
                  <p style={{ marginTop: 14, maxWidth: 360 }}>{SITE.tagline}. Dine in, take away, or order online for delivery across {SITE.city.split(",")[0]}.</p>
                </div>
                <div>
                  <h4>Explore</h4>
                  <Link href="/menu">Menu</Link>
                  <Link href="/checkout">Cart &amp; checkout</Link>
                  <Link href="/#story">Our story</Link>
                </div>
                <div>
                  <h4>Stay</h4>
                  <Link href="/rooms">Rooms &amp; suites</Link>
                  <Link href="/rooms">Check availability</Link>
                </div>
              </div>
              <div className="foot-bottom">
                <span>© {new Date().getFullYear()} {SITE.name}. All rights reserved.</span>
                <span><Link href="/privacy" style={{ display: "inline", padding: 0 }}>Privacy</Link> · <Link href="/terms" style={{ display: "inline", padding: 0 }}>Terms</Link> · <Link href="/admin" style={{ display: "inline", padding: 0 }}>Staff login</Link></span>
              </div>
            </div>
          </footer>
        </AuthProvider>
        </CartProvider>
      </body>
    </html>
  );
}
