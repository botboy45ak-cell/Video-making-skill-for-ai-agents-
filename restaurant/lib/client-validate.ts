// Same rules as the server (lib/validation.ts), used to show the customer what is still missing.
export function normalizePhone(v: string): string {
  const digits = v.replace(/[\s-]/g, "").replace(/^\+/, "");
  return digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : digits;
}

export const phoneOk = (v: string) => /^[6-9]\d{9}$/.test(normalizePhone(v));
export const nameOk = (v: string) => v.trim().length >= 2 && /^[\p{L} .'-]+$/u.test(v.trim());
export const emailOk = (v: string) => v.trim() === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());

export function checkoutMissing(input: { name: string; phone: string; address: string; cartCount: number; hasUnavailable: boolean }): string[] {
  const missing: string[] = [];
  if (input.cartCount === 0) missing.push("Add at least one dish to your cart");
  if (input.hasUnavailable) missing.push("Remove unavailable dishes from your cart");
  // Name and phone are optional: the signed-in account supplies them. Only typed values are checked.
  if (input.name.trim() && !nameOk(input.name)) missing.push("Your name (at least 2 letters, or leave it empty)");
  if (input.phone.trim() && !phoneOk(input.phone)) missing.push("A valid 10-digit mobile number, or leave it empty");
  if (input.address.trim().length < 10) missing.push("Delivery address (at least 10 characters)");
  return missing;
}

export function bookingMissing(input: { name: string; phone: string; email: string }): string[] {
  const missing: string[] = [];
  // Name and phone are optional: the signed-in account supplies them. Only typed values are checked.
  if (input.name.trim() && !nameOk(input.name)) missing.push("Guest name (at least 2 letters, or leave it empty)");
  if (input.phone.trim() && !phoneOk(input.phone)) missing.push("A valid 10-digit mobile number, or leave it empty");
  if (!emailOk(input.email)) missing.push("A valid email address, or leave it empty");
  return missing;
}
