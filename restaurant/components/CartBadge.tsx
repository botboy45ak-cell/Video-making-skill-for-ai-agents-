"use client";
import { useCart } from "./CartProvider";

export function CartBadge() {
  const { count } = useCart();
  return count > 0 ? <span className="badge">{count}</span> : null;
}
