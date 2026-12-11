import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { env } from "../lib/env";
import { checkoutSchema } from "../lib/validation";
import { priceOrder, BusinessRuleError } from "../lib/pricing";
import { SEED_MENU } from "../lib/menu-seed";
import { hmacSha256Hex } from "../lib/security-crypto";
import { verifyRazorpaySignature, verifyWebhookSignature } from "../lib/payments";
import { rateLimit } from "../lib/rate-limit";
import { hashPassword, verifyPassword } from "../lib/password";

env.sessionSecret = "test-secret-that-is-at-least-32-chars-long-xx";
env.razorpayKeySecret = "rzp_test_secret_key_for_tests";
env.razorpayWebhookSecret = "webhook_secret_for_tests";

const validBody = {
  items: [{ menuItemId: "m-paneer", quantity: 2 }],
  customerName: "Asha Kumari",
  customerPhone: "9876543210",
  customerAddress: "Boring Road, Patna 800001",
  paymentMethod: "cod",
};

describe("input validation", () => {
  test("accepts a normal order", () => {
    assert.equal(checkoutSchema.safeParse(validBody).success, true);
  });

  test("rejects a client-supplied price (price tampering)", () => {
    const tampered = { ...validBody, items: [{ menuItemId: "m-paneer", quantity: 1, pricePaise: 1 }] };
    assert.equal(checkoutSchema.safeParse(tampered).success, false);
  });

  test("rejects extra top-level fields such as a total", () => {
    assert.equal(checkoutSchema.safeParse({ ...validBody, totalPaise: 1 }).success, false);
  });

  test("rejects absurd quantities and invalid phone numbers", () => {
    assert.equal(checkoutSchema.safeParse({ ...validBody, items: [{ menuItemId: "m-paneer", quantity: 9999 }] }).success, false);
    assert.equal(checkoutSchema.safeParse({ ...validBody, customerPhone: "12345" }).success, false);
  });

  test("rejects a script injection attempt in the name", () => {
    assert.equal(checkoutSchema.safeParse({ ...validBody, customerName: "<script>alert(1)</script>" }).success, false);
  });
});

describe("server-side pricing", () => {
  test("total is computed from the menu, not from the browser", () => {
    const priced = priceOrder([{ menuItemId: "m-paneer", quantity: 2 }], SEED_MENU);
    assert.equal(priced.subtotalPaise, 26000 * 2);
    assert.equal(priced.taxPaise, Math.round((52000 * 500) / 10000));
    assert.equal(priced.totalPaise, priced.subtotalPaise + priced.taxPaise + priced.deliveryFeePaise);
  });

  test("unknown item ids are rejected", () => {
    assert.throws(() => priceOrder([{ menuItemId: "does-not-exist", quantity: 1 }], SEED_MENU), BusinessRuleError);
  });

  test("unavailable items cannot be ordered", () => {
    const menu = SEED_MENU.map((m) => (m.id === "m-naan" ? { ...m, available: false } : m));
    assert.throws(() => priceOrder([{ menuItemId: "m-naan", quantity: 1 }], menu), BusinessRuleError);
  });

  test("duplicate lines are merged, so the 20-item limit cannot be bypassed by splitting", () => {
    assert.throws(
      () => priceOrder([{ menuItemId: "m-naan", quantity: 15 }, { menuItemId: "m-naan", quantity: 15 }], SEED_MENU),
      BusinessRuleError,
    );
  });
});

describe("payment signature checks", () => {
  test("accepts a genuine Razorpay signature", () => {
    const sig = hmacSha256Hex("order_1|pay_1", env.razorpayKeySecret);
    assert.equal(verifyRazorpaySignature("order_1", "pay_1", sig), true);
  });

  test("rejects a forged or changed signature (fake 'paid' claims)", () => {
    assert.equal(verifyRazorpaySignature("order_1", "pay_1", "0".repeat(64)), false);
    const sig = hmacSha256Hex("order_1|pay_1", env.razorpayKeySecret);
    assert.equal(verifyRazorpaySignature("order_1", "pay_2", sig), false);
  });

  test("webhooks need the correct signature", () => {
    const body = '{"event":"payment.captured"}';
    const sig = hmacSha256Hex(body, env.razorpayWebhookSecret);
    assert.equal(verifyWebhookSignature(body, sig), true);
    assert.equal(verifyWebhookSignature(body + " ", sig), false);
    assert.equal(verifyWebhookSignature(body, null), false);
  });
});

describe("rate limiting and passwords", () => {
  test("blocks after the limit is reached", () => {
    const key = "test-key-" + Math.random();
    for (let i = 0; i < 3; i++) assert.equal(rateLimit(key, 3, 60_000).ok, true);
    assert.equal(rateLimit(key, 3, 60_000).ok, false);
  });

  test("passwords are stored as hashes and verified correctly", async () => {
    const hash = await hashPassword("correct-horse-battery");
    assert.notEqual(hash, "correct-horse-battery");
    assert.equal(await verifyPassword("correct-horse-battery", hash), true);
    assert.equal(await verifyPassword("wrong-password-here", hash), false);
  });
});

describe("admin session tokens", () => {
  test("a valid token is accepted and a tampered token is rejected", async () => {
    const { createAdminToken, verifyAdminToken } = await import("../lib/auth");
    const token = await createAdminToken("admin");
    assert.equal((await verifyAdminToken(token))?.sub, "admin");

    // Attacker edits the payload (e.g. changes the subject) without the secret.
    const [h, , s] = token.split(".");
    const forgedPayload = Buffer.from(JSON.stringify({ sub: "owner", role: "admin", exp: 9999999999 })).toString("base64url");
    assert.equal(await verifyAdminToken(`${h}.${forgedPayload}.${s}`), null);
    // Unsigned token (alg none) must be rejected.
    const none = Buffer.from(JSON.stringify({ alg: "none" })).toString("base64url") + "." + forgedPayload + ".";
    assert.equal(await verifyAdminToken(none), null);
    assert.equal(await verifyAdminToken(undefined), null);
  });
});

describe("phone number handling (regression)", () => {
  test("numbers that start with 91 or use +91 are accepted", () => {
    for (const phone of ["9123456780", "+919876543210", "91 98765 43210", "98765-43210"]) {
      assert.equal(checkoutSchema.safeParse({ ...validBody, customerPhone: phone }).success, true, phone);
    }
  });
});
