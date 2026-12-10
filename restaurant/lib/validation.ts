import { z } from "zod";
import { MENU_CATEGORIES } from "./menu-seed";

// Every input from the browser passes through a schema before we use it.
// Unknown extra fields are rejected, so attackers cannot slip in extra data.
export const checkoutSchema = z
  .object({
    items: z
      .array(
        z
          .object({
            menuItemId: z.string().min(1).max(64),
            quantity: z.number().int().min(1).max(20),
          })
          .strict(),
      )
      .min(1)
      .max(30),
    customerName: z.string().trim().min(2).max(60).regex(/^[\p{L} .'-]+$/u, "Invalid name"),
    customerPhone: z
      .string()
      .trim()
      .transform((v) => {
        const digits = v.replace(/[\s-]/g, "").replace(/^\+/, "");
        // Only strip a country code when the number is exactly 91 + 10 digits.
        return digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : digits;
      })
      .pipe(z.string().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number")),
    customerAddress: z.string().trim().min(10).max(250),
    paymentMethod: z.enum(["cod", "online"]),
  })
  .strict();

export const menuItemSchema = z
  .object({
    name: z.string().trim().min(2).max(80),
    description: z.string().trim().min(2).max(300),
    category: z.enum(MENU_CATEGORIES as [string, ...string[]]),
    pricePaise: z.number().int().min(100).max(1_000_000),
    vegetarian: z.boolean(),
    available: z.boolean(),
    emoji: z.string().min(1).max(8),
  })
  .strict();

export const menuPatchSchema = menuItemSchema.partial().strict();

export const statusSchema = z
  .object({ status: z.enum(["preparing", "out_for_delivery", "delivered", "cancelled"]) })
  .strict();

export const trackedOrderSchema = z.object({ orderId: z.uuid(), token: z.string().min(20).max(120) }).strict();
