# Hardening & gap-closure pass — 2026-12-30

Follow-up to the 2026-12-22/26 audits. This pass closed the high-priority
security, admin-panel and customer-panel findings from the 2026-12-30 full
audit, deployed them, and recorded the remaining non-blocking items.

## Completed

### Security & Worker API

- Removed hard-coded, auto-recreated super-admin accounts. A fresh database can
  be bootstrapped explicitly with the optional `ADMIN_BOOTSTRAP_USERS` secret
  (JSON array of `{id,email,name}`); deleted accounts are never resurrected.
- Stripe webhook now fails closed: an unresolvable price or non-MYR charge marks
  the order `mismatch` for manual review instead of silently accepting it as
  paid.
- Refunds are protected by an atomic D1 claim (`refund_claims`, migration
  `013_refund_claims.sql`) and a Stripe `Idempotency-Key`.
- Added `/api/checkout` and `/api/inquiries` to the D1 rate-limit table;
  inquiries now have email validation and message/slug length caps.
- `/api/track` accepts only known funnel event names and daily keys expire
  after 90 days.
- Leads, dashboard stats, revenue series, and user updates are scoped by
  business unit. Missing/empty business values are no longer implicitly shared.
- Social publishing requires `settings.manage`; the deploy-hook URL is
  write-only and only a super admin can change it.
- Turnstile is required whenever a secret is configured (unless explicitly
  disabled with `TURNSTILE_REQUIRED=0`).
- Admin sessions have a 7-day absolute lifetime. Admin login-email changes are
  disabled without a re-verification flow.
- Fixed the broken `004_enterprise.sql` migration so a fresh D1 gets the
  `orders.discount_code` and `orders.consent_marketing` columns.

### Admin panel

- Aligned UI controls with API permissions for Orders, Users, Stock, Reports,
  Inquiries, Customers and Ecommerce.
- Ecommerce analytics shows a forbidden state instead of crashing; insights
  load real customer profiles and recent store orders, refresh/export work,
  conversion analysis uses the selected date range and real pageviews.
- Fixed login resend countdown and Turnstile re-initialisation.
- Orders CSV exports the real phone, no longer silently truncates at 1,000 rows
  or fails silently; all admin exports use safe formula-injection escaping.
- Lockout timestamps are parsed as UTC; refunded orders are read-only in the
  status dialog; admin session cache is revalidated on mount.
- Customers/Inquiries use a compact order payload instead of hydrating every
  order sub-record.
- Fixed stale `northstar-*` export filenames and review-moderation errors.

### Customer panel & public site

- Added `/travel/` (and `/en/travel/`, `/ms/travel/`) with navigation and
  sitemap entries; fixed corrupted Arabic service copy.
- Admin-created products without a static page use `/product/?slug=...`.
- Profile area now shows the customer's travel bookings and requests, plus
  links to store order history/tracking. Added `/api/profile/bookings` and
  `/api/profile/inquiries`.
- Non-online booking handoffs persist a server-side lead; quote form only shows
  success after the API saves and no longer double-writes inquiries.
- Profile photo replacement/removal works (`DELETE /api/profile/photo`);
  logged-out profile has a sign-in CTA; email field is read-only.
- Auth/password modals trap focus, close on Escape and reset on open.
- Privacy/terms updated for analytics/accounts/shipping/Stripe; cookie settings
  can be reopened from the footer; Ventures form requires explicit marketing
  opt-in.
- Added Malay chat UI/prompt and removed sitemap duplicates while adding the
  restaurant page.

## Deployment & verification (2026-12-30)

- D1 `013_refund_claims.sql` applied remotely; `refund_claims` confirmed.
- Worker `northstar-api` deployed; Pages `northstars-my` deployed.
- Verified live: `/travel/`, `/en/travel/`, `/ms/travel/`,
  `/product/?slug=soya-milk` return 200; unauthenticated profile APIs return
  401; unknown `/api/track` events are ignored; nonce-based CSP is active.
- `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm test` (223),
  `pnpm test:worker` (135) and `pnpm build` all pass.

### Verified personal recovery email (added after the initial pass)

- Admins can set a personal recovery email in **Profile**. The address is not
  trusted until the admin enters a 6-digit code sent to it
  (`POST /admin/auth/recovery-email/request` + `/verify`).
- Once verified, the login screen offers **Send the code to my recovery email**
  (`POST /admin/auth/request-otp` with `use_recovery: true`). Unknown accounts
  and accounts without a verified recovery email receive the same generic
  response, so the option does not reveal registered emails.
- Changing an admin alias from the Users page clears its verification state;
  the owner must verify it again.
- Migration `014_recovery_email.sql` adds `admin_users.alias_verified_at` and
  `admin_recovery_codes`.

## Manual / owner actions outstanding

- **Stripe 2FA backup code rotation** — the old plaintext file was deleted from
  the workspace, but the code must be regenerated in the Stripe Dashboard →
  Settings → Personal details → Two-step authentication and saved directly in a
  password manager. Do not paste it into chat or commit it to the repo.
- **Admin panel backup codes** — if any admin has not generated new 2FA backup
  codes since the 2026-12-26 pepper rotation, generate them from
  `/admin/profile/`.

## Residual (non-blocking) hardening backlog

1. **OTP pepper fail-closed** — if `AUTH_PEPPER` were ever removed, password
   reset/admin OTP digests fall back to plain SHA-256. Production has the
   secret set; make startup fail closed in a future change.
2. **OTP lockout DoS** — a known admin email can still be locked by repeated
   wrong OTP attempts; move to IP+email throttling/progressive delays.
3. **Client-declared conversions** — `generate_lead`/`sign_up` analytics events
   are still accepted from the browser; attribute them server-side.
4. **Upload re-encoding** — server validates magic bytes/size but does not
   re-encode images; metadata stripping relies on the browser canvas path.
5. **Client error-log spam** — `/api/event/js_error` is rate-limited but can
   still create noisy `error_log` rows.
6. **Authentication E2E** — real OTP login, refunds and customer-profile
   mutation journeys need browser tests against a preview environment.
7. **Performance** — home HTML remains heavy (12 font preloads and ~20 scripts
   on the ecommerce root); review font subsets/preloads.
8. **CSP deploy guard** — Pages must always be deployed from the repo root so
   `functions/_middleware.js` is included (CI/manual checklist).
