"use client";
import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { formatMoney } from "@/lib/site";
import { StepTracker } from "./StepTracker";
import { bookingSteps } from "@/lib/progress";

type Booking = {
  id: string;
  code: string;
  status: "confirmed" | "checked_in" | "checked_out" | "cancelled";
  roomTypeName: string;
  assignedRoomNumber?: string;
  guestName: string;
  guests: number;
  checkIn: string;
  checkOut: string;
  nights: number;
  subtotalPaise: number;
  taxPaise: number;
  totalPaise: number;
  paymentMethod: "online" | "hotel";
  paymentStatus: "pending" | "paid" | "due_at_hotel" | "refund_due";
};

const PAY: Record<Booking["paymentStatus"], string> = {
  pending: "Payment pending",
  paid: "Paid",
  due_at_hotel: "Pay at the hotel on arrival",
  refund_due: "Refund being processed",
};

export function BookingTracker({ bookingId }: { bookingId: string }) {
  const [booking, setBooking] = useState<Booking | null>(null);
  const [error, setError] = useState("");
  const [hasToken, setHasToken] = useState(true);

  const load = useCallback(async () => {
    const token = sessionStorage.getItem(`booking:${bookingId}`);
    if (!token) return setHasToken(false);
    const res = await fetch(`/api/bookings/${bookingId}`, { headers: { "x-order-token": token }, cache: "no-store" });
    if (!res.ok) return setError("We could not find this booking on this device.");
    setBooking((await res.json()).booking);
  }, [bookingId]);

  useEffect(() => {
    load();
    const t = setInterval(load, 15_000);
    return () => clearInterval(t);
  }, [load]);

  if (!hasToken) return <div className="card"><p>This booking was made from another device, so it cannot be shown here for your privacy.</p></div>;
  if (error) return <div className="error">{error}</div>;
  if (!booking) return <p className="muted">Loading your booking…</p>;

  const { steps, cancelled } = bookingSteps(booking);
  return (
    <div className="track-layout">
      <div className="card">
        <p className="eyebrow">Booking code · <span className="code">{booking.code}</span></p>
        <h2 className="track-title">
          {cancelled ? "Booking cancelled" : steps.find((s) => s.current)?.label ?? "Stay complete"}
        </h2>
        <p className="muted">
          {booking.roomTypeName}{booking.assignedRoomNumber ? ` · Room ${booking.assignedRoomNumber}` : ""} · {booking.checkIn} → {booking.checkOut} · {booking.nights} {booking.nights === 1 ? "night" : "nights"} · {booking.guests} {booking.guests === 1 ? "guest" : "guests"}
        </p>
        <StepTracker steps={steps} cancelled={cancelled} />
        {cancelled && <p className="error">This booking was cancelled. Please contact the hotel for help.</p>}
        {booking.status === "confirmed" && <p className="muted small">Please bring a valid photo ID at check-in. Check-in from {booking.checkIn}.</p>}
        {booking.paymentMethod === "online" && booking.paymentStatus === "pending" && !cancelled && (
          <Link className="btn" href={`/pay-booking/${booking.id}`}>Complete payment</Link>
        )}
      </div>
      <div className="card">
        <h3>Price</h3>
        <div className="line"><span>Room charges</span><span>{formatMoney(booking.subtotalPaise)}</span></div>
        <div className="line"><span>Tax (5%)</span><span>{formatMoney(booking.taxPaise)}</span></div>
        <div className="line total"><span>Total</span><span>{formatMoney(booking.totalPaise)}</span></div>
        <p className="muted small">Payment: {PAY[booking.paymentStatus]}</p>
        <p className="muted small">Guest: {booking.guestName}</p>
      </div>
    </div>
  );
}
