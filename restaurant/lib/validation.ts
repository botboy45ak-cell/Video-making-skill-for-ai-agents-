import { z } from "zod";
import { MENU_CATEGORIES } from "./menu-seed";

// Every input from the browser passes through a schema before we use it.
// Unknown extra fields are rejected, so attackers cannot slip in extra data.

const DATE = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date").refine((v) => !Number.isNaN(Date.parse(v)), "Invalid date");

export const indianPhone = z
  .string()
  .trim()
  .transform((v) => {
    const digits = v.replace(/[\s-]/g, "").replace(/^\+/, "");
    // Only strip a country code when the number is exactly 91 + 10 digits.
    return digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : digits;
  })
  .pipe(z.string().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number"));

const personName = z.string().trim().min(2).max(60).regex(/^[\p{L} .'-]+$/u, "Invalid name");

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
    // Optional: a signed-in customer's verified name and phone are used when these are empty.
    customerName: z.union([personName, z.literal("")]).optional(),
    customerPhone: z.union([indianPhone, z.literal("")]).optional(),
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

export const orderStatusSchema = z
  .object({ status: z.enum(["preparing", "out_for_delivery", "delivered", "cancelled"]) })
  .strict();

export const availabilityQuerySchema = z
  .object({
    checkIn: DATE,
    checkOut: DATE,
    guests: z.coerce.number().int().min(1).max(8),
  })
  .strict();

export const bookingSchema = z
  .object({
    roomTypeId: z.string().min(1).max(64),
    checkIn: DATE,
    checkOut: DATE,
    guests: z.number().int().min(1).max(8),
    // Optional: a signed-in customer's verified name, phone, and email are used when these are empty.
    guestName: z.union([personName, z.literal("")]).optional(),
    guestPhone: z.union([indianPhone, z.literal("")]).optional(),
    guestEmail: z.union([z.email().max(120), z.literal("")]).optional(),
    paymentMethod: z.enum(["online", "hotel"]),
    notes: z.string().trim().max(300).optional(),
  })
  .strict();

export const roomStatusSchema = z.object({ status: z.enum(["ready", "cleaning", "maintenance"]) }).strict();

export const bookingActionSchema = z
  .object({ action: z.enum(["check_in", "check_out", "cancel", "mark_paid"]) })
  .strict();

export const trackedOrderSchema = z.object({ orderId: z.uuid(), token: z.string().min(20).max(120) }).strict();

// Owner settings. Every field is optional, so the panel can change one thing at a time.
export const settingsPatchSchema = z
  .object({
    deliveryFeePaise: z.number().int().min(0).max(50000).optional(),
    taxRateBasisPoints: z.number().int().min(0).max(2000).optional(),
    acceptingOrders: z.boolean().optional(),
    acceptingBookings: z.boolean().optional(),
    announcement: z.string().trim().max(160).optional(),
    phone: z.string().trim().min(6).max(20).optional(),
    email: z.union([z.email().max(120), z.literal("")]).optional(),
    hours: z.string().trim().min(3).max(80).optional(),
  })
  .strict();

export const roomTypePatchSchema = z
  .object({
    pricePaise: z.number().int().min(10000).max(10_000_000).optional(),
    capacity: z.number().int().min(1).max(8).optional(),
    description: z.string().trim().min(2).max(300).optional(),
    name: z.string().trim().min(2).max(60).optional(),
  })
  .strict();

// Profile details a customer may edit. Email and phone are the login details and cannot be changed here.
export const profileSchema = z
  .object({
    name: personName,
    address: z
      .string()
      .trim()
      .max(300, "Address is too long")
      .regex(/^[^<>]*$/, "Address contains invalid characters"),
  })
  .strict();
