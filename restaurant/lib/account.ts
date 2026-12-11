import { read } from "./db";
import { publicOrderView } from "./orders";
import { publicBookingView } from "./bookings";

// Everything a logged-in customer may see about themselves, and nothing about anyone else.
export async function accountData(customerId: string) {
  return read((db) => {
    const customer = (db.customers ?? []).find((c) => c.id === customerId);
    if (!customer) return null;
    return {
      customer: {
        id: customer.id,
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
        address: customer.address ?? "",
        emailVerified: customer.emailVerified,
        phoneVerified: customer.phoneVerified,
        createdAt: customer.createdAt,
      },
      orders: db.orders
        .filter((o) => o.customerId === customerId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map((o) => ({ ...publicOrderView(o), items: o.items.map((i) => ({ name: i.name, quantity: i.quantity, lineTotalPaise: i.lineTotalPaise, image: i.image })) })),
      bookings: db.bookings
        .filter((b) => b.customerId === customerId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map(publicBookingView),
    };
  });
}
