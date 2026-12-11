import { read, type SiteSettings } from "./db";
import { SITE } from "./site";

// Defaults come from lib/site.ts. The admin panel can change any of them; changes are saved in the database.
export const DEFAULT_SETTINGS: SiteSettings = {
  deliveryFeePaise: SITE.deliveryFee,
  taxRateBasisPoints: SITE.taxRateBasisPoints,
  acceptingOrders: true,
  acceptingBookings: true,
  announcement: "",
  phone: SITE.phone,
  email: SITE.email,
  hours: SITE.hours,
};

export function mergeSettings(saved?: Partial<SiteSettings>): SiteSettings {
  return { ...DEFAULT_SETTINGS, ...(saved ?? {}) };
}

export async function getSettings(): Promise<SiteSettings> {
  return read((db) => mergeSettings(db.settings));
}
