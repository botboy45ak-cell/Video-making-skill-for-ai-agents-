"use client";
import { useCart } from "./CartProvider";
import { Money } from "./Money";
import type { MenuItem } from "@/lib/db";
import Link from "next/link";

export function MenuBrowser({ items, categories }: { items: MenuItem[]; categories: string[] }) {
  const { lines, add, setQty } = useCart();
  return (
    <>
      {categories.map((cat) => {
        const list = items.filter((i) => i.category === cat);
        if (list.length === 0) return null;
        return (
          <section key={cat} id={cat.toLowerCase().replace(/\s+/g, "-")}>
            <div className="container">
              <h2>{cat}</h2>
              <div className="grid">
                {list.map((item) => {
                  const inCart = lines.find((l) => l.menuItemId === item.id)?.quantity ?? 0;
                  return (
                    <article key={item.id} className="card">
                      <div className="row">
                        <span className="dish-emoji" aria-hidden>{item.emoji}</span>
                        <span className={item.vegetarian ? "tag" : "tag nonveg"}>{item.vegetarian ? "Veg" : "Non-veg"}</span>
                      </div>
                      <h3 style={{ margin: "10px 0 4px" }}>{item.name}</h3>
                      <p className="muted" style={{ margin: "0 0 10px" }}>{item.description}</p>
                      <div className="row">
                        <Money paise={item.pricePaise} />
                        {!item.available ? (
                          <span className="tag off">Unavailable</span>
                        ) : inCart === 0 ? (
                          <button className="btn small" onClick={() => add(item.id)}>Add</button>
                        ) : (
                          <div className="stepper">
                            <button aria-label="Decrease" onClick={() => setQty(item.id, inCart - 1)}>−</button>
                            <strong>{inCart}</strong>
                            <button aria-label="Increase" onClick={() => setQty(item.id, inCart + 1)}>+</button>
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          </section>
        );
      })}
      <section>
        <div className="container row">
          <span className="muted">Items in your cart: {lines.reduce((s, l) => s + l.quantity, 0)}</span>
          <Link className="btn" href="/checkout">Go to checkout →</Link>
        </div>
      </section>
    </>
  );
}
