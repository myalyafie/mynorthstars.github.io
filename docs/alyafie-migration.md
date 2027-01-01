# Migration to full Alyafie branding (email + Stripe)

> **Cloudflare resource-name cleanup (deferred 2027-01-01 to the Stripe cutover):**
> Cloudflare login is now `cloudflare@alyafie.my`, account name is **Alyafie Group**,
> KV namespaces are `alyafie-orders` / `alyafie-orders-preview`. Still on the old
> `northstar*` names (keep for now): Worker `northstar-api` (+ `northstar-api-preview`,
> `northstar-api-tail`, `northstars-preview`), Pages project `northstars-my`,
> D1 `northstar-admin`, R2 `northstar-media`, workers.dev subdomain `northstars-my`.
> Renaming requires recreating those resources (Worker secrets cannot be copied via
> API, R2 needs object migration, Pages custom domains must be re-attached).

Current state (2026-12-31):

- **Two separate projects:**
  - **Alyafie Group** — this repository (`myalyafie/nextjs-web-app.github.io`), deployed on Cloudflare at `https://alyafie.my` (+ `*.alyafie.my`). Cloudflare manages `alyafie.my` only.
  - **NorthStar Travel** — separate static site at `https://github.com/northstar20251/travel`, served via GitHub Pages + Namecheap DNS at `https://northstars.my` (removed from Cloudflare; never Alyafie-branded).
- Travel business brand on Alyafie domains: **Alyafie Travel** (formerly NorthStar Travel)
- Email mailboxes: **`@alyafie.my` (Zoho) — migrated 2026-12-31** (shared `info@`/`sales@`/`contact@`, plus `group@`)
- Payments: still the shared Stripe account **NORTH STAR SERVICES** — the dedicated
  Alyafie Group account is the remaining step below

## 1. `@alyafie.my` email addresses — ✅ completed 2026-12-31

The switch checklist below is kept as the historical record. The website and
Worker defaults are now `alyafie.my` (`NEXT_PUBLIC_EMAIL_DOMAIN` /
`EMAIL_DOMAIN`).

### What is already centralized

- Website: `packages/branding/src/index.ts` derives every `EMAILS` address and
  `GROUP_EMAIL` from `NEXT_PUBLIC_EMAIL_DOMAIN` (default `northstars.my`).
- Worker: `workers/api/src/shared.mjs` derives all sender/recipient addresses
  from `EMAIL_DOMAIN` (`workers/api/wrangler.toml` `[vars]`, default
  `northstars.my`).

### Switch checklist

1. Create the same mailbox matrix under `alyafie.my` in Zoho:
   `group@`, `contact@`, `t.info@`, `t.sales@`, `t.contact@`, `m.info@`,
   `m.sales@`, `m.contact@`, `e.info@`, `e.sales@`, `e.contact@`, `v.info@`,
   `v.sales@`, `v.contact@`.
2. Website build: set `NEXT_PUBLIC_EMAIL_DOMAIN=alyafie.my` in the build
   environment (or `.env.production`), rebuild and deploy Pages.
3. Worker: change `EMAIL_DOMAIN` to `"alyafie.my"` in `workers/api/wrangler.toml`
   `[vars]`; add the new `@alyafie.my` addresses to
   `allowed_destination_addresses` (Cloudflare Email Service only delivers to
   verified destinations); redeploy the Worker.
4. Verify the addresses in Cloudflare Email Service → Destination addresses.
5. Update existing report recipients in D1:
   ```sql
   UPDATE report_recipients
   SET email = replace(email, '@northstars.my', '@alyafie.my')
   WHERE email LIKE '%@northstars.my';
   ```
   (Super admins can also update them in `/admin/` after the deploy.)
6. Update hard-coded copy that is not yet derived from `EMAILS` (chatbot
   prompt/FAQ/knowledge vault strings). Search with:
   `rg -l "@northstars\.my" apps packages workers`
   Keep `@northstars.my` in **historical records** and the old Zoho mailboxes
   during the overlap period.
7. Keep both domains receiving mail during transition, then route all new
   outbound mail and site contact links to `@alyafie.my`.

## 2. Dedicated Alyafie Group Stripe account

Stripe is already provider-agnostic in the Worker:

1. Create the **Alyafie Group** Stripe account and get its live secret key.
2. Set the KV key in `northstar-orders`:
   `config:stripe_key_group` = the new secret key.
3. In the new Stripe account, add a webhook endpoint
   `https://alyafie.my/api/stripe-webhook` and store the signing secret as
   `config:stripe_webhook_secret_group`.
4. The Worker checks, in order:
   - `config:stripe_key_<business>` (travel/ecommerce override)
   - `config:stripe_key_group` (dedicated Alyafie Group account)
   - `config:stripe_key` / `STRIPE_KEY` (legacy shared key)
   and accepts the legacy webhook secret plus every
   `config:stripe_webhook_secret_*`, so both accounts can coexist during the
   switch.
5. Recreate Payment Links under the new account and update `PAYMENT_LINKS` in
   `apps/web/src/catalogue/index.ts` (or keep dynamic Checkout only).
6. Remove the old `STRIPE_KEY` secret / `config:stripe_key` once no longer needed.

No Worker redeploy is required to switch Stripe accounts (KV change only).
