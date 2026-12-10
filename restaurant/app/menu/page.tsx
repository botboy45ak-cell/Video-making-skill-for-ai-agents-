import type { Metadata } from "next";
import { read, type MenuItem } from "@/lib/db";
import { MENU_CATEGORIES } from "@/lib/menu-seed";
import { MenuBrowser } from "@/components/MenuBrowser";

export const metadata: Metadata = { title: "Menu" };
export const dynamic = "force-dynamic";

export default async function MenuPage() {
  const menu = await read((db) => db.menu as MenuItem[]);
  return (
    <>
      <section className="menu-hero">
        <img src="/images/hero.jpg" alt="" aria-hidden="true" />
        <div className="container">
          <span className="eyebrow" style={{ color: "var(--gold)" }}>Menu</span>
          <h1>Crafted with patience.</h1>
          <p>Choose your favourites and add them to your cart. Prices include all taxes; your final total is confirmed at checkout.</p>
        </div>
      </section>
      <MenuBrowser items={menu} categories={MENU_CATEGORIES} />
    </>
  );
}
