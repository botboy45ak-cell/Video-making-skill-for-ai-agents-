import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { SEED_MENU, MENU_VERSION } from "./menu-seed";
import { ROOM_TYPES, ROOMS } from "./rooms-seed";

// A small JSON-file database so the demo runs with zero setup.
// For production, replace this file with Postgres/MySQL (Supabase, Neon, PlanetScale).
// The rest of the app only calls the functions exported here, so swapping is easy.

// Owner-controlled settings (changed from the admin panel, read everywhere on the server).
export type SiteSettings = {
  deliveryFeePaise: number;
  taxRateBasisPoints: number;
  acceptingOrders: boolean;
  acceptingBookings: boolean;
  announcement: string;
  phone: string;
  email: string;
  hours: string;
};

export type MenuItem = {
  id: string;
  name: string;
  description: string;
  category: string;
  pricePaise: number;
  vegetarian: boolean;
  available: boolean;
  emoji: string;
  image?: string;
};

export type OrderStatus = "placed" | "preparing" | "out_for_delivery" | "delivered" | "cancelled";
export type PaymentStatus = "pending" | "paid" | "failed" | "cod_due";

export type Order = {
  id: string;
  trackingTokenHash: string; // only a hash is stored; the real token is shown once to the customer
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  customerId?: string;
  items: { menuItemId: string; name: string; unitPricePaise: number; quantity: number; lineTotalPaise: number; image?: string }[];
  subtotalPaise: number;
  deliveryFeePaise: number;
  taxPaise: number;
  totalPaise: number;
  paymentMethod: "cod" | "online";
  paymentStatus: PaymentStatus;
  gatewayOrderId?: string;
  paymentId?: string;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
};

// ----- Rooms & bookings -----
export type RoomType = {
  id: string;
  name: string;
  description: string;
  size: string;
  capacity: number;
  pricePaise: number; // per night
  amenities: string[];
  image: string;
};

export type RoomStatus = "ready" | "occupied" | "cleaning" | "maintenance";
export type Room = { id: string; number: string; roomTypeId: string; status: RoomStatus };

export type BookingStatus = "confirmed" | "checked_in" | "checked_out" | "cancelled";
export type BookingPaymentStatus = "pending" | "paid" | "due_at_hotel" | "refund_due";

export type Booking = {
  id: string;
  code: string; // short human-friendly reference, e.g. SG-7K3Q9P
  trackingTokenHash: string;
  roomTypeId: string;
  roomTypeName: string;
  assignedRoomId?: string;
  assignedRoomNumber?: string;
  guestName: string;
  guestPhone: string;
  guestEmail?: string;
  customerId?: string;
  guests: number;
  checkIn: string; // YYYY-MM-DD (Indian local date)
  checkOut: string; // YYYY-MM-DD, exclusive (checkout morning)
  nights: number;
  nightlyPaise: number;
  subtotalPaise: number;
  taxPaise: number;
  totalPaise: number;
  paymentMethod: "online" | "hotel";
  paymentStatus: BookingPaymentStatus;
  gatewayOrderId?: string;
  paymentId?: string;
  notes?: string;
  status: BookingStatus;
  createdAt: string;
  updatedAt: string;
};

export type Customer = {
  id: string;
  name: string;
  email: string; // lowercase; from Google, or empty
  phone: string; // 10-digit Indian mobile; from OTP, or empty
  googleSub?: string;
  emailVerified: boolean;
  phoneVerified: boolean;
  address?: string; // optional delivery address saved on the profile
  createdAt: string;
};

type DbShape = {
  menuVersion?: number;
  settings?: Partial<SiteSettings>;
  customers?: Customer[];
  menu: MenuItem[];
  orders: Order[];
  roomTypes: RoomType[];
  rooms: Room[];
  bookings: Booking[];
};

// Where the data file lives. Defaults to ./data/db.json; hosts with a read-only
// project folder (like Netlify) set DB_PATH to a writable location such as /tmp/...
const DB_PATH = process.env.DB_PATH || path.join(process.cwd(), "data", "db.json");

let cache: DbShape | null = null;
// Serialize writes so two requests cannot corrupt the file at the same time.
let queue: Promise<unknown> = Promise.resolve();

function seedDb(): DbShape {
  return {
    menuVersion: MENU_VERSION,
    menu: structuredClone(SEED_MENU),
    orders: [],
    roomTypes: structuredClone(ROOM_TYPES),
    rooms: structuredClone(ROOMS),
    bookings: [],
    customers: [],
  };
}

async function load(): Promise<DbShape> {
  if (cache) return cache;
  let raw: string | null = null;
  try {
    raw = await readFile(/*turbopackIgnore: true*/ DB_PATH, "utf8");
  } catch {
    raw = null; // no file yet: first run
  }
  if (raw === null) {
    cache = seedDb();
    await save(cache);
    return cache;
  }
  // If the file is corrupt, fail loudly instead of silently replacing (and losing) the data.
  const db = JSON.parse(raw) as DbShape;
  // Upgrade older databases in place (keeps orders and bookings).
  if (!db.roomTypes) db.roomTypes = structuredClone(ROOM_TYPES);
  if (!db.rooms) db.rooms = structuredClone(ROOMS);
  if (!db.bookings) db.bookings = [];
  if (!db.customers) db.customers = [];
  if (db.menuVersion !== MENU_VERSION) {
    db.menu = structuredClone(SEED_MENU);
    db.menuVersion = MENU_VERSION;
  }
  cache = db;
  await save(cache);
  return cache;
}

async function save(db: DbShape) {
  await mkdir(path.dirname(DB_PATH), { recursive: true });
  const tmp = `${DB_PATH}.${randomUUID()}.tmp`;
  await writeFile(tmp, JSON.stringify(db, null, 2), { mode: 0o600 });
  await rename(tmp, DB_PATH); // atomic replace: a crash never leaves a half-written file
}

// Run a read-modify-write operation one at a time, so two bookings can never grab the same room.
export function transact<T>(fn: (db: DbShape) => T | Promise<T>): Promise<T> {
  const run = queue.then(async () => {
    const db = await load();
    const result = await fn(db);
    await save(db);
    return result;
  });
  queue = run.catch(() => undefined);
  return run;
}

export async function read<T>(fn: (db: DbShape) => T): Promise<T> {
  return fn(await load());
}

export function newId(): string {
  return randomUUID();
}
