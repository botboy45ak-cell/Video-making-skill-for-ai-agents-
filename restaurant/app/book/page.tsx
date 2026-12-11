import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { read } from "@/lib/db";
import { freeRoomCount, priceStay, BookingError } from "@/lib/bookings";
import { stayProblem, nightsBetween } from "@/lib/dates";
import { BookingForm } from "@/components/BookingForm";
import { formatMoney } from "@/lib/site";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Book your stay", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function BookPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const pick = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const roomTypeId = pick("roomType");
  const checkIn = pick("checkIn");
  const checkOut = pick("checkOut");
  const guests = Math.min(8, Math.max(1, Number(pick("guests") || 2) || 2));

  if (!roomTypeId || !checkIn || !checkOut || stayProblem(checkIn, checkOut)) redirect("/rooms");

  const settings = await getSettings();
  const data = await read((db) => {
    const rt = db.roomTypes.find((r) => r.id === roomTypeId);
    if (!rt) return null;
    return { rt, free: freeRoomCount(db, rt.id, checkIn, checkOut) };
  });
  if (!data) redirect("/rooms");

  const nights = nightsBetween(checkIn, checkOut);
  const price = priceStay(data.rt, nights, settings.taxRateBasisPoints);
  const problem = !settings.acceptingBookings
    ? "Online bookings are paused right now. Please call the hotel to book."
    : data.free < 1 ? "Sorry, this room type is sold out for those dates." : guests > data.rt.capacity ? `${data.rt.name} sleeps up to ${data.rt.capacity} guests.` : null;

  return (
    <section className="page-banner short">
      <div className="container">
        <span className="eyebrow" style={{ color: "var(--gold)" }}>Secure booking</span>
        <h1>Confirm your stay</h1>
        <div className="book-grid">
          <div>
            {problem ? (
              <div className="card">
                <div className="error">{problem}</div>
                <Link className="btn dark" href={`/rooms?checkIn=${checkIn}&checkOut=${checkOut}&guests=${guests}`}>Choose another room or dates</Link>
              </div>
            ) : (
              <BookingForm roomTypeId={data.rt.id} checkIn={checkIn} checkOut={checkOut} guests={guests} maxGuests={data.rt.capacity} />
            )}
          </div>

          <aside className="card summary">
            <img src={data.rt.image} alt="" className="summary-img" />
            <h3>{data.rt.name}</h3>
            <p className="muted small">{checkIn} → {checkOut} · {nights} {nights === 1 ? "night" : "nights"} · {guests} {guests === 1 ? "guest" : "guests"}</p>
            <div className="line"><span>{formatMoney(data.rt.pricePaise)} × {nights} nights</span><span>{formatMoney(price.subtotalPaise)}</span></div>
            <div className="line"><span>Tax ({(settings.taxRateBasisPoints / 100).toFixed(settings.taxRateBasisPoints % 100 ? 2 : 0)}%)</span><span>{formatMoney(price.taxPaise)}</span></div>
            <div className="line total"><span>Total</span><span>{formatMoney(price.totalPaise)}</span></div>
            <p className="muted small">Free cancellation is not included in this demo. Check-in from the arrival date; checkout by 11:00 AM.</p>
          </aside>
        </div>
      </div>
    </section>
  );
}
