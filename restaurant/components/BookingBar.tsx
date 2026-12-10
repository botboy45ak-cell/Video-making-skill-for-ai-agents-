import { addDays, todayIST } from "@/lib/dates";

// Plain HTML form (works without JavaScript): submits the dates to /rooms.
export function BookingBar({ checkIn, checkOut, guests, compact = false }: { checkIn?: string; checkOut?: string; guests?: number; compact?: boolean }) {
  const today = todayIST();
  const ci = checkIn || today;
  const co = checkOut || addDays(ci, 1);
  return (
    <form className={`bookbar${compact ? " compact" : ""}`} action="/rooms" method="get" aria-label="Check room availability">
      <label>
        <span>Check-in</span>
        <input type="date" name="checkIn" min={today} defaultValue={ci} required />
      </label>
      <label>
        <span>Check-out</span>
        <input type="date" name="checkOut" min={addDays(today, 1)} defaultValue={co} required />
      </label>
      <label>
        <span>Guests</span>
        <select name="guests" defaultValue={String(guests ?? 2)}>
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <option key={n} value={n}>{n} {n === 1 ? "guest" : "guests"}</option>
          ))}
        </select>
      </label>
      <button className="btn" type="submit">Check availability</button>
    </form>
  );
}
