"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useCart } from "./CartProvider";
import { DishCard } from "./DishCard";
import type { MenuItem } from "@/lib/db";

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-");

type Group = { slug: string; label: string; blurb: string; categories: string[] };

// Level 1 = top-level group tabs (Vegetarian, Non-Veg, ...).
// Level 2 = sub-categories inside the chosen group, shown as an indented list with dish cards under each.
export function MenuBrowser({ items, groups }: { items: MenuItem[]; groups: Group[] }) {
  const { lines, add, setQty } = useCart();
  const count = lines.reduce((s, l) => s + l.quantity, 0);
  const visibleGroups = useMemo(
    () => groups
      .map((g) => ({ ...g, categories: g.categories.filter((c) => items.some((i) => i.category === c)) }))
      .filter((g) => g.categories.length > 0),
    [groups, items],
  );
  const [active, setActive] = useState(visibleGroups[0]?.slug ?? "");

  // Open the group named in the link (e.g. /menu#non-veg) and keep the URL in sync.
  useEffect(() => {
    const fromHash = () => {
      const h = window.location.hash.slice(1);
      const g = visibleGroups.find((x) => x.slug === h || x.categories.some((c) => slug(c) === h));
      if (g) setActive(g.slug);
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, [visibleGroups]);

  const group = visibleGroups.find((g) => g.slug === active) ?? visibleGroups[0];
  if (!group) return <p className="container muted">The menu is being updated. Please check back soon.</p>;

  return (
    <div className="container menu-shell">
      <div className="menu-tabs" role="tablist" aria-label="Menu types">
        {visibleGroups.map((g) => (
          <button
            key={g.slug}
            role="tab"
            aria-selected={g.slug === group.slug}
            className={`menu-tab${g.slug === group.slug ? " on" : ""}`}
            onClick={() => { setActive(g.slug); window.history.replaceState(null, "", `#${g.slug}`); }}
          >
            {g.label}
          </button>
        ))}
      </div>

      <section className="menu-group" aria-labelledby={`g-${group.slug}`}>
        <header className="menu-group-head">
          <span className="eyebrow">{group.label}</span>
          <h2 id={`g-${group.slug}`}>{group.label}</h2>
          <p className="muted">{group.blurb}</p>
        </header>

        <nav className="subnav" aria-label={`${group.label} sub-categories`}>
          {group.categories.map((c) => (
            <a key={c} href={`#${slug(c)}`}>{c}</a>
          ))}
        </nav>

        {group.categories.map((cat) => {
          const dishes = items.filter((i) => i.category === cat);
          return (
            <div key={cat} id={slug(cat)} className="sub-section">
              <h3 className="sub-title"><span className="sub-marker" aria-hidden="true" />{cat}<span className="sub-count">{dishes.length} dishes</span></h3>
              <div className="dish-grid">
                {dishes.map((item) => {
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
          );
        })}
      </section>

      <div className="cartbar">
        <div className="container cartbar-inner">
          <span>{count === 0 ? "Your cart is empty" : `${count} item${count > 1 ? "s" : ""} in your cart`}</span>
          <Link className="btn btn-compact" href="/checkout">Review &amp; checkout <span className="btn-arrow" aria-hidden="true">→</span></Link>
        </div>
      </div>
    </div>
  );
}
