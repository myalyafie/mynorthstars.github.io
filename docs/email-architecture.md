# Email architecture – Alyafie Group

Alyafie Group is one company, so every business shares the same general
inboxes: `info@alyafie.my`, `sales@alyafie.my` and `contact@alyafie.my`.
`group@alyafie.my` is the parent inbox for shared/company mail and automated
reports.

## The matrix

| Business            | info                   | sales                  | contact                  |
| ------------------- | ---------------------- | ---------------------- | ------------------------ |
| Alyafie Group    | `group@alyafie.my`  | `group@alyafie.my`  | `contact@alyafie.my`  |
| Alyafie Travel    | `info@alyafie.my` | `sales@alyafie.my` | `contact@alyafie.my` |
| Al-Gharamah Medical Tourism | `info@alyafie.my` | `sales@alyafie.my` | `contact@alyafie.my` |
| Alyafie eCommerce | `info@alyafie.my` | `sales@alyafie.my` | `contact@alyafie.my` |
| Alyafie Ventures  | `info@alyafie.my` | `sales@alyafie.my` | `contact@alyafie.my` |

The per-business prefixed boxes (`t.`, `m.`, `e.`, `v.` × `info`, `sales`,
`contact`) are retired. All businesses share `info@`, `sales@` and `contact@`.

## Where it lives in the repo

- **Website:** `packages/branding/src/index.ts` → `EMAILS`, `GROUP_EMAIL`,
  `emailFor()`. Every page imports from there; never hardcode an address.
  The domain comes from `NEXT_PUBLIC_EMAIL_DOMAIN` (default `alyafie.my`).
- **Worker:** `workers/api/src/shared.mjs` → `BUSINESS_EMAILS`,
  `businessEmailFor()`, `senderFor()` (mirrors the branding matrix). The
  domain comes from `EMAIL_DOMAIN` (`workers/api/wrangler.toml` `[vars]`).
- **Migration:** switching to `@alyafie.my` is documented in
  [`alyafie-migration.md`](./alyafie-migration.md).
- **Cloudflare send binding:** `workers/api/wrangler.toml` →
  `allowed_destination_addresses`.

## Who receives what

| Mail                               | Recipient                                     | Sender                |
| ---------------------------------- | --------------------------------------------- | --------------------- |
| Travel quote-form lead             | `sales@`                                    | `sales@`            |
| eCommerce stock alert              | `sales@`                                    | `sales@`            |
| Ventures / eCommerce inquiry reply | selected business (default Travel)            | `contact@` |
| Booking receipt re-send            | customer                                      | `info@`             |
| Daily operations report            | `group@`                                      | `group@`              |
| Analytics report – Alyafie Group   | `report_recipients` (group) · default `group@` | `Alyafie Group <group@>` |
| Analytics report – business        | `report_recipients` (travel/ecommerce/ventures/medical) · default `<business>@` | `<business name> <info@>` |
| Admin OTP                          | admin user                                    | `EMAIL_FROM`          |

Report recipients are managed by super admins in **Admin → Analytics → Daily
report recipients** (`GET/PUT /api/admin/report-recipients`). Business reports
only include that business's pages and activity; the group report keeps the
full group-wide data. Each group's email uses the group's own display name as
sender (Alyafie Group, Alyafie Travel, Alyafie eCommerce, Alyafie Ventures,
Al-Gharamah Medical Tourism).

## Cloudflare setup (owner action, one time)

The repo config is ready, but Cloudflare cannot be changed from the codebase:

1. **Verify every destination address** in Email Routing → Destination
   addresses. On the Workers free plan, mail only reaches verified addresses.
   Active destinations (2026-12-31): `group@`, `contact@`, `info@`, `sales@`,
   `travel@`, `ecommerce@`, `ventures@` — all on `@alyafie.my`.
2. **Brevo (transactional sending)** — the Worker uses the Brevo HTTP API for
   customer-facing mail (via `BREVO_API_KEY` + `BREVO_SENDER_EMAIL`). Domain
   `alyafie.my` is authenticated in Brevo: `brevo-code` TXT, DKIM CNAMEs
   `brevo1._domainkey` / `brevo2._domainkey`, and branded CNAMEs `brevo`,
   `r.brevo`, `img.brevo`. Active sender: `brevo@alyafie.my`.
3. **Cloudflare Email Sending** — per-business `send_email` binding remains,
   but no `cf-bounce` sending domain is configured on `alyafie.my` yet; sends
   fall back to Brevo/Resend.
4. **Deploy the Worker** with `wrangler deploy` from `workers/api/` after
   changes. Worker secrets required: `BREVO_API_KEY`, `BREVO_SENDER_EMAIL`,
   `OTP_SECRET`, `EMAIL_FROM`.
5. Optional: per-business sender overrides via
   `wrangler secret put EMAIL_FROM_TRAVEL` (same for `_ECOMMERCE`, `_VENTURES`).
   Without them the Worker uses `<Business> <info@alyafie.my>`.

`allowed_destination_addresses` is an allowlist, not a routing table: it only
caps what the Worker may send to. Actual delivery and staff visibility are
controlled by Zoho group membership.

## Authentication (Cloudflare DNS)

- **SPF:** `v=spf1 include:zohomail.com ~all` (Zoho only; add
  `include:_spf.mx.cloudflare.net` / Brevo include once those sending paths
  are enabled).
- **DKIM:** Zoho (`alyafie._domainkey`), Brevo (`brevo1._domainkey`,
  `brevo2._domainkey`). Resend/Cloudflare sending domains are not configured
  on `@alyafie.my` yet.
- **DMARC:** `v=DMARC1; p=none; rua=mailto:group@alyafie.my; ruf=mailto:maryam@alyafie.my; sp=none; adkim=r; aspf=r; pct=100`.
  Aggregate reports land in `group@`. Tighten to `p=quarantine`/`p=reject` once
  outbound sending is verified.
- **Brevo domain authentication:** `brevo-code` TXT on root, DKIM CNAMEs
  `brevo1`/`brevo2`, branded CNAMEs `brevo`, `r.brevo`, `img.brevo` (all
  proxied = off).

## Zoho setup

- `alyafie.my` is on Zoho Mail: MX `mx.zoho.com` (10), `mx2.zoho.com` (20),
  `mx3.zoho.com` (50); Zoho DKIM (`alyafie._domainkey`); Zoho domain
  verification TXT.
- Shared mailboxes/aliases: `group@`, `info@`, `sales@`, `contact@` plus
  `travel@`, `ecommerce@`, `ventures@` report recipients.
- Add `medical@alyafie.my` later (re-add as Cloudflare destination + medical
  report recipient once the mailbox exists).

## Automated replies

Two different flows:

- **Website inquiry** – `POST /api/lead` stores the lead, notifies `sales@`
  and sends the customer a one-time bilingual acknowledgement through Resend
  (the Cloudflare binding only reaches verified destinations, not arbitrary
  customer addresses). It is deduplicated per address per day
  (`ack:<email>:<date>` in KV) and can be switched off with KV
  `config:lead_ack_enabled = 0`. The message comes from `info@` with
  `Reply-To: sales@`.
- **Inbound email** – mail arrives at Zoho (MX), so the Worker cannot read it.
  Configure auto-reply in Zoho per group/mailbox instead:
  - enable the vacation/auto-reply rule only on the group mailbox,
  - at most one reply per sender per day,
  - never reply to bulk/mailing-list mail (loop risk),
  - keep a human SLA of 24 hours and route by business group.

### Aliases vs groups

- A **Zoho alias** delivers to ONE mailbox and does not count toward the
  5-user Forever Free limit (up to 30 addresses per mailbox).
- A **Zoho group** delivers to MANY members – use groups for team addresses so
  each business stays isolated.
- Alyafie Group is one company now, so no per-business prefixes are used:
  `info@`, `sales@` and `contact@` are shared by every business.
- `contact@alyafie.my` is the shared contact inbox (Alyafie Contact) for every
  business. It receives mail through Zoho and is a verified Cloudflare
  destination address.

## Rollout checklist

- [x] Zoho: `info@`, `sales@`, `contact@` and `group@` exist and receive mail.
- [x] Cloudflare: destination addresses verified and Worker redeployed.
- [x] Website: deployed with `@alyafie.my` general addresses.
- [ ] Brevo: activate SMTP account (support request) — domain authenticated,
      sender `brevo@alyafie.my` active, IPs authorized.
- [ ] Send one test message and confirm delivery.
