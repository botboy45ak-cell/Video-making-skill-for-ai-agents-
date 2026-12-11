"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

// Smooth page changes for every normal link on the site.
// 1) Browsers with the View Transitions feature (Chrome, Edge, Android Chrome) cross-fade the old page
//    into the new one. Other browsers simply change page as usual.
// 2) A thin gold bar at the top shows that a page is loading.
// 3) Sections and cards gently rise into view as you scroll (scroll-driven CSS; no content is ever hidden).
const SCROLL_TARGETS = "main section:not(.hero):not(.page-banner), main .dish, main .room, main .serve-card, main .tile, main .feature, main .mini-room";

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function Motion() {
  const router = useRouter();
  const path = usePathname();
  const [busy, setBusy] = useState(false);
  const finish = useRef<(() => void) | null>(null);

  // A new page has arrived: complete the transition and the progress bar, and mark its sections for scroll animation.
  useEffect(() => {
    finish.current?.();
    finish.current = null;
    setBusy(false);
    if (path.startsWith("/admin") || prefersReducedMotion()) return;
    document.querySelectorAll<HTMLElement>(SCROLL_TARGETS).forEach((el) => el.classList.add("scroll-in"));
  }, [path]);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!link || link.target === "_blank" || link.hasAttribute("download")) return;
      const url = new URL(link.href, window.location.href);
      if (url.origin !== window.location.origin || url.pathname.startsWith("/api/")) return;
      // Same page (for example a "#section" link): let the browser handle it.
      if (url.pathname === window.location.pathname && url.search === window.location.search) return;

      const dest = url.pathname + url.search + url.hash;
      // Take over this click before the page's own link handler runs, so the transition can wrap the change.
      e.preventDefault();
      e.stopPropagation();
      setBusy(true);

      if (!("startViewTransition" in document) || prefersReducedMotion()) {
        router.push(dest);
        return;
      }
      document.startViewTransition(
        () =>
          new Promise<void>((resolve) => {
            finish.current = resolve;
            window.setTimeout(() => { resolve(); setBusy(false); }, 1500); // safety: never stay stuck
            router.push(dest);
          }),
      );
    }
    // Capture phase on window: runs before React's link handling, so the transition can wrap the page change.
    window.addEventListener("click", onClick, true);
    return () => window.removeEventListener("click", onClick, true);
  }, [router]);

  return <div className={`nav-progress${busy ? " on" : ""}`} aria-hidden="true" />;
}
