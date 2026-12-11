"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";

// Scroll animation: sections and cards fade up as they enter the screen.
// Runs again on every page change, and watches content that loads later (menu, rooms).
export function Motion() {
  const path = usePathname();
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const targets = () => Array.from(document.querySelectorAll<HTMLElement>("main section, main .card, main .dish, main .room, main .serve-card, main .tile, main .feature, main .mini-room, main .sub-section"))
      .filter((el) => !el.dataset.revealSeen);
    // Admin pages never use scroll animation, so staff screens are never hidden behind it.
    if (path.startsWith("/admin") || reduce || !("IntersectionObserver" in window)) return;
    // Safety net: if the browser never reports visibility, show everything after 1.5 seconds.
    const safety = window.setTimeout(() => {
      document.querySelectorAll<HTMLElement>(".reveal:not(.is-in)").forEach((el) => el.classList.add("is-in"));
    }, 1500);
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) {
          const el = e.target as HTMLElement;
          const siblings = Array.from(el.parentElement?.children ?? []).indexOf(el);
          el.style.transitionDelay = `${Math.min(Math.max(siblings, 0), 6) * 60}ms`;
          el.classList.add("is-in");
          el.dataset.revealSeen = "1";
          io.unobserve(el);
        }
      }
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    const add = () => targets().forEach((el) => {
      if (el.classList.contains("is-in")) return;
      el.classList.add("reveal");
      io.observe(el);
    });
    add();
    const mo = new MutationObserver(add);
    mo.observe(document.body, { childList: true, subtree: true });
    return () => { window.clearTimeout(safety); io.disconnect(); mo.disconnect(); };
  }, [path]);
  return null;
}
