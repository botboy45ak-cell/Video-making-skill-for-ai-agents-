import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { SEED_MENU } from "./menu-seed";

// A small JSON-file database so the demo runs with zero setup.
// For production, replace this file with Postgres/MySQL (Supabase, Neon, PlanetScale).
// The rest of the app only calls the functions exported here, so swapping is easy.

export type MenuItem = {
  id: string;
  name: string;
  description: string;
  category: string;
  pricePaise: number;
  vegetarian: boolean;
  available: boolean;
  emoji: string;
  image?: string; // path under /public/images (optional; a placeholder is shown if missing)
};

export type OrderStatus = "placed" | "preparing" | "out_for_delivery" | "delivered" | "cancelled";
export type PaymentStatus = "pending" | "paid" | "failed" | "cod_due";

export type Order = {
  id: string;
  trackingTokenHash: string; // only a hash is stored; the real token is shown once to the customer
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  items: { menuItemId: string; name: string; unitPricePaise: number; quantity: number; lineTotalPaise: number }[];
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

type DbShape = { menu: MenuItem[]; orders: Order[] };
const DB_PATH = path.join(process.cwd(), "data", "db.json");

let cache: DbShape | null = null;
// Serialize writes so two requests cannot corrupt the file at the same time.
let queue: Promise<unknown> = Promise.resolve();

async function load(): Promise<DbShape> {
  if (cache) return cache;
  try {
    cache = JSON.parse(await readFile(DB_PATH, "utf8")) as DbShape;
    // Older databases were created before dish photos existed: fill in missing images from the seed.
    for (const item of cache.menu) {
      if (!item.image) item.image = SEED_MENU.find((s) => s.id === item.id)?.image;
    }
  } catch {
    cache = { menu: structuredClone(SEED_MENU), orders: [] };
    await save(cache);
  }
  return cache;
}

async function save(db: DbShape) {
  await mkdir(path.dirname(DB_PATH), { recursive: true });
  const tmp = `${DB_PATH}.${randomUUID()}.tmp`;
  await writeFile(tmp, JSON.stringify(db, null, 2), { mode: 0o600 });
  await rename(tmp, DB_PATH); // atomic replace: a crash never leaves a half-written file
}

// Run a read-modify-write operation one at a time.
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
