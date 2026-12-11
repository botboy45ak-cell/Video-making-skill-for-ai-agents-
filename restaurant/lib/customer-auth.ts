import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { requireSessionSecret } from "./env";
import { transact, read, newId, type Customer } from "./db";
import { sessionCookieOptions } from "./cookie-options";
import { tokenFromRequest } from "./session-token";

// Customer accounts: signed in with Google (verified email) or a phone OTP (verified mobile).
// A separate token type from the admin login, so a customer can never open the admin panel.
export const CUSTOMER_COOKIE = "customer_session";
const SESSION_DAYS = 14;

export type CustomerSession = { sub: string; role: "customer" };

export async function createCustomerToken(customerId: string): Promise<string> {
  return new SignJWT({ role: "customer" })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(customerId)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DAYS}d`)
    .sign(requireSessionSecret());
}

export async function verifyCustomerToken(token: string | undefined): Promise<CustomerSession | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, requireSessionSecret(), { algorithms: ["HS256"] });
    if (payload.role !== "customer" || typeof payload.sub !== "string") return null;
    return { sub: payload.sub, role: "customer" };
  } catch {
    return null;
  }
}

export async function getCustomerSession(): Promise<CustomerSession | null> {
  const store = await cookies();
  return verifyCustomerToken(store.get(CUSTOMER_COOKIE)?.value);
}

export async function getCustomerSessionFromRequest(req: Request): Promise<CustomerSession | null> {
  return verifyCustomerToken(await tokenFromRequest(req, CUSTOMER_COOKIE));
}

export function customerCookieOptions(maxAgeSeconds: number) {
  return sessionCookieOptions(maxAgeSeconds);
}

export async function findOrCreateByPhone(phone: string): Promise<Customer> {
  return transact((db) => {
    const list = db.customers ?? (db.customers = []);
    let c = list.find((x) => x.phone === phone);
    if (!c) {
      c = { id: newId(), name: "", email: "", phone, emailVerified: false, phoneVerified: true, createdAt: new Date().toISOString() };
      list.push(c);
    }
    c.phoneVerified = true;
    return c;
  });
}

export async function findOrCreateByGoogle(g: { sub: string; email: string; name: string }): Promise<Customer> {
  return transact((db) => {
    const list = db.customers ?? (db.customers = []);
    // Same Google email (or same Google account) always maps to the same customer.
    let c = list.find((x) => x.googleSub === g.sub) ?? list.find((x) => x.email === g.email);
    if (!c) {
      c = { id: newId(), name: g.name, email: g.email, phone: "", googleSub: g.sub, emailVerified: true, phoneVerified: false, createdAt: new Date().toISOString() };
      list.push(c);
    } else {
      c.googleSub = g.sub;
      c.email = g.email;
      c.emailVerified = true;
      if (!c.name && g.name) c.name = g.name;
    }
    return c;
  });
}

// Attach an order or booking to the signed-in customer.
export async function linkToCustomer(kind: "order" | "booking", recordId: string, customerId: string) {
  await transact((db) => {
    const list = kind === "order" ? db.orders : db.bookings;
    const rec = list.find((r) => r.id === recordId);
    if (rec) rec.customerId = customerId;
  });
}

// The account behind a signed-in session (used to fill in name, phone, and email).
export async function getCustomerById(id: string): Promise<Customer | null> {
  return read((db) => (db.customers ?? []).find((c) => c.id === id) ?? null);
}
