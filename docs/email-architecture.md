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

1. **Verify every destination address** in Email Service → Destination
   addresses. On the Workers free plan, mail is only delivered to verified
   addresses. Verify at least `group@`, and the `t.`/`e.`/`v.` `info`/`sales`/
   `contact` addresses you want the Worker to be able to reach.
2. **Enable the sending subdomain** (`northstars.my`) under Email Sending. This
   creates the `cf-bounce` MX, SPF and DKIM records. Without it, sends are
   accepted by the API and then bounce.
3. **Merge Cloudflare into the root SPF**:
   `v=spf1 include:zohomail.com include:_spf.mx.cloudflare.net ~all`
   (keep the Zoho include – it authorizes inbound/outbound Zoho mail).
4. **Deploy the Worker binding** with `wrangler deploy` from `workers/api/`
   after the addresses are verified.
5. Optional: set per-business sender overrides with
   `wrangler secret put EMAIL_FROM_TRAVEL` (same for `_ECOMMERCE`, `_VENTURES`).
   Without them the Worker uses `<Business> <t.info@…>`.

`allowed_destination_addresses` is an allowlist, not a routing table: it only
caps what the Worker may send to. Actual delivery and staff visibility are
controlled by Zoho group membership.

## Authentication (Cloudflare DNS)

- **SPF:** `v=spf1 include:zohomail.com include:_spf.mx.cloudflare.net ~all`
  (Zoho for mailbox mail, Cloudflare for Email Sending).
- **DKIM:** Zoho (`northstars._domainkey`), Resend (`resend._domainkey`) and
  Cloudflare Email Sending (`cf-bounce._domainkey`).
- **DMARC:** `v=DMARC1; p=reject; sp=reject; rua=mailto:group@northstars.my; adkim=r; aspf=r; pct=100`.
  Aggregate reports land in `group@`. If a legitimate sender is ever rejected,
  relax the policy temporarily and check the reports first.
- **Bounce return path:** `cf-bounce.northstars.my` (MX/SPF/DKIM managed by
  Cloudflare Email Service).

## Zoho setup (per business)

- Create/keep a group for each business and add only that business's admins and
  staff.
- Add the prefixed mailboxes (`t.`, `e.`, `v.` × `info`, `sales`, `contact`) as
  members/aliases of the right group.
- Two super admins (Maryam, Yusof) may belong to all groups; everyone else
  belongs to one business group only.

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
- Never host `t.`/`e.`/`v.` addresses as aliases on one shared mailbox: that
  would merge the businesses' mail.
- `contact@alyafie.my` is the shared contact inbox (Alyafie Contact) for every business. It
  receives mail through Zoho and is registered as a Cloudflare destination
  address; the owner must click its verification email before automated
  Cloudflare sending can reach it. It is in the send allowlist.

## Rollout checklist

- [ ] Zoho: `info@`, `sales@`, `contact@` and `group@` exist and receive mail.
- [ ] Cloudflare: destination addresses verified and Worker redeployed.
- [ ] Website: deployed with the per-business addresses (this change).
- [ ] Send one test message per business and confirm only that group receives it.
