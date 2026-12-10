"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { CartBadge } from "./CartBadge";
import { SITE } from "@/lib/site";
import { authHeaders, getToken } from "@/lib/client-session";

// Transparent over the hero on the home page, turns solid when scrolled (or on inner pages).
export function SiteHeader() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Ask the server whether a customer is logged in (the cookie itself is httpOnly and cannot be read here).
  useEffect(() => {
    if (!getToken("customer")) return setSignedIn(false);
    fetch("/api/account", { cache: "no-store", headers: authHeaders("customer") }).then((r) => setSignedIn(r.ok)).catch(() => setSignedIn(false));
  }, [pathname]);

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
          {signedIn ? <Link href="/account" className="hide-sm">My account</Link> : <Link href="/login" className="hide-sm">Log in</Link>}
          <Link href="/checkout" className="cartlink">Cart <CartBadge /></Link>
          <Link href="/rooms" className="cta ghost">Book a room</Link>
          <Link href="/menu" className="cta">Order online</Link>
        </nav>
      </div>
    </header>
  );
}
