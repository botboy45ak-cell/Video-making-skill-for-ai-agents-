"use client";
import Link from "next/link";
import { useCart } from "./CartProvider";
import { DishCard } from "./DishCard";
import type { MenuItem } from "@/lib/db";

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-");

type Group = { slug: string; label: string; blurb: string; categories: string[] };

export function MenuBrowser({ items, groups }: { items: MenuItem[]; groups: Group[] }) {
  const { lines, add, setQty } = useCart();
  const count = lines.reduce((s, l) => s + l.quantity, 0);
  const visibleGroups = groups
    .map((g) => ({ ...g, categories: g.categories.filter((c) => items.some((i) => i.category === c)) }))
    .filter((g) => g.categories.length > 0);

  return (
    <>
      <nav className="catnav" aria-label="Menu sections">
        <div className="container">
          {visibleGroups.map((g) => (
            <div className="catnav-group" key={g.slug}>
              <a className="group" href={`#${g.slug}`}>{g.label}</a>
              {g.categories.map((c) => (
                <a key={c} href={`#${slug(c)}`}>{c}</a>
              ))}
            </div>
          ))}
        </div>
      </nav>

      <div className="container">
        {visibleGroups.map((g) => (
          <section key={g.slug} id={g.slug} className="menu-group">
            <div className="section-head">
              <span className="eyebrow">{g.label}</span>
              <h2>{g.label}</h2>
              <p className="muted">{g.blurb}</p>
            </div>
            {g.categories.map((cat) => (
              <div key={cat} id={slug(cat)} className="menu-section">
                <h3 className="cat-title">{cat}</h3>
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
              </div>
            ))}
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
