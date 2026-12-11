// Central place for reading secrets. Nothing here is ever sent to the browser,
// because only files imported by server code (route handlers, server components)
// can access these values. Variables prefixed with NEXT_PUBLIC_ would be public.
export const env = {
  sessionSecret: process.env.SESSION_SECRET ?? "",
  adminUsername: process.env.ADMIN_USERNAME ?? "admin",
  adminPasswordHash: process.env.ADMIN_PASSWORD_HASH ?? "",
  paymentMode: (process.env.PAYMENT_MODE ?? "demo") as "demo" | "razorpay",
  razorpayKeyId: process.env.RAZORPAY_KEY_ID ?? "",
  razorpayKeySecret: process.env.RAZORPAY_KEY_SECRET ?? "",
  razorpayWebhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET ?? "",
  siteUrl: process.env.SITE_URL ?? "http://localhost:3000",
  googleClientId: process.env.GOOGLE_CLIENT_ID ?? "", // public ID from Google Cloud (not a secret)
  // "demo": OTP codes are shown on screen, no SMS is sent. "provider": real SMS (needs a provider set up).
  smsMode: (process.env.SMS_MODE ?? "demo") as "demo" | "provider",
  isProduction: process.env.NODE_ENV === "production",
};

export function requireSessionSecret(): Uint8Array {
  // A weak or missing secret would let anyone forge an admin session.
  if (env.sessionSecret.length < 32) {
    throw new Error("SESSION_SECRET is missing or too short (need 32+ characters).");
  }
  return new TextEncoder().encode(env.sessionSecret);
}
