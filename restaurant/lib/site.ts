// Change these values to match the real restaurant.
export const SITE = {
  name: "Spice Garden (Demo)",
  tagline: "Authentic Bihari & North Indian flavours, made fresh daily",
  city: "Patna, Bihar",
  phone: "+91 90000 00000",
  email: "hello@example.com",
  hours: "11:00 AM – 11:00 PM, every day",
  deliveryFee: 3000, // paise (₹30.00). All money is stored in paise to avoid rounding errors.
  taxRateBasisPoints: 500, // 5% GST-style tax (500 / 10000)
  currency: "₹",
};

export function formatMoney(paise: number): string {
  return `${SITE.currency}${(paise / 100).toFixed(2)}`;
}
