import type { Metadata } from "next";
import { read } from "@/lib/db";
import { MENU_CATEGORIES } from "@/lib/menu-seed";
import { MenuBrowser } from "@/components/MenuBrowser";

export const metadata: Metadata = { title: "Menu" };
export const dynamic = "force-dynamic";

export default async function MenuPage() {
  const menu = await read((db) => db.menu);
  return (
    <section style={{ paddingTop: 24 }}>
      <div className="container"><h1>Our Menu</h1><p className="muted">Prices include all taxes. Final totals are confirmed at checkout.</p></div>
      <MenuBrowser items={menu} categories={MENU_CATEGORIES} />
    </section>
  );
}
