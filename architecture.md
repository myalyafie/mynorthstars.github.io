# Alyafie Group — System Architecture

> Single-page guide to how the whole platform fits together (public website, admin
> console, API Worker, data stores and integrations). Companion references:
> `agent.md` (working rules for contributors), `docs/api-map.md` (every route),
> `docs/access-control.md` (RBAC), `KHADEM_ZURBIAN_CHATBOT.md` (assistant),
> `docs/knowledge/website.md` (generated chatbot knowledge snapshot).

> **Scope:** This document describes the **Alyafie Group** platform — GitHub repo
> `myalyafie/nextjs-web-app.github.io` (local folder
> `C:\Users\fucha\Desktop\Maryam\Alyafie_Web_App`), hosted on **Cloudflare** at
> `alyafie.my` (+ `*.alyafie.my`). Cloudflare manages `alyafie.my` only.
>
> **Separate project — NorthStar Travel:** GitHub `northstar20251/travel` (local folder
> `C:\Users\fucha\Desktop\Maryam\NorthStars_Website`), a standalone static site served
> via **GitHub Pages + Namecheap DNS** at `northstars.my` (`tour.northstars.my` alias).
> It is not in Cloudflare, is not part of Alyafie, and must never receive Alyafie
> branding. It is maintained separately from this repository.
>
> **Current identity settings:** Alyafie email mailboxes are on `@alyafie.my` (Zoho) —
> the email migration completed 2026-12-31. Payments still use the shared
> **NORTH STAR SERVICES** Stripe account; the switch to a dedicated **Alyafie Group**
> Stripe account is prepared in the code/KV config and documented in
> `docs/alyafie-migration.md`.

## 1. At a glance

Alyafie Group (formerly "NorthStars by Alyafie Group") runs one monorepo that ships:

- a **Next.js static-export website** deployed on **Cloudflare Pages** (`northstars-my`),
- an **API + automation Worker** (`northstar-api`) deployed on **Cloudflare Workers**,
- a **static admin console** served from the same Pages site under `/admin/`,
- an **AI assistant** ("خادم زربيان" / Khadem Zurbian) plus an on-device Qwen3.5 4B
  assistant and a social-media coordinator for admins.

```
                         ┌──────────────────────────────────────────────┐
  visitors / staff ────► │ Cloudflare Pages  (static Next.js export)    │
                         │  alyafie.my, *.alyafie.my                     │
                         │  functions/_middleware.js  (nonce CSP)        │
                         └──────────────┬───────────────────────────────┘
                                        │ fetch /api/*  (same origin)
                                        ▼
                         ┌──────────────────────────────────────────────┐
                         │ Cloudflare Worker  `northstar-api`            │
                         │  worker.mjs    routes, auth, business logic  │
                         │  schema.mjs    D1 schema (ensureSchema)       │
                         │  brevo-otp.mjs, heritageSeed.mjs               │
                         └───┬────────┬─────────┬──────────┬────────────┘
                             │        │         │          │
                        D1 (northstar-admin)  KV      R2       Bindings
                        orders/users/stock/   ORDERS  northstar- AI (Workers AI)
                        analytics/reviews/    config  media      EMAIL (send_email)
                        social_posts/audit    cache            Stripe API, Resend/Brevo,
                                                              social publisher API
```

## 2. Repository layout

```
apps/
  web/                      Next.js 16 app (static export → out/)
    src/app/                public routes + /admin/* console + /(ar|en|ms) locale roots
    src/components/         UI: travel, corporate, admin, chin-chao (chat), customer
    src/experiences/        page-level experiences (travel, medical, ecommerce, group, …)
    src/catalogue/          Travel booking catalogue (packages + services, single source)
    src/data/               catalogues & AI data: packages, storeProducts, medicalCatalogue,
                            heritageCatalogue, knowledgeVault, chatFaq, chatIntents,
                            socialAssistant, navigationTargets, company, …
    src/content/travel/     content hub (destinations, cities, places, hotels, offers, articles)
    src/booking/            booking wizard state machine (wizard.ts) + use-booking hook
    src/lib/                helpers (analytics, live-prices, insights, customer-api, site-admin)
    src/workers/            Web Worker running local WebGPU models (Qwen3.5)
    public/                 static assets (brand/, payments/, product media, staff manifest, …)
packages/
  branding/                 GROUP + BUSINESSES definitions (names, emails, icons)
  i18n/                     Arabic-source dictionaries (en.json, ms.json) + translate()
  travel-core/              pricing, currency, payment links, quote maths
  ui/                       shared UI primitives
  config/                   eslint / prettier presets
workers/api/
  src/worker.mjs            the Cloudflare Worker (routes + integrations)
  src/schema.mjs            D1 schema (tables + indexes)
  src/brevo-otp.mjs         Brevo OTP email helper
  src/heritageSeed.mjs      heritage store seed
  migrations/               SQL migrations (numbered; mirror schema.mjs)
  test/                     node:test worker tests with mocked bindings
functions/_middleware.js    Cloudflare Pages middleware (CSP nonce + caching)
scripts/                    build helpers (sitemap, catalogue generators, RSC fixups)
e2e/                        Playwright suites (desktop + opt-in heavy/Stripe)
docs/                       architecture & audit documents (see §11)
```

## 3. Frontend (apps/web)

- **Rendering**: Next.js App Router with `output: 'export'` → static HTML/JS in `apps/web/out/`,
  deployed to Pages project `northstars-my`. Three locale trees: Arabic default `/`,
  English `/en/*`, Malay `/ms/*`.
- **i18n**: Arabic source strings are dictionary keys; `translate(source, locale)` reads
  `packages/i18n/dictionaries/{en,ms}.json` (falls back to the Arabic source when missing).
  Add new UI strings as Arabic keys + translations.
- **Brand / navigation**: `@northstars/branding` defines the group (`Alyafie Group`) and its
  four businesses (Alyafie Travel, Al-Gharamah Medical Tourism, Alyafie eCommerce,
  Alyafie Ventures & Second Home) + mailboxes. Navigation sources live in `data/navigationTargets.ts`.
- **Data-driven pages**: catalogue data is static TypeScript (`src/catalogue`, `src/data`)
  and generated content (`src/content/travel`). `scripts/sync-sitemap.mjs` updates the sitemap.
- **Booking wizard**: `booking/wizard.ts` (pure state machine + quote maths using `@northstars/travel-core`)
  + `booking/use-booking.ts` (React state, URL sync, checkout handoff). It supports fixed
  Stripe Payment Links and dynamic `POST /api/checkout`. The quote total and deposit come
  from the **live price map** overlay (see §6).
- **Live prices**: `lib/live-prices.ts` fetches `GET /api/packages/prices` and overlays the
  admin-edited KV price map onto package cards, the wizard, and second-home cards so price
  changes apply without a rebuild.
- **Admin console** (`/admin/*`): static pages rendered in the browser; authenticated via
  the Worker (`adminFetch`, HttpOnly session cookie, Bearer fallback). `AdminShell` provides
  the grouped sidebar, permissions-based visibility (`can(user, permission)`), language and
  theme toggles.
- **Chatbot UI**: `components/chin-chao/chin-chao-chat.tsx` — client-side FAQ matcher →
  knowledge retrieval → `POST /api/chin-chao` (Workers AI). Admin pages also run local
  WebGPU models (`src/workers/chinChao.worker.ts`) for the management assistant and the
  social media coordinator.
- **Public share/price display**: `displayPrice()` converts MYR to display currencies; Stripe
  always charges MYR.

## 4. Backend (Cloudflare Worker `northstar-api`)

A single ES-module Worker (`workers/api/src/worker.mjs`) with a small module graph
(`schema.mjs`, `brevo-otp.mjs`, `heritageSeed.mjs`). All `/api/*` traffic on every domain
in `wrangler.toml` reaches it; the Pages site owns everything else.

**Bindings** (from `wrangler.toml`):
| Binding | Resource | Use |
| --- | --- | --- |
| `ADMIN_DB` | D1 `northstar-admin` | users, sessions, orders, products, stock, content, reviews, analytics, social posts, audit… |
| `ORDERS` | KV | config flags (`config:*`), counters, legacy records, caches |
| `STORE_MEDIA` | R2 `northstar-media` | product photos, content images |
| `AI` | Workers AI | `POST /api/chin-chao` |
| `EMAIL` | Cloudflare Send Email | outbound transactional mail (verified addresses) |
| secrets | `wrangler secret` | Stripe keys, Resend, Brevo, OTP secret, analytics token, TURN, etc. |

**Request pipeline** (in `worker.mjs` `fetch`):
1. CORS/security headers (allowlisted origins, `Vary: Origin`), request-id (`X-Request-Id`).
2. Rate limiting per IP for write endpoints (`rate_limits` / KV).
3. Public routes: lead form, checkout (`POST /api/checkout`), order lookups, products,
   events/analytics (`/api/collect`), reviews, package prices (`GET /api/packages/prices`),
   site content overrides, `POST /api/chin-chao`, Stripe webhook, OTP/password reset.
4. Admin routes `/api/admin/*`: session lookup (cookie or Bearer), RBAC via `can(user, permission)`,
   then the specific endpoint; state-changing actions are written to `audit_logs`.
5. Cron (`scheduled`, 13:00 UTC = 21:00 MYT): daily reports, analytics report, due social
   posts, stock alerts, retention cleanup.

**Auth & RBAC** (`docs/access-control.md`):
- Staff/admin accounts in `admin_users`; roles `super_admin` / `admin` / `staff`; granular
  `PERMISSION_KEYS` in `worker.mjs` (mirrored in `apps/web/src/lib/permissions.ts`).
- Sessions in `admin_sessions`: HttpOnly `Secure` `SameSite=Strict` cookie (Bearer fallback
  for API clients), sliding TTL; OTP sign-in via email.
- Customer accounts (`users`, `sessions`, `password_resets`) are optional: email+password
  auth with cookies, recovery codes, OTP reset via Brevo.

**Primary integrations**:
- **Stripe**: Payment Links (per package) + dynamic Checkout Session (`/api/checkout`,
  server-priced from KV `config:price_map`), webhook (`/api/stripe-webhook`) with signature
  verification and idempotency (`webhook_events`), refunds/fulfillment admin endpoints.
- **Email**: Cloudflare Send Email binding + Resend/Brevo fallbacks; `@alyafie.my` mailboxes
  (`group@`, shared `info@`/`sales@`/`contact@`); Zoho remains the inbound mail provider.
- **Social publisher**: unified API (e.g. Ayrshare) configured in Site settings; platform
  list shared across worker/web; scheduled posts via `social_posts` + cron.
- **Workers AI**: `@cf/meta/llama-3.3-70b-instruct-fp8-fast` for the public chatbot;
  local WebGPU Qwen3.5 4B for the admin assistants (no server inference).

## 5. Data model (D1 `northstar-admin`)

Schema is defined in `workers/api/src/schema.mjs` (applied idempotently by `ensureSchema()`)
and mirrored by numbered SQL files in `workers/api/migrations/`.

- **Identity & access**: `admin_users`, `admin_sessions`, `user_permissions`, `login_attempts`,
  `rate_limits`, `backup_codes`, `admin_recovery_codes`, `audit_logs`, `admin_kv`,
  `users`, `sessions`, `password_resets`
- **Store & inventory**: `products`, `product_variants`, `product_images`, `stock_items`,
  `stock_adjustments`, `stock_reservations`, `stock_notifications`, `discounts`, `returns`,
  `product_reviews`, `refund_claims`
- **Orders**: `orders`, `order_items`, `shipments`, `order_events`, `webhook_events`, `account_tokens`
- **Travel**: `travel_reviews` (moderated reviews)
- **Content**: `content_overrides` (per-path/locale inline editor overrides)
- **Communications & marketing**: `newsletter_subscribers`, `customer_flags`, `inquiries`,
  `report_recipients`, `staff_threads`, `staff_thread_members`, `staff_messages`, `staff_calls`,
  `staff_call_rooms` (+ call signalling tables)
- **Analytics**: `analytics_events`, `analytics_sessions`, `analytics_conversions`
- **Social**: `social_posts`
- **Ops**: `error_log`

**KV keys** (`ORDERS`): `config:*` settings (Stripe keys, price_map, social publisher,
analytics, LLM model/mirror, taxes, content settings, report recipients…), `stat:*`
funnel counters, legacy order caches. **R2**: `products/…`, `content/…` media.

## 6. Pricing, airfare policy & admin price control

- **Airfare transparency**: package prices **exclude international airfare** (expensive and
  volatile). Every package card carries the explicit line
  «الطيران الدولي غير مشمول — نرتّب لكم التذاكر الدولية والداخلية بشكل منفصل»
  (catalogue `FLIGHTS_NOT_INCLUDED`, chatbot units, FAQ, booking terms, dictionaries).
  Domestic flight tickets can be arranged separately.
- **One price source for checkout**: KV `config:price_map` = `{ packages, names, addons, seasons }`.
  `POST /api/checkout` reads base price, seasonal multipliers and add-ons from it, then
  creates a Stripe Checkout Session (20% deposit option).
- **Admin editing**: `/admin/packages/` (permission `settings.manage`) → `PUT /api/admin/package-prices`
  updates only the `packages` numbers (preserving the rest, audit-logged).
- **Live display**: `GET /api/packages/prices` is public and feeds `lib/live-prices.ts`, which
  overlays prices on the static catalogue so visitors see the same value checkout charges.
- The static catalogue (`src/catalogue/index.ts`, `src/data/packages.ts`) still holds the
  default/fallback prices used at build time and by the chatbot snapshot.

## 7. Chatbot & local AI

**Khadem Zurbian (public assistant)**
- Client pipeline in `chin-chao-chat.tsx`: greeting/leader fast paths → **FAQ matcher**
  (`data/chatFaq.ts`, fuzzy/Arabic-normalized, instant, no model call) → **knowledge
  retrieval** (`data/knowledgeVault.ts`, lexical scoring over generated vault sections) →
  `POST /api/chin-chao` (Workers AI, llama-3.3-70b) → reply post-processing (`stripArabic`,
  `[GO:<id>]` navigation whitelist, package/product chips, payment buttons).
- `data/chinChaoPrompt.ts` builds the per-language system prompt; `docs/knowledge/website.md`
  is the committed snapshot generated by `vaultMarkdown()` — never edit by hand; refresh with
  `UPDATE_KNOWLEDGE=1 vitest run knowledgeVault`.
- The vault covers company, contact, businesses (travel, medical, ecommerce, ventures), all
  packages/services, store products, payments, legal, navigation and the FAQ intents.
- Sensitive-topic rules (romance, marriage, explicit messages) are handled politely in FAQ
  and prompt (redirect to honeymoon/trip or staff).

**Admin local assistants (WebGPU, Qwen3.5 4B)**
- `components/admin/local-assistant.tsx` → `workers/chinChao.worker.ts` (transformers.js,
  `onnx-community/Qwen3.5-4B-ONNX`, streaming tokens, configurable model id + mirror).
- **AI social media coordinator** (`/admin/social/`, `data/socialAssistant.ts` +
  `components/admin/social-manager.tsx`): builds a grounded coordinator prompt from the live
  catalogue, asks the local model for JSON post drafts, validates them (`parseSocialDrafts`),
  edits, queues to `social_posts` and publishes through the unified publisher. Also edits the
  publisher endpoint/API key/platforms from the same page.
- `GET /api/packages/prices`, `social_posts` CRUD, settings etc. are exposed via admin routes.

## 8. Admin console map (`/admin/*`)

| Area | Route | Notes |
| --- | --- | --- |
| Dashboard | `/admin/dashboard/` | KPIs, recent orders, API health |
| Brand pages / insights | `/admin/insights/…` | customer segments, conversion, analytics |
| Orders / customers / inquiries | `/admin/orders`, `/customers`, `/inquiries` | order lifecycle, refunds, reply tools |
| Store / products / stock | `/admin/ecommerce`, `/admin/products`, `/admin/stock` | product & variant management, media, stocktake |
| Package prices | `/admin/packages/` | edit KV price map (live checkout + display) |
| Social media | `/admin/social/` | AI coordinator + publishing queue + publisher settings |
| Assistant | `/admin/assistant/` | local Qwen3.5 4B management assistant |
| Team chat / calls | `/admin/chat`, `/admin/calls` | staff chat, call rooms, TURN |
| Reports / analytics / audit | `/admin/reports`, `/admin/analytics`, `/admin/audit` | daily reports, first-party analytics |
| Reviews | `/admin/reviews` | moderate `travel_reviews` |
| Users / sessions / permissions | `/admin/users`, `/admin/sessions`, `/admin/profile` | RBAC, audit |

## 9. Deployment & domains

- **Web**: `pnpm build` (static export to `apps/web/out`) →
  `wrangler pages deploy apps/web/out --project-name northstars-my --branch main`
  (Pages also serves `functions/_middleware.js` for the nonce CSP).
- **API**: `wrangler deploy` from `workers/api/` (routes in `wrangler.toml` for
  alyafie.my, medical/ventures/venture/ecommerce.alyafie.my).
- **CI**: GitHub Actions (`ci.yml`): install → lint → typecheck → web+package tests →
  worker tests → static build (and format check).
- **Partner static site**: the separate NorthStar-branded static site lives in
  its own repository (`https://github.com/northstar20251/travel`), served via
  GitHub Pages and Namecheap DNS. It is no longer hosted or referenced in
  Cloudflare.

### Domains (`northstars-my` project serves `alyafie.my` + aliases)

Cloudflare edge rules (zone `alyafie.my`) decide the entry view:

| Host | Behaviour |
| --- | --- |
| `alyafie.my` | **Canonical** domain (canonical/OG/JSON-LD, sitemap, robots). Root `/` is URL-rewritten to `/ecommerce/` (URL unchanged). |
| `ecommerce.alyafie.my` | Alias; root rewritten to `/ecommerce/`. |
| `medical.alyafie.my` | Alias; root rewritten to `/medical/`. |
| `ventures.alyafie.my`, `venture.alyafie.my` | Alias; root rewritten to `/ventures/`. |
| `www.alyafie.my` | 301 → `alyafie.my`. |
| `northstars.my`, `tour.northstars.my` | Separate partner NorthStar static site on GitHub Pages (`https://github.com/northstar20251/travel`); not in Cloudflare. |

- Locale roots (`/en/`, `/ms/`) are rewritten the same way (`/en/<section>/`, `/ms/<section>/`).
- The Worker CORS/CSRF allowlist covers the `alyafie.my` origins (default `ALLOWED_ORIGIN`).
- **Stripe** checkout return URLs use `https://alyafie.my`; the webhook is on
  `https://alyafie.my/api/stripe-webhook`. Key precedence per business:
  `config:stripe_key_<thread>` → `config:stripe_key_group` (dedicated Alyafie
  Group account) → `config:stripe_key`/`STRIPE_KEY`. The planned Alyafie Group
  account is a KV change only (`config:stripe_key_group` +
  `config:stripe_webhook_secret_group`) — see `docs/alyafie-migration.md`.
- **Email**: mailboxes use `@alyafie.my` (Zoho inbound); `contact@alyafie.my` is
  the shared contact inbox for every business. The domain is centralized:
  `NEXT_PUBLIC_EMAIL_DOMAIN` for the site build and `EMAIL_DOMAIN`
  (`wrangler.toml` `[vars]`) for the Worker; both default to `alyafie.my`.

## 10. Testing & verification

- Unit/component tests: Vitest (`pnpm test`) — 223+ tests across apps/packages.
- Worker tests: `node:test` with a mocked Cloudflare harness (`pnpm test:worker`, 130+ tests).
- E2E: Playwright (`pnpm test:e2e`; optional `E2E_STRIPE=1` sandbox/payment spec).
- Formatting/lint: `pnpm lint`, `pnpm format:check`.
- Knowledge snapshot guard: `knowledgeVault.test.ts` fails if `docs/knowledge/website.md` is stale.
- Before deploying: `pnpm lint && pnpm typecheck && pnpm test && pnpm test:worker && pnpm build`.

## 11. Document index

| File | Purpose |
| --- | --- |
| `architecture.md` | this overview |
| `agent.md` | project rules, deployment commands, credential locations |
| `KHADEM_ZURBIAN_CHATBOT.md` | assistant architecture, model choices, API contract |
| `docs/knowledge/website.md` | generated chatbot knowledge snapshot |
| `docs/api-map.md` | every API route with permission |
| `docs/access-control.md` | RBAC roles / permission keys |
| `docs/design-system.md` | visual tokens and components |
| `docs/email-architecture.md` | mailboxes, senders, DNS |
| `docs/analytics.md` | first-party analytics pipeline |
| `docs/enterprise-audit-2026-12-26.md`, `docs/security-audit.md` | audit records |
| `docs/company-structure.md`, `docs/business-guidelines.md`, `docs/business-model.md` | company & business rules |
| `PENDING.md` | change log and open items |
| `SECURITY.md` | security reporting / policy |
| `USED_SERVICES.md` | external services inventory |
