import { appendFile, mkdir } from "node:fs/promises";
import path from "node:path";

// Security audit trail: records who did what, when, and from where.
// Never log passwords, tokens, card data, or full secrets.
export type AuditEvent =
  | "admin.login.success"
  | "admin.login.failure"
  | "admin.login.locked"
  | "admin.logout"
  | "admin.unauthorized"
  | "admin.menu.change"
  | "admin.order.status"
  | "order.created"
  | "payment.verified"
  | "payment.failed"
  | "payment.tampered"
  | "webhook.invalid_signature"
  | "rate_limited"
  | "csrf.blocked"
  | "booking.created"
  | "admin.booking.action"
  | "admin.room.status"
  | "admin.settings.change"
  | "admin.roomtype.change";

export async function audit(event: AuditEvent, details: Record<string, string | number | undefined> = {}) {
  const line = JSON.stringify({ time: new Date().toISOString(), event, ...details }) + "\n";
  try {
    const dir = path.join(process.cwd(), "data");
    await mkdir(dir, { recursive: true });
    await appendFile(path.join(dir, "audit.log"), line, { mode: 0o600 });
  } catch {
    // Logging must never break the request. In production, send this to a log service.
  }
}
