"use client";
import { useCart } from "./CartProvider";

// Add-to-cart control for a dish. Same behaviour as the menu page.
export function QuickAdd({ id, name, available }: { id: string; name: string; available: boolean }) {
  const { lines, add, setQty } = useCart();
  if (!available) return null;
  const inCart = lines.find((l) => l.menuItemId === id)?.quantity ?? 0;
  if (inCart === 0) {
    return <button className="btn small" onClick={() => add(id)}>Add to cart</button>;
  }
  return (
    <div className="stepper">
      <button aria-label={`Remove one ${name}`} onClick={() => setQty(id, inCart - 1)}>−</button>
      <strong>{inCart}</strong>
      <button aria-label={`Add one ${name}`} onClick={() => setQty(id, inCart + 1)}>+</button>
    </div>
  );
}
