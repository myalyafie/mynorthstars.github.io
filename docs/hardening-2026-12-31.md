# Full-system audit — fixes & gap closure · 2026-12-31

Follow-up to the 2026-12-30 hardening pass. A full audit of the public site,
customer panel, admin panel, Worker API and infrastructure was performed and
the findings were fixed. All checks pass: typecheck, lint, format:check,
`pnpm test` (224), `pnpm test:worker` (138) and `pnpm build`.

## P0 — revenue & trust

- **Stripe checkout names repaired.** The KV `config:price_map` `names` section
  was mojibake (double-encoded Arabic from the legacy PowerShell script) and was
  shown to customers as the Stripe line-item product name. Rebuilt from the
  Travel catalogue (`scripts/repair-price-map.mjs`), updated in KV and in
  `price_map.json`. `build-price-map.ps1` (broken: read the removed
  `index.html`) deleted.
- **Travel booking references are CSPRNG.** `makeReference` (travel-core) now
  uses `crypto.getRandomValues` — 8 symbols / 40 bits, `NS-YYMMDD-XXXXXXXX`
  (was a 3-char `Math.random()` suffix ≈ 15 bits, enumerable through
  `GET /api/order/:ref`). `/api/checkout` only accepts a client ref with the
  full CSPRNG suffix, otherwise mints a server ref (returned to the client and
  adopted for the order record/success screen).
- **GET rate limits added** for the public read endpoints that scan KV or act
  as order lookup oracles: `/api/order` 60/min, `/api/stats` 30/min,
  `/api/visitors` 30/min (opt-in `get: true` buckets in `RATE_LIMITS`).
- **Customer profile PII scoped.** `GET /api/admin/customers/profiles` now
  requires `reports.view` (the Insights screens that call it) instead of
  `orders.view`, is scoped by business unit (only customers with an order in
  the caller's unit) and writes a `view_customer_profiles` audit entry.

## P1 — admin / customer / SEO

- **Admin OTP lockout is per (account, IP)** — a wrong-code attacker only
  locks their own IP and can no longer lock a real admin out everywhere.
  Lockout/verify responses are generic (`invalid_otp` / the normal
  `Email sent` reply) so an account-locked 429 can no longer confirm that an
  email is a real admin account. The Users list aggregate joins the new
  composite keys.
- **Admin login** email input no longer renders as an error state (red
  border/icon) and the duplicated placeholder copy is fixed.
- **Booking lead guest count** now sends the party label (`guestLabel`)
  instead of the array index.
- **Customer password change revokes every other session** (the current
  session stays signed in); mirrors recover/reset.
- **Oversell visible**: when the webhook's guarded stock decrement fails the
  order is flagged `stockConflict` and an ops alert (email) is sent.
- **Store checkout requires Turnstile** (same fail-closed gate as travel) and
  a reusable `TurnstileWidget` was added to the travel booking wizard and the
  store cart — **the live travel `/api/checkout` already required Turnstile but
  the wizard never sent a token** (dynamic checkout silently fell back to
  WhatsApp). The widget supplies the token on the review step / cart.
- **SEO**: the root homepage (`/`, `/en/`, `/ms/`) is now a canonical entity —
  `RootCanonical` points canonical/og:url/hreflang at the root when the
  Cloudflare URL-rewrite serves the store at `/`; the three root URLs were
  added to `sitemap.xml`.
- **Arabic JSON-LD**: the 5 Arabic page wrappers (ecommerce, heritage,
  ventures, restaurant, group) now render `pageJsonLd` like EN/MS.
- **`.gitignore`** ignores `.env.production` / `.env.development`;
  `015_schema_drift.sql` adds the missing `error_log` table + 4 columns that
  existed only in `ensureSchema()`.
- **Public `GET /api/health`** endpoint for uptime monitors (no auth, no data).

## P2 — remaining items fixed

- **Email→order KV index** written by the webhook; `/api/profile/bookings`
  reads the index first (legacy orders get a one-time backfill scan).
- **Package prices editor**: can add a row for a package missing from the KV
  map, and edits the Stripe display names (GET/PUT `/api/admin/package-prices`
  now carry `names`); quote-only services are excluded.
- **Order tracking links/QR prefer the Stripe session id** (the customer's
  email is no longer embedded in shared URLs); account-page order links follow
  the same rule (`stripe_session_id` added to the account orders payload).
- **Indexes** added for `lower(customer_email)` on orders (magic-link paths)
  and `stock_reservations(order_ref)`; migrations `016_indexes.sql`.
- **Cron** purges customer sessions, old password resets and released/expired
  stock holds.
- **Stats scoping** for missing-business records now matches the orders list
  (never implicitly shared) in `/api/admin/stats` and `/stats/revenue`.
- **Audit entry** for `POST /api/admin/settings/test-deploy`.
- **i18n**: shop category facets translated (food/heritage); the medical
  eyebrow "ماليزيا" is translated; EN/MS dictionary keys added for the
  Turnstile errors.
- **`_headers`**: `/travel/*` immutable rule scoped to `*.jpg` (it used to
  match the `/travel/` HTML page); dead `/en/*,/ms/*` HTML rule removed (HTML
  caching lives in `functions/_middleware.js`).
- **Docs updated**: email migration marked complete, architecture table names
  corrected (audit_logs, stock_adjustments…), USED_SERVICES pixel status,
  PENDING static EN/MS item marked done, agent.md mailbox note.

## Residual / owner actions

- **Rotate credentials** — the audit found a live Stripe secret key in a Temp
  folder and the Cloudflare Global API Key used for deploys. Move to scoped
  Cloudflare API tokens + a password manager, delete the Temp copy, and rotate
  the Global API Key afterwards. (Owner action; see `agent.md` credentials table.)
- **Real grocery/restaurant addresses** — `data/businessLocations.ts` holds
  placeholder Kuala-Lumpur coordinates; owner to supply real addresses.
- **Stripe-dashboard refunds** still do not propagate (`charge.refunded` not
  handled) — refund through `/admin/orders`; an ops policy note is enough until
  a payment-intent index is added.
- **OTP pepper fail-closed** (`AUTH_PEPPER` / `OTP_SECRET` unset → plain
  SHA-256 fallback) — production has the secrets set; a startup guard is
  future work.
- **Homepage weight** (12 font preloads, ~20 scripts) — unchanged.
- Older PENDING owner-blocked items stand (MOTAC licence, real photos, etc.).
