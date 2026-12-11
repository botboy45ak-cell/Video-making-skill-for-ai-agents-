// All stays use Indian local dates (YYYY-MM-DD). Times are not needed for a hotel night count.
export function todayIST(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
}

export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function nightsBetween(checkIn: string, checkOut: string): number {
  const ms = Date.parse(`${checkOut}T00:00:00Z`) - Date.parse(`${checkIn}T00:00:00Z`);
  return Math.round(ms / 86_400_000);
}

export const MAX_NIGHTS = 30;
export const BOOKING_WINDOW_DAYS = 365;

// Returns a human message if the stay is not allowed, otherwise null.
export function stayProblem(checkIn: string, checkOut: string): string | null {
  const today = todayIST();
  if (checkIn < today) return "Check-in date cannot be in the past.";
  if (checkIn > addDays(today, BOOKING_WINDOW_DAYS)) return "Bookings open up to one year ahead.";
  const nights = nightsBetween(checkIn, checkOut);
  if (nights < 1) return "Check-out must be at least one night after check-in.";
  if (nights > MAX_NIGHTS) return `Stays can be at most ${MAX_NIGHTS} nights. Please contact us for longer stays.`;
  return null;
}
