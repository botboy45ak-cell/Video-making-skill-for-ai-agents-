import type { Metadata } from "next";
import { read, type MenuItem } from "@/lib/db";
import { MENU_GROUPS } from "@/lib/menu-seed";
import { MenuBrowser } from "@/components/MenuBrowser";

export const metadata: Metadata = { title: "Menu" };
export const dynamic = "force-dynamic";

export default async function MenuPage() {
  const menu = await read((db) => db.menu as MenuItem[]);
  return (
    <>
      <section className="page-banner menu-banner">
        <div className="container">
          <span className="eyebrow" style={{ color: "var(--gold)" }}>Menu</span>
          <h1>Crafted with patience.</h1>
          <p>Choose vegetarian, non-vegetarian, sweets or drinks. Prices include all taxes; your final total is confirmed at checkout.</p>
        </div>
      </section>
      <MenuBrowser items={menu} groups={MENU_GROUPS} />
    </>
  );
}
