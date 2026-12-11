// Pure helpers (safe for browser and server): turn an order or booking into the steps a customer sees.
export type Step = { key: string; label: string; hint: string; done: boolean; current: boolean };

function mark(defs: Omit<Step, "current">[], cancelled: boolean): Step[] {
  if (cancelled) return defs.map((d) => ({ ...d, current: false }));
  const firstOpen = defs.findIndex((d) => !d.done);
  return defs.map((d, i) => ({ ...d, current: i === firstOpen }));
}

export function orderSteps(o: { status: string; paymentMethod: string; paymentStatus: string }) {
  const delivered = o.status === "delivered";
  const cancelled = o.status === "cancelled";
  // Cash on delivery has no payment step of its own: the customer pays when the order arrives,
  // so that is described in the Delivered step instead of a separate step that can be "completed".
  const payment =
    o.paymentMethod === "cod"
      ? []
      : [{ key: "payment", label: "Payment confirmed", hint: "Your payment was verified.", done: o.paymentStatus === "paid" }];
  const steps = mark(
    [
      { key: "placed", label: "Order received", hint: "We have your order.", done: true },
      ...payment,
      { key: "preparing", label: "Cooking", hint: "The kitchen is preparing your food.", done: ["preparing", "out_for_delivery", "delivered"].includes(o.status) },
      { key: "out", label: "On the way", hint: "Your rider is heading to you.", done: ["out_for_delivery", "delivered"].includes(o.status) },
      {
        key: "delivered",
        label: "Delivered",
        hint: o.paymentMethod === "cod" ? "Enjoy your meal! Pay the rider in cash or UPI on arrival." : "Enjoy your meal!",
        done: delivered,
      },
    ],
    cancelled,
  );
  return { steps, cancelled };
}

export function bookingSteps(b: { status: string; paymentMethod: string; paymentStatus: string }) {
  const cancelled = b.status === "cancelled";
  const steps = mark(
    [
      { key: "confirmed", label: "Booking confirmed", hint: "Your room is held for you.", done: true },
      {
        key: "payment",
        label: "Payment",
        hint: b.paymentMethod === "hotel" ? "Pay at the front desk on arrival." : "Paid online.",
        done: b.paymentMethod === "hotel" ? b.status === "checked_out" : b.paymentStatus === "paid",
      },
      { key: "checked_in", label: "Checked in", hint: "Room key collected at reception.", done: b.status === "checked_in" || b.status === "checked_out" },
      { key: "checked_out", label: "Checked out", hint: "Thank you for staying with us.", done: b.status === "checked_out" },
    ],
    cancelled,
  );
  return { steps, cancelled };
}
