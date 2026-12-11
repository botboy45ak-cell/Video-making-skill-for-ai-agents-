import { transact } from "./db";

// Saves the name and address a customer typed on their profile.
// Only the signed-in customer's own record is touched.
export async function updateProfile(customerId: string, input: { name: string; address: string }) {
  return transact((db) => {
    const customer = (db.customers ?? []).find((c) => c.id === customerId);
    if (!customer) return null;
    customer.name = input.name;
    customer.address = input.address;
    return { name: customer.name, address: customer.address ?? "" };
  });
}
