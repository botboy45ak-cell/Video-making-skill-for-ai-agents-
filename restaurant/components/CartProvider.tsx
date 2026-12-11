"use client";
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

// The cart stores ONLY item ids and quantities. It never stores prices.
// Prices are always recalculated on the server when the order is placed.
export type CartLine = { menuItemId: string; quantity: number };
type Ctx = {
  lines: CartLine[];
  add: (id: string) => void;
  setQty: (id: string, qty: number) => void;
  remove: (id: string) => void;
  clear: () => void;
  count: number;
};

const CartContext = createContext<Ctx | null>(null);
const KEY = "spice-garden-cart";

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) ?? "[]");
      if (Array.isArray(raw)) {
        // Re-validate what came from storage: anyone can edit localStorage in DevTools.
        const clean = raw
          .filter((l) => l && typeof l.menuItemId === "string" && l.menuItemId.length < 65)
          .map((l) => ({ menuItemId: l.menuItemId as string, quantity: Math.min(20, Math.max(1, Math.floor(Number(l.quantity)) || 1)) }));
        setLines(clean.slice(0, 30));
      }
    } catch {
      setLines([]);
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) localStorage.setItem(KEY, JSON.stringify(lines));
  }, [lines, loaded]);

  const value = useMemo<Ctx>(() => {
    const setQty = (id: string, qty: number) => {
      const q = Math.min(20, Math.max(0, Math.floor(qty)));
      setLines((prev) => (q === 0 ? prev.filter((l) => l.menuItemId !== id) : prev.some((l) => l.menuItemId === id) ? prev.map((l) => (l.menuItemId === id ? { ...l, quantity: q } : l)) : [...prev, { menuItemId: id, quantity: q }]));
    };
    return {
      lines,
      add: (id) => setLines((prev) => {
        const existing = prev.find((l) => l.menuItemId === id);
        if (existing) return prev.map((l) => (l.menuItemId === id ? { ...l, quantity: Math.min(20, l.quantity + 1) } : l));
        return prev.length >= 30 ? prev : [...prev, { menuItemId: id, quantity: 1 }];
      }),
      setQty,
      remove: (id) => setLines((prev) => prev.filter((l) => l.menuItemId !== id)),
      clear: () => setLines([]),
      count: lines.reduce((s, l) => s + l.quantity, 0),
    };
  }, [lines]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): Ctx {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}
