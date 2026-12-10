# Spice Garden: Restaurant Website Demo

A full-stack restaurant website (Next.js + TypeScript) with:

* Public menu, cart and checkout (cash on delivery, or online payment)
* Order tracking for customers
* Staff admin panel: manage orders (status changes) and menu (prices, availability, new dishes)
* Payments: demo Razorpay-style screen, or real Razorpay (set `PAYMENT_MODE=razorpay`)
* Security protections built in from the start. See **[SECURITY.md](SECURITY.md)**.

## Run it locally

```bash
cd restaurant
npm install
cp .env.example .env.local      # then fill in the values (see below)
npm run hash-password -- "a-strong-password-12+"   # paste the printed line into .env.local
npm run dev                     # open http://localhost:3000
npm test                        # automated security tests
```

Generate `SESSION_SECRET` with:
`node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`

Admin login: http://localhost:3000/admin (username from `ADMIN_USERNAME`).

## Customise

* Restaurant name, phone, hours, delivery fee and tax: `lib/site.ts`
* Starting menu: `lib/menu-seed.ts` (later edits happen in the admin panel)

## Project layout

```
app/            pages (customer + admin) and API routes
components/     interface pieces (cart, checkout, dashboard, payment)
lib/            security, pricing, payments, database, validation
proxy.ts        rate limiting + admin redirect (defence in depth)
tests/          automated security tests
SECURITY.md     plain-language explanation of every protection
```
