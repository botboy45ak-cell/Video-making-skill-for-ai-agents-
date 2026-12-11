import { test, describe, before, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";

// Run the booking logic against a throwaway database, never the real demo data.
const tmp = mkdtempSync(path.join(os.tmpdir(), "bk-test-"));
const originalCwd = process.cwd();
type Mod = typeof import("../lib/bookings");
type DbMod = typeof import("../lib/db");
let bookings: Mod;
let db: DbMod;

const base = { guestName: "Test Guest", guestPhone: "9876543210", paymentMethod: "hotel" as const };

before(async () => {
  process.chdir(tmp);
  bookings = await import("../lib/bookings");
  db = await import("../lib/db");
});
after(() => {
  process.chdir(originalCwd);
  rmSync(tmp, { recursive: true, force: true });
});

describe("date and clash rules", () => {
  test("two stays clash only when they share a night", async () => {
    const { overlaps } = bookings;
    assert.equal(overlaps("2030-01-10", "2030-01-12", "2030-01-11", "2030-01-13"), true);
    // Guest leaves on the 12th morning, next guest arrives on the 12th afternoon: no clash.
    assert.equal(overlaps("2030-01-10", "2030-01-12", "2030-01-12", "2030-01-14"), false);
  });

  test("past dates and zero-night stays are refused", async () => {
    const { stayProblem } = await import("../lib/dates");
    assert.ok(stayProblem("2000-01-01", "2000-01-03"));
    const future = "2027-06-01";
    assert.ok(stayProblem(future, future));
    assert.ok(stayProblem(future, "2027-08-15")); // more than 30 nights
    assert.equal(stayProblem(future, "2027-06-03"), null);
  });
});

describe("pricing", () => {
  test("nightly rate x nights plus tax, computed on the server", async () => {
    const rt = { id: "x", name: "X", description: "", size: "", capacity: 2, pricePaise: 450000, amenities: [], image: "" };
    const p = bookings.priceStay(rt, 3);
    assert.equal(p.subtotalPaise, 1350000);
    assert.equal(p.taxPaise, 67500);
    assert.equal(p.totalPaise, 1417500);
  });
});

describe("room inventory and double-booking prevention", () => {
  test("the last free room of a type cannot be booked twice", async () => {
    await db.transact((d) => {
      // Keep only two Premium Suites so the test is small and clear.
      d.rooms = d.rooms.filter((r) => r.roomTypeId !== "rt-suite");
      d.rooms.push({ id: "t-s1", number: "S1", roomTypeId: "rt-suite", status: "ready" }, { id: "t-s2", number: "S2", roomTypeId: "rt-suite", status: "ready" });
      d.bookings = [];
    });
    const stay = { roomTypeId: "rt-suite", checkIn: "2027-03-01", checkOut: "2027-03-03", guests: 2, ...base };

    await bookings.createBooking(stay, "t1");
    await bookings.createBooking(stay, "t2");
    await assert.rejects(bookings.createBooking(stay, "t3"), bookings.BookingError);

    // A different date range is still free.
    await bookings.createBooking({ ...stay, checkIn: "2027-04-01", checkOut: "2027-04-02" }, "t4");
  });

  test("concurrent bookings for the last room: exactly one succeeds", async () => {
    await db.transact((d) => {
      d.rooms = d.rooms.filter((r) => r.roomTypeId !== "rt-suite");
      d.rooms.push({ id: "c-s1", number: "C1", roomTypeId: "rt-suite", status: "ready" });
      d.bookings = [];
    });
    const stay = { roomTypeId: "rt-suite", checkIn: "2027-05-01", checkOut: "2027-05-02", guests: 2, ...base };
    const results = await Promise.allSettled([1, 2, 3, 4, 5].map((i) => bookings.createBooking(stay, `c${i}`)));
    assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
  });

  test("guests over room capacity are refused", async () => {
    await assert.rejects(
      bookings.createBooking({ roomTypeId: "rt-suite", checkIn: "2027-07-01", checkOut: "2027-07-02", guests: 6, ...base }, "t5"),
      /sleeps up to/,
    );
  });

  test("maintenance rooms are not sold", async () => {
    await db.transact((d) => {
      d.rooms = d.rooms.filter((r) => r.roomTypeId !== "rt-family");
      d.rooms.push({ id: "m-f1", number: "F1", roomTypeId: "rt-family", status: "maintenance" });
      d.bookings = [];
    });
    const results = await bookings.searchAvailability("2027-08-01", "2027-08-03", 2);
    assert.equal(results.find((r) => r.roomType.id === "rt-family")?.available, 0);
  });
});

describe("front desk flow", () => {
  test("check-in assigns a ready room; check-out sends it to cleaning", async () => {
    await db.transact((d) => {
      d.rooms = d.rooms.filter((r) => r.roomTypeId !== "rt-deluxe");
      d.rooms.push({ id: "f-d1", number: "D1", roomTypeId: "rt-deluxe", status: "ready" });
      d.bookings = [];
    });
    const { todayIST, addDays } = await import("../lib/dates");
    const today = todayIST();
    const { booking } = await bookings.createBooking(
      { roomTypeId: "rt-deluxe", checkIn: today, checkOut: addDays(today, 2), guests: 2, ...base },
      "fd1",
    );
    await bookings.bookingAction(booking.id, "check_in", "fd", "admin");
    const after1 = await db.read((d) => d.bookings.find((b) => b.id === booking.id)!);
    assert.equal(after1.status, "checked_in");
    assert.equal(after1.assignedRoomNumber, "D1");
    assert.equal(await db.read((d) => d.rooms.find((r) => r.id === "f-d1")!.status), "occupied");

    await bookings.bookingAction(booking.id, "check_out", "fd", "admin");
    assert.equal(await db.read((d) => d.rooms.find((r) => r.id === "f-d1")!.status), "cleaning");
    assert.equal(await db.read((d) => d.bookings.find((b) => b.id === booking.id)!.paymentStatus), "paid");
  });

  test("cannot check in a future arrival or check out a booking that is not checked in", async () => {
    const { booking } = await bookings.createBooking(
      { roomTypeId: "rt-executive", checkIn: "2027-10-01", checkOut: "2027-10-02", guests: 1, ...base },
      "fd2",
    );
    await assert.rejects(bookings.bookingAction(booking.id, "check_in", "fd", "admin"), /Check-in opens/);
    await assert.rejects(bookings.bookingAction(booking.id, "check_out", "fd", "admin"), /checked-in/);
  });

  test("cancelling a paid online booking flags a refund", async () => {
    const { booking } = await bookings.createBooking(
      { roomTypeId: "rt-executive", checkIn: "2027-11-01", checkOut: "2027-11-02", guests: 1, ...base, paymentMethod: "online" },
      "fd3",
    );
    await bookings.markBookingPaid(booking.id, "pay_test_1");
    await bookings.bookingAction(booking.id, "cancel", "fd", "admin");
    assert.equal(await db.read((d) => d.bookings.find((b) => b.id === booking.id)!.paymentStatus), "refund_due");
  });
});
