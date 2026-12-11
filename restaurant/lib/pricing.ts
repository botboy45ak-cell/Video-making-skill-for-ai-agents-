import { SITE } from "./site";
import type { MenuItem } from "./db";

export type CartLine = { menuItemId: string; quantity: number };

export class BusinessRuleError extends Error {}

// THE most important security rule for a shop: the price is calculated on the
// SERVER from the menu in the database. The browser only says "2 x item-id".
// Anything the browser claims about prices (or totals) is ignored, so changing
// a price in DevTools cannot make the food cheaper.
export function priceOrder(
  lines: CartLine[],
  menu: MenuItem[],
  rates: { deliveryFeePaise: number; taxRateBasisPoints: number } = {
    deliveryFeePaise: SITE.deliveryFee,
    taxRateBasisPoints: SITE.taxRateBasisPoints,
  },
) {
  const byId = new Map(menu.map((m) => [m.id, m]));
  const merged = new Map<string, number>();
  for (const line of lines) {
    merged.set(line.menuItemId, (merged.get(line.menuItemId) ?? 0) + line.quantity);
  }

  const items = [...merged].map(([id, quantity]) => {
    const item = byId.get(id);
    if (!item) throw new BusinessRuleError("An item in your cart no longer exists.");
    if (!item.available) throw new BusinessRuleError(`${item.name} is currently unavailable.`);
    if (quantity > 20) throw new BusinessRuleError("Maximum 20 of one item per order.");
    return {
      menuItemId: item.id,
      name: item.name,
      unitPricePaise: item.pricePaise,
      image: item.image,
      quantity,
      lineTotalPaise: item.pricePaise * quantity,
    };
  });

  const subtotalPaise = items.reduce((sum, i) => sum + i.lineTotalPaise, 0);
  if (subtotalPaise <= 0) throw new BusinessRuleError("Your cart is empty.");

  const taxPaise = Math.round((subtotalPaise * rates.taxRateBasisPoints) / 10000);
  const deliveryFeePaise = rates.deliveryFeePaise;
  const totalPaise = subtotalPaise + taxPaise + deliveryFeePaise;

  return { items, subtotalPaise, taxPaise, deliveryFeePaise, totalPaise };
}
