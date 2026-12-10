import { sessionCookieOptions } from "./cookie-options";
import { cookies } from "next/headers";
import { tokenFromRequest } from "./session-token";
import { SignJWT, jwtVerify } from "jose";
import { requireSessionSecret, env } from "./env";
import { hashPassword, verifyPassword } from "./password";
import { read, transact, newId, type Customer } from "./db";
import { audit } from "./audit";

// Customer accounts: a separate cookie and token type from the admin login,
// so a customer session can never open the admin panel.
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

export async function getCustomerSessionFromRequest(req: Request): Promise<CustomerSession | null> {
  return verifyCustomerToken(await tokenFromRequest(req, CUSTOMER_COOKIE));
}

export async function getCustomerSession(): Promise<CustomerSession | null> {
  const store = await cookies();
  return verifyCustomerToken(store.get(CUSTOMER_COOKIE)?.value);
}

export function customerCookieOptions(maxAgeSeconds: number) {
  return sessionCookieOptions(maxAgeSeconds);
}

export class AuthError extends Error {}

export async function registerCustomer(input: { name: string; email: string; phone: string; password: string }, ip: string): Promise<Customer> {
  const email = input.email.trim().toLowerCase();
  const passwordHash = await hashPassword(input.password);
  const customer = await transact((db) => {
    const customers = db.customers ?? [];
    if (customers.some((c) => c.email === email)) throw new AuthError("An account with this email already exists. Please log in.");
    const record: Customer = {
      id: newId(),
      name: input.name.trim(),
      email,
      phone: input.phone,
      passwordHash,
      createdAt: new Date().toISOString(),
    };
    db.customers = [...customers, record];
    return record;
  });
  await audit("admin.login.success", { ip, kind: "customer.register" });
  return customer;
}

// Same generic answer for "no such email" and "wrong password", so the form cannot be used to discover accounts.
let dummyHash: Promise<string> | null = null;
function getDummyHash() {
  dummyHash ??= hashPassword("not-a-real-password-just-for-timing");
  return dummyHash;
}

export async function loginCustomer(email: string, password: string, ip: string): Promise<Customer | null> {
  const normalized = email.trim().toLowerCase();
  const customer = await read((db) => (db.customers ?? []).find((c) => c.email === normalized) ?? null);
  const ok = await verifyPassword(password, customer ? customer.passwordHash : await getDummyHash());
  if (!customer || !ok) {
    await audit("admin.login.failure", { ip, kind: "customer" });
    return null;
  }
  return customer;
}

// Attach an order or booking to the logged-in customer (ignored when nobody is logged in).
export async function linkToCustomer(kind: "order" | "booking", recordId: string, customerId: string | undefined) {
  if (!customerId) return;
  await transact((db) => {
    const list = kind === "order" ? db.orders : db.bookings;
    const rec = list.find((r) => r.id === recordId);
    if (rec) rec.customerId = customerId;
  });
}
