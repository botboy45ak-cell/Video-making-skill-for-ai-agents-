# Security Guide (plain language)

This demo is built to avoid the common mistakes that make AI-generated or beginner websites unsafe.
Each row lists an attack, how this project defends against it, and where to look in the code.
`npm test` runs automated checks for many of these.

| # | Attack a hacker would try | Defence in this project | Where |
|---|---|---|---|
| 1 | **Typing `/admin` in the URL** to open the owner panel | Every admin page AND every admin API checks a **signed session token** on the server. The URL does nothing on its own. | `lib/auth.ts`, `lib/guard.ts`, `app/admin/page.tsx` |
| 2 | **Editing a cookie** or forging a login token | Tokens are signed with a secret (`SESSION_SECRET`) using HMAC (JWT HS256). Any change breaks the signature. `alg: none` is refused. Test: `security.test.ts`. | `lib/auth.ts` |
| 3 | **Using DevTools to edit prices** or send `pricePaise: 1` | Prices are calculated on the **server** from the database. The schema is strict and rejects unknown fields. | `lib/pricing.ts`, `lib/validation.ts` |
| 4 | **Faking a "payment successful"** | A payment counts only after: (a) the gateway signature matches (HMAC with the secret key), (b) the gateway confirms the amount, and (c) the order ID matches the one we created. | `lib/payments.ts`, `app/api/payments/verify` |
| 5 | **Fake webhooks** claiming money was received | Webhooks are accepted only with a valid signature from the webhook secret, checked against the **raw** request body. | `app/api/payments/webhook` |
| 6 | **Paying twice / replaying** a successful payment | "Mark paid" is idempotent: a second call changes nothing. | `lib/orders.ts` (`markOrderPaid`) |
| 7 | **Guessing order numbers** to see other people's orders (IDOR) | Order IDs are random UUIDs AND a secret tracking token is required. Only a hash of the token is stored. | `lib/orders.ts`, `lib/security-crypto.ts` |
| 8 | **Cross-site request forgery** (a malicious site makes your browser place an order or change prices) | Cookies are `SameSite=Strict` and `HttpOnly`, and state-changing requests must come from our own Origin. | `lib/http.ts`, `lib/guard.ts` |
| 9 | **Brute-forcing the admin password** | bcrypt hashing (slow to crack), lockout for 15 minutes after 5 failures, generic error messages, and every attempt is logged. | `lib/auth.ts`, `lib/password.ts` |
| 10 | **Stealing the admin password from the database** | Only a bcrypt hash is stored. The password is never in the code. | `scripts/hash-password.ts` |
| 11 | **Flooding the server** (bots, scripts, cheap DoS) | Rate limits per IP: 120 requests/minute on the API, 10 orders/minute, 600/minute for webhooks. Requests over the limit get HTTP 429. | `proxy.ts`, `lib/rate-limit.ts` |
| 12 | **Script injection (XSS)** through the menu, name or address | React escapes all output. We never use `dangerouslySetInnerHTML`. Input is length-limited and validated. A Content-Security-Policy blocks inline attacker scripts from unknown sources. | `next.config.ts` |
| 13 | **Clickjacking** (your site hidden inside an invisible frame) | `X-Frame-Options: DENY` and `frame-ancestors 'none'`. | `next.config.ts` |
| 14 | **Huge payloads** to crash the server | Body size limits on every JSON route; webhook body limited to 64 KB. | `lib/http.ts` |
| 15 | **Seeing internal errors** | Errors return short, generic messages. No stack traces are sent to the browser. | all API routes |
| 16 | **Secrets leaking to the browser** | Secrets come only from server environment variables (`.env.local`, never committed). Only the public Razorpay key ID is sent to the browser. | `lib/env.ts`, `.gitignore` |
| 17 | **Sniffing traffic** on public Wi-Fi | HSTS (forces HTTPS), and cookies are `Secure` in production. | `next.config.ts`, `lib/auth.ts` |
| 18 | **Tracing customers via logs** | Tracking tokens are sent in a header, not the URL, so they do not appear in logs or browser history. | `components/OrderTracker.tsx` |
| 19 | **Using the middleware bypass** (CVE-2025-29927, a known Next.js flaw) | Uses Next.js 16.5.1 (patched). Also, middleware is never the only check: every admin route re-checks on the server. | `package.json`, `app/api/admin/**` |
| 20 | **Tampering with the audit trail** | Security events (logins, lockouts, blocked CSRF, tampered payments) are written to `data/audit.log`. | `lib/audit.ts` |

## Demo vs. real money

* `PAYMENT_MODE=demo` shows a fake Razorpay-style screen. No money moves. The fake-payment route
  (`/api/payments/demo/complete`) is **automatically disabled** when `PAYMENT_MODE=razorpay`.
* `PAYMENT_MODE=razorpay` uses the real Razorpay API and checkout. Add your real keys in `.env.local`
  (never in code). This path is written and reviewed, but it needs real keys to test end to end.

## Production checklist (what a professional adds before launch)

These need real accounts or services, so they are not fully built in the demo:

1. **Real DDoS protection:** put Cloudflare (or Vercel Firewall) in front of the site. A single server cannot absorb "lakhs of requests per second" on its own; the edge network does that.
2. **Shared rate limiting:** the demo keeps counters in memory. With several servers, use Redis (e.g. Upstash) so limits are shared.
3. **Real database:** replace the JSON file (`lib/db.ts`) with Postgres (Supabase/Neon) plus automatic backups.
4. **Two-factor login for admins** (authenticator app), and separate staff accounts with roles.
5. **Secrets management:** store keys in the hosting dashboard, rotate them, and never share them in chat.
6. **Webhook setup:** register the webhook URL and secret in the Razorpay dashboard.
7. **Dependency updates:** run `npm audit` regularly and keep Next.js updated.
8. **Penetration test** by a security professional before launch, and error monitoring (e.g. Sentry).
9. **Legal:** FSSAI licence, GST, and India's Digital Personal Data Protection Act 2023 (privacy policy, consent, data deletion requests). Have a lawyer review the policy pages.
10. **Backups and recovery plan**, tested at least once.
