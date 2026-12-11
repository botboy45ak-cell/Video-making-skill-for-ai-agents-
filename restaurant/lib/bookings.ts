import { randomInt } from "node:crypto";
import { audit } from "./audit";
import { read, transact, newId, type Booking, type BookingStatus, type Room, type RoomType, type BookingPaymentStatus } from "./db";
import { createGatewayOrder } from "./payments";
import { newToken, hashToken, safeEqual } from "./security-crypto";
import { SITE } from "./site";
import { mergeSettings } from "./settings";
import { todayIST, stayProblem, nightsBetween } from "./dates";

export class BookingError extends Error {}

// Money for a stay: nightly rate x nights, plus tax. Calculated on the server only.
export function priceStay(roomType: RoomType, nights: number, taxRateBasisPoints: number = SITE.taxRateBasisPoints) {
  const subtotalPaise = roomType.pricePaise * nights;
  const taxPaise = Math.round((subtotalPaise * taxRateBasisPoints) / 10000);
  return { nights, nightlyPaise: roomType.pricePaise, subtotalPaise, taxPaise, totalPaise: subtotalPaise + taxPaise };
}

// Two stays clash only if they share at least one night. A checkout morning does not clash with a same-day check-in.
export function overlaps(aIn: string, aOut: string, bIn: string, bOut: string): boolean {
  return aIn < bOut && bIn < aOut;
}

const ACTIVE: BookingStatus[] = ["confirmed", "checked_in"];

// Rooms of this type that are not in maintenance, minus the stays that already hold one for these nights.
export function freeRoomCount(
  db: { rooms: Room[]; bookings: Booking[] },
  roomTypeId: string,
  checkIn: string,
  checkOut: string,
): number {
  const total = db.rooms.filter((r) => r.roomTypeId === roomTypeId && r.status !== "maintenance").length;
  const held = db.bookings.filter(
    (b) => b.roomTypeId === roomTypeId && ACTIVE.includes(b.status) && overlaps(b.checkIn, b.checkOut, checkIn, checkOut),
  ).length;
  return Math.max(0, total - held);
}

export async function searchAvailability(checkIn: string, checkOut: string, guests: number) {
  const problem = stayProblem(checkIn, checkOut);
  if (problem) throw new BookingError(problem);
  const nights = nightsBetween(checkIn, checkOut);
  return read((db) =>
    db.roomTypes.map((rt) => ({
      roomType: rt,
      available: freeRoomCount(db, rt.id, checkIn, checkOut),
      fits: rt.capacity >= guests,
      ...priceStay(rt, nights, mergeSettings(db.settings).taxRateBasisPoints),
    })),
  );
}

// Short reference the guest can read out, e.g. SG-7K3Q9P. Checked for uniqueness.
function newCode(existing: Set<string>): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  for (;;) {
    let s = "";
    for (let i = 0; i < 6; i++) s += alphabet[randomInt(alphabet.length)];
    const code = `SG-${s}`;
    if (!existing.has(code)) return code;
  }
}

export async function createBooking(
  input: {
    roomTypeId: string;
    checkIn: string;
    checkOut: string;
    guests: number;
    guestName: string;
    guestPhone: string;
    guestEmail?: string;
    paymentMethod: "online" | "hotel";
    notes?: string;
  },
  ip: string,
) {
  const problem = stayProblem(input.checkIn, input.checkOut);
  if (problem) throw new BookingError(problem);

  const token = newToken();
  // Availability check and insert happen in ONE serialized transaction, so two guests can never book the last room.
  const booking = await transact((db) => {
    const s = mergeSettings(db.settings);
    if (!s.acceptingBookings) throw new BookingError("We are not taking room bookings right now. Please call the hotel.");
    const rt = db.roomTypes.find((r) => r.id === input.roomTypeId);
    if (!rt) throw new BookingError("That room type is not available.");
    if (input.guests > rt.capacity) throw new BookingError(`${rt.name} sleeps up to ${rt.capacity} guests.`);
    if (freeRoomCount(db, rt.id, input.checkIn, input.checkOut) < 1) {
      throw new BookingError("Sorry, no rooms of this type are free for those dates. Please try other dates or another room.");
    }
    const now = new Date().toISOString();
    const existing = new Set(db.bookings.map((b) => b.code));
    const priced = priceStay(rt, nightsBetween(input.checkIn, input.checkOut), s.taxRateBasisPoints);
    const record: Booking = {
      id: newId(),
      code: newCode(existing),
      trackingTokenHash: hashToken(token),
      roomTypeId: rt.id,
      roomTypeName: rt.name,
      guestName: input.guestName,
      guestPhone: input.guestPhone,
      guestEmail: input.guestEmail || undefined,
      guests: input.guests,
      checkIn: input.checkIn,
      checkOut: input.checkOut,
      ...priced,
      paymentMethod: input.paymentMethod,
      paymentStatus: input.paymentMethod === "hotel" ? "due_at_hotel" : "pending",
      notes: input.notes || undefined,
      status: "confirmed",
      createdAt: now,
      updatedAt: now,
    };
    db.bookings.push(record);
    return record;
  });

  let gatewayOrderId: string | undefined;
  if (booking.paymentMethod === "online") {
    gatewayOrderId = await createGatewayOrder(booking.totalPaise, booking.id);
    await transact((db) => {
      const b = db.bookings.find((x) => x.id === booking.id);
      if (b) b.gatewayOrderId = gatewayOrderId;
    });
  }
  await audit("booking.created", { ip, bookingId: booking.id, total: booking.totalPaise, method: booking.paymentMethod });
  return { booking, token, gatewayOrderId };
}

export async function getBookingForToken(bookingId: string, token: string): Promise<Booking | null> {
  const b = await read((db) => db.bookings.find((x) => x.id === bookingId) ?? null);
  if (!b) return null;
  return safeEqual(hashToken(token), b.trackingTokenHash) ? b : null;
}

export function publicBookingView(b: Booking) {
  // Room number only appears once the guest is checked in. Never return hashes or other guests' data.
  return {
    id: b.id,
    code: b.code,
    status: b.status,
    roomTypeName: b.roomTypeName,
    assignedRoomNumber: b.status === "checked_in" || b.status === "checked_out" ? b.assignedRoomNumber : undefined,
    guestName: b.guestName,
    guests: b.guests,
    checkIn: b.checkIn,
    checkOut: b.checkOut,
    nights: b.nights,
    nightlyPaise: b.nightlyPaise,
    subtotalPaise: b.subtotalPaise,
    taxPaise: b.taxPaise,
    totalPaise: b.totalPaise,
    paymentMethod: b.paymentMethod,
    paymentStatus: b.paymentStatus,
    createdAt: b.createdAt,
  };
}

export async function markBookingPaid(bookingId: string, paymentId: string): Promise<boolean> {
  return transact((db) => {
    const b = db.bookings.find((x) => x.id === bookingId);
    if (!b || b.paymentStatus === "paid") return false;
    b.paymentStatus = "paid";
    b.paymentId = paymentId;
    b.updatedAt = new Date().toISOString();
    return true;
  });
}

// ----- Front desk actions -----
const NEXT_BOOKING: Record<BookingStatus, BookingStatus[]> = {
  confirmed: ["checked_in", "cancelled"],
  checked_in: ["checked_out"],
  checked_out: [],
  cancelled: [],
};

export async function bookingAction(
  bookingId: string,
  action: "check_in" | "check_out" | "cancel" | "mark_paid",
  ip: string,
  admin: string,
) {
  const result = await transact((db) => {
    const b = db.bookings.find((x) => x.id === bookingId);
    if (!b) throw new BookingError("Booking not found.");
    const now = new Date().toISOString();

    if (action === "mark_paid") {
      if (b.paymentStatus !== "due_at_hotel" && b.paymentStatus !== "pending") throw new BookingError("This booking has no pending payment.");
      b.paymentStatus = "paid";
      b.updatedAt = now;
      return "paid";
    }

    if (action === "check_in") {
      if (!NEXT_BOOKING[b.status].includes("checked_in")) throw new BookingError("Only confirmed bookings can be checked in.");
      if (b.checkIn > todayIST()) throw new BookingError(`Arrival is on ${b.checkIn}. Check-in opens on the arrival date.`);
      const room = db.rooms.find(
        (r) => r.roomTypeId === b.roomTypeId && r.status === "ready" && !db.bookings.some((x) => x.assignedRoomId === r.id && x.status === "checked_in"),
      );
      if (!room) throw new BookingError("No ready room of this type. Mark a room as ready first.");
      room.status = "occupied";
      b.status = "checked_in";
      b.assignedRoomId = room.id;
      b.assignedRoomNumber = room.number;
      b.updatedAt = now;
      return "checked_in";
    }

    if (action === "check_out") {
      if (!NEXT_BOOKING[b.status].includes("checked_out")) throw new BookingError("Only checked-in guests can check out.");
      const room = db.rooms.find((r) => r.id === b.assignedRoomId);
      if (room) room.status = "cleaning"; // housekeeping must mark it ready again
      b.status = "checked_out";
      if (b.paymentMethod === "hotel" && b.paymentStatus === "due_at_hotel") b.paymentStatus = "paid";
      b.updatedAt = now;
      return "checked_out";
    }

    // cancel
    if (!NEXT_BOOKING[b.status].includes("cancelled")) throw new BookingError("Only confirmed bookings can be cancelled.");
    b.status = "cancelled";
    if (b.paymentStatus === "paid") b.paymentStatus = "refund_due" satisfies BookingPaymentStatus;
    b.updatedAt = now;
    return "cancelled";
  });
  await audit("admin.booking.action", { ip, admin, bookingId, action });
  return result;
}

export async function setRoomStatus(roomId: string, status: "ready" | "cleaning" | "maintenance", ip: string, admin: string) {
  await transact((db) => {
    const room = db.rooms.find((r) => r.id === roomId);
    if (!room) throw new BookingError("Room not found.");
    if (room.status === "occupied") throw new BookingError("This room has a guest checked in. Check the guest out first.");
    room.status = status;
  });
  await audit("admin.room.status", { ip, admin, roomId, status });
}
