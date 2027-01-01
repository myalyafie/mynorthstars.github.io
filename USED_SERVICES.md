# USED_SERVICES.md – Every service this project depends on

> Keep this list current whenever a service is added or removed.
> **Never write secrets here** – only *where* they are stored.
> For AI assistants: this file + `agent.md` + `PENDING.md` are the project memory.

Last updated: 2026-12-27

---

## Core infrastructure

| Service | What it does | Credentials stored in | Status | Cost |
| --- | --- | --- | --- | --- |
| **GitHub** (`myalyafie/nextjs-web-app.github.io`) | Code repository | Windows Credential Manager `git:https://github.com` | ✅ Active | Free |
| **Cloudflare** (account **Alyafie Group**, login `cloudflare@alyafie.my`) | DNS for **alyafie.my** only (canonical site `alyafie.my`; aliases `medical|ventures|venture|ecommerce.alyafie.my`; `northstars.my` moved to GitHub Pages + Namecheap DNS and is no longer in Cloudflare), proxy/CDN, security headers, URL rewrites, **Pages** (`northstars-my` – Next.js site on `alyafie.my`), **Workers** (`northstar-api`: orders, leads, tracking, reports, admin, staff chat/calls), **Workers KV** (`northstar-orders`), **D1** (`northstar-admin`), **Cron Trigger** (`0 13 * * *` = 21:00 MYT daily report), **Realtime TURN** (staff calls), workers.dev subdomain `northstars-my` | Windows Credential Manager `git:https://api.cloudflare.com` (email + Global API Key) | ✅ Active | Free tier |
| **Namecheap** | Domain registrar for northstars.my and alyafie.my | Owner's account | ✅ Active | Yearly domain fee |
| **Zoho Mail** | Email hosting/receiving for @alyafie.my (MX, SPF, DKIM; DMARC `p=none` in Cloudflare DNS) – per-business mailboxes documented in `docs/email-architecture.md`; all businesses share `contact@alyafie.my` | Owner's account | ✅ Active | Free plan |

## Payments

| Service | What it does | Credentials stored in | Status | Cost |
| --- | --- | --- | --- | --- |
| **Stripe** (NORTH STAR SERVICES, Malaysia, MYR) | Card + FPX payments, Payment Links per package, Checkout Sessions, webhook → Worker | `C:\Users\fucha\AppData\Local\Temp\opencode\stripe.key` (LIVE secret key) | ✅ Active | Per-transaction fee |
| **Maybank** | Bank account for payouts and manual transfers | Owner's records | ✅ Active | – |

## Messaging & notifications

| Service | What it does | Credentials stored in | Status | Cost |
| --- | --- | --- | --- | --- |
| **Resend** (resend.com) | Transactional email fallback: OTP delivery and business mail (see `docs/email-architecture.md`). Domain `@alyafie.my` not verified yet. | Windows Credential Manager `resend_api` + KV `config:resend_key` | ⚠️ Key set, domain pending | Free tier 3,000/month |
| **Brevo** (brevo.com) | Transactional email via HTTP API for customer acknowledgements + password-reset OTPs. Domain `alyafie.my` authenticated (Brevo code, DKIM 1/2, branded CNAMEs); sender `brevo@alyafie.my`. | Windows Credential Manager `brevo_api` (API key) + `brevo_smtp` (SMTP key); Worker secrets `BREVO_API_KEY`, `BREVO_SENDER_EMAIL` | ⚠️ Account awaiting Brevo activation ("SMTP account is not yet activated") | Free tier 300/day |
| **CallMeBot** | Personal WhatsApp gateway for the daily report (no Meta approval needed) | KV `config:callmebot_key` (pending) | ⏳ Pending key | Free |
| **WhatsApp Cloud API** (Meta) | Official WhatsApp sending from the business number (reports + future customer notifications) | KV `config:whatsapp_token`, `config:phone_number_id`, `config:admin_phone`, `config:whatsapp_template` (pending) | ⏳ Pending credentials | Free tier |
| **WhatsApp Business** (+60 11-5782 9925) | Main customer conversation channel, shown on the website | Owner's device | ✅ Active | Free |

## Website dependencies (loaded at runtime)

| Service | What it does | Status |
| --- | --- | --- |
| **Google Fonts** (Sora, Manrope site-wide; Cairo, Tajawal as Arabic fallback) | Typography, self-hosted at build via `next/font` | ✅ Used |
| **unpkg / Lucide icons** (v0.469.0) | Icon set | ✅ Used |
| **Tailwind CSS** (precompiled locally) | Styling – no CDN at runtime | ✅ Local file |

## Marketing & growth (pending / planned)

| Service | What it does | Credentials stored in | Status |
| --- | --- | --- | --- |
| **Google Business Profile** | Maps listing + reviews | Owner's Google account | ⏳ To create |
| **Meta Pixel / Google Tag** | Ad tracking + retargeting | Implemented (GA4 + Meta Pixel loaded from `/api/site-config`; IDs set in Site settings) | ⏳ IDs pending |
| **Instagram** (@northstar1_travel) | Social presence | Owner's account | ✅ Active |
| **Booking.com / Klook / Agoda affiliates** | Commission links on `/travel-guide/` | Not yet registered | ⏳ Pending IDs |

## Internal tooling (no account needed)

| Tool | Purpose |
| --- | --- |
| `create-stripe-links.ps1` + `stripe-packages.json` | Creates Stripe Product/Price/Payment Link for each package |
| Next.js admin (`apps/web/src/app/admin/`) + `/api/admin/*` | Internal dashboard (orders, customers, reports, stock, users, audit, sessions, staff chat, inquiries, settings) |
| `PENDING.md`, `agent.md`, `docs/` | Project memory and business documentation |

---

## Quick reference – where each credential lives

```
GitHub         Windows Credential Manager   git:https://github.com
Cloudflare     Windows Credential Manager   git:https://api.cloudflare.com
Stripe         C:\Users\...\Temp\opencode\stripe.key
Resend         Windows Credential Manager   resend_api  (+ KV config:resend_key)
Admin token    KV config:admin_token        (legacy token, deprecated)
CallMeBot      KV config:callmebot_key      (pending)
WhatsApp API   KV config:whatsapp_token ... (pending)
TURN           Worker secrets TURN_KEY_ID, TURN_KEY_API_TOKEN
```
