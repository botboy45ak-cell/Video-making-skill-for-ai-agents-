import type { Metadata } from "next";
import { read } from "@/lib/db";
import { searchAvailability, BookingError } from "@/lib/bookings";
import { BookingBar } from "@/components/BookingBar";
import { RoomCard, type RoomResult } from "@/components/RoomCard";
import { todayIST, stayProblem } from "@/lib/dates";

export const metadata: Metadata = { title: "Rooms & suites" };
export const dynamic = "force-dynamic";

export default async function RoomsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const pick = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);
  const checkIn = pick("checkIn");
  const checkOut = pick("checkOut");
  const guests = Math.min(8, Math.max(1, Number(pick("guests") ?? 2) || 2));

  let results: RoomResult[] | null = null;
  let error: string | null = null;
  if (checkIn && checkOut) {
    try {
      results = (await searchAvailability(checkIn, checkOut, guests)) as RoomResult[];
    } catch (err) {
      error = err instanceof BookingError ? err.message : "Could not check availability.";
    }
  }
  const roomTypes = await read((db) => db.roomTypes);
  const byId = new Map((results ?? []).map((r) => [r.roomType.id, r]));

  return (
    <>
      <section className="page-banner">
        <div className="container">
          <span className="eyebrow" style={{ color: "var(--gold)" }}>Rooms &amp; suites</span>
          <h1>Stay the night, <em>right upstairs</em>.</h1>
          <p>Four room types, each with its own amenities and live availability. Pick your dates to see what is free and the total with tax.</p>
        </div>
      </section>

      <div className="container">
        <div className="sticky-bar">
          <BookingBar checkIn={checkIn} checkOut={checkOut} guests={guests} compact />
        </div>

        {error && <div className="error" role="alert">{error}</div>}
        {!checkIn && !checkOut && <p className="muted" style={{ marginTop: 18 }}>Dates are needed to show live availability. Prices per night are shown below.</p>}
        {checkIn && checkOut && !error && stayProblem(checkIn, checkOut) === null && (
          <p className="muted" style={{ marginTop: 18 }}>Showing rooms for {checkIn} to {checkOut} · {guests} {guests === 1 ? "guest" : "guests"}. Today is {todayIST()}.</p>
        )}

        <div className="room-list">
          {roomTypes.map((rt) => (
            <RoomCard key={rt.id} room={rt} result={byId.get(rt.id)} guests={guests} checkIn={checkIn} checkOut={checkOut} />
          ))}
        </div>
      </div>
    </>
  );
}
