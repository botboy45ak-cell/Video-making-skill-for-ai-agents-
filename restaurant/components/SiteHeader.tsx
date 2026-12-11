"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { CartBadge } from "./CartBadge";
import { SITE } from "@/lib/site";
import { useAuth } from "./AuthProvider";
import { ProfileMenu } from "./ProfileMenu";

// Transparent over the hero on the home page, turns solid when scrolled (or on inner pages).
export function SiteHeader() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const { signedIn, openLogin } = useAuth();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);


  const solid = scrolled || pathname !== "/";
  return (
    <header className={`topbar${solid ? " solid" : ""}`}>
      <div className="container">
        <Link href="/" className="logo" aria-label={`${SITE.name} home`}>
          Spice<span> Garden</span>
        </Link>
        <nav className="navlinks" aria-label="Main">
          <Link href="/menu" className="hide-sm">Menu</Link>
          <Link href="/rooms" className="hide-sm">Rooms</Link>
          <Link href="/#story" className="hide-sm">Our story</Link>
          {signedIn ? <ProfileMenu /> : <button type="button" className="hide-sm nav-btn" onClick={() => openLogin()}>Sign in</button>}
          <Link href="/checkout" className="cartlink">Cart <CartBadge /></Link>
          <Link href="/rooms" className="cta ghost">Book a room</Link>
          <Link href="/menu" className="cta">Order online</Link>
        </nav>
      </div>
    </header>
  );
}
