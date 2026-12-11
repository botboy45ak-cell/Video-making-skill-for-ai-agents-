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
    if (reduce || !("IntersectionObserver" in window)) return;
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
    return () => { io.disconnect(); mo.disconnect(); };
  }, [path]);
  return null;
}
