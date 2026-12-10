"use client";
import Link from "next/link";
import { useCart } from "./CartProvider";
import { DishCard } from "./DishCard";
import type { MenuItem } from "@/lib/db";

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-");

export function MenuBrowser({ items, categories }: { items: MenuItem[]; categories: string[] }) {
  const { lines, add, setQty } = useCart();
  const count = lines.reduce((s, l) => s + l.quantity, 0);
  const visibleCategories = categories.filter((c) => items.some((i) => i.category === c));

  return (
    <>
      <nav className="catnav" aria-label="Menu categories">
        <div className="container">
          {visibleCategories.map((cat) => (
            <a key={cat} href={`#${slug(cat)}`}>{cat}</a>
          ))}
        </div>
      </nav>

      <div className="container">
        {visibleCategories.map((cat) => (
          <section key={cat} id={slug(cat)} className="menu-section">
            <h2>{cat}</h2>
            <div className="dish-grid">
              {items.filter((i) => i.category === cat).map((item) => {
                const inCart = lines.find((l) => l.menuItemId === item.id)?.quantity ?? 0;
                const action = !item.available ? null : inCart === 0 ? (
                  <button className="btn small" onClick={() => add(item.id)}>Add to cart</button>
                ) : (
                  <div className="stepper">
                    <button aria-label={`Remove one ${item.name}`} onClick={() => setQty(item.id, inCart - 1)}>−</button>
                    <strong>{inCart}</strong>
                    <button aria-label={`Add one ${item.name}`} onClick={() => setQty(item.id, inCart + 1)}>+</button>
                  </div>
                );
                return <DishCard key={item.id} item={item} action={action} />;
              })}
            </div>
          </section>
        ))}
      </div>

      <div className="cartbar">
        <div className="container">
          <span>{count === 0 ? "Your cart is empty" : `${count} item${count > 1 ? "s" : ""} in your cart`}</span>
          <Link className="btn" href="/checkout">Review &amp; checkout →</Link>
        </div>
      </div>
    </>
  );
}
