import type { Metadata } from "next";
import { BookingTracker } from "@/components/BookingTracker";
export const metadata: Metadata = { title: "Your booking", robots: { index: false } };
export default async function BookingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <section className="page-banner short">
      <div className="container"><span className="eyebrow" style={{ color: "var(--gold)" }}>Your stay</span><h1>Booking details</h1><BookingTracker bookingId={id} /></div>
    </section>
  );
}
