import { createHash, randomInt, timingSafeEqual } from "crypto";
import { env } from "./env";
import { rateLimit } from "./rate-limit";

// One-time codes for phone sign-in. A code is stored only as a hash, expires after 5 minutes,
// and is refused after 5 wrong tries.
const TTL_MS = 5 * 60_000;
const MAX_TRIES = 5;
type Pending = { hash: string; expiresAt: number; tries: number };
const pending = new Map<string, Pending>();

const digest = (phone: string, code: string) =>
  createHash("sha256").update(`${env.sessionSecret}|${phone}|${code}`).digest("hex");

// Sends the code. In "demo" mode no SMS is sent and the code is returned so it can be shown on screen.
// In "provider" mode a real SMS provider must be connected here (see SMS_MODE in .env.example).
async function sendSms(phone: string, code: string): Promise<string | undefined> {
  if (env.smsMode === "demo") {
    console.log(`[demo sms] code for ${phone} is ${code}`);
    return code;
  }
  throw new Error("SMS provider is not connected yet.");
}

export async function requestOtp(phone: string, ip: string): Promise<{ ok: true; demoCode?: string } | { ok: false; error: string; retryAfterSeconds?: number }> {
  const perPhone = rateLimit(`otp-phone:${phone}`, 3, 10 * 60_000);
  if (!perPhone.ok) return { ok: false, error: "Too many codes sent to this number. Please wait a few minutes.", retryAfterSeconds: perPhone.retryAfterSeconds };
  const perIp = rateLimit(`otp-ip:${ip}`, 10, 60 * 60_000);
  if (!perIp.ok) return { ok: false, error: "Too many attempts from this network. Please try later.", retryAfterSeconds: perIp.retryAfterSeconds };

  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  pending.set(phone, { hash: digest(phone, code), expiresAt: Date.now() + TTL_MS, tries: 0 });
  const demoCode = await sendSms(phone, code);
  return { ok: true, demoCode: env.smsMode === "demo" ? demoCode : undefined };
}

export function checkOtp(phone: string, code: string): boolean {
  const p = pending.get(phone);
  if (!p || p.expiresAt < Date.now()) {
    pending.delete(phone);
    return false;
  }
  if (p.tries >= MAX_TRIES) {
    pending.delete(phone);
    return false;
  }
  p.tries += 1;
  const ok = timingSafeEqual(Buffer.from(p.hash), Buffer.from(digest(phone, code)));
  if (ok) pending.delete(phone);
  return ok;
}
