# Alyafie Travel — Malaysia-only Arabic concierge realignment (2027-01-01)

## Why

Alyafie Travel competes on **trust, Arabic communication, family/halal logistics
and a real human on WhatsApp** for non-technical Arabic-speaking families — not
on global OTA inventory. The `/travel` experience and catalogue are now
strictly Malaysia-only and built around that concierge handoff.

Working rules are recorded in `AGENTS.md` → "Alyafie Travel (`/travel`) —
Malaysia-only Arabic concierge".

## Audit findings → fixes

| Area | Finding | Fix |
|------|---------|-----|
| Catalogue | 20 outbound packages across Thailand, Indonesia, Singapore, Turkey, Maldives, Sri Lanka, Vietnam, Egypt, China, UK and Russia | Removed from `apps/web/src/catalogue/index.ts` and `apps/web/src/data/packages.ts`; `COUNTRIES` is Malaysia only. Payment links/search mappings pruned to match. |
| Route architecture | No explicit family-paced Malaysia tiers | Added `malaysia-9` (Kuala Lumpur · Putrajaya · Genting · Sunway Lagoon, 5D/4N), `malaysia-10` (Cameron · Melaka · Port Dickson, 6D/5N), `malaysia-11` (Penang · Langkawi · Redang, 8D/7N). Existing 6 Malaysia products kept. |
| Content hub | 11 non-Malaysia destinations (plus cities/POIs/hotels/offers and the Thailand blog post) were still routable | `content/travel/index.ts` now exports Malaysia-only arrays; foreign routes are no longer generated and the sitemap sync removed 213 stale lines. |
| Flights / OTA promises | Copy promised included international tickets; hero sold "world" travel | Rewritten to state Malaysia-only operations, international flights are **not included in package prices**, but tickets can be arranged on request as a separate quote. |
| Search & quote forms | Destination dropdowns included Thailand/Indonesia/Singapore/Turkey | Replaced with Malaysia route options (KL, Putrajaya, Genting, Sunway, Cameron, Melaka, Port Dickson, Penang, Langkawi, Redang, Kota Kinabalu). |
| Concierge-first conversion | Package cards led only with a self-serve "choose package" button; no WhatsApp handoff on mobile/hero | Hero, sticky mobile CTA and every package card now deep-link to WhatsApp with a pre-filled Arabic message (package/route, tier, family-size and date placeholders). |
| Trust & cultural fit | Hero/FAQ copy used "100% halal certified" and vague global claims; no Arabic-driver or prayer-pacing reassurance | Added Arabic-speaking driver/coordinator, prayer-time-friendly pacing, family/privacy comfort, and careful halal-wording (no unverified certification promises). |
| Chatbot | Country lookup, prompt and fallback config still listed foreign packages/countries | Trimmed package catalogue, country keys and prompt guidance to Malaysia plus new destination keywords. Knowledge snapshot regenerated. |
| Translation | New Arabic copy lacked EN/MS equivalents | Added EN/MS dictionary entries; translation E2E suite green. |

## File-by-file highlights

- `AGENTS.md` — travel-specific operating guardrails.
- `apps/web/src/catalogue/index.ts` — Malaysia-only products, new tier packages,
  clear flight-exclusion wording (flights can be arranged on request separately),
  no foreign payment links.
- `apps/web/src/data/packages.ts` + `chatFaq.ts` + `navigationTargets.ts` +
  `knowledgeVault.ts` + `chinChaoPrompt.ts` + `chinChaoFallbackConfig.ts` —
  assistant/search data aligned to Malaysia.
- `apps/web/src/components/travel/sections/hero-section.tsx`,
  `packages-section.tsx`, `mobile-cta.tsx` — concierge-first CTAs and copy.
- `apps/web/src/components/travel/sections/quote-form.tsx`, `search-widget.tsx`
  — Malaysia-only destination choices.
- `apps/web/src/components/travel/sections/faq-section.tsx`,
  `why-us-section.tsx`, `travel-footer.tsx`, `travel-hub/pages.tsx` — copy.
- `apps/web/src/content/travel/index.ts` — Malaysia-only exports.
- `scripts/sync-travel-sitemap.mjs` — Malaysia filter + stale URL cleanup.
- `packages/i18n/dictionaries/{en,ms}.json` — translations.
- Tests: `catalogue/index.test.ts`, `data/*.test.ts`, `travelContent.test.ts`,
  `e2e/travel-packages.spec.ts`, `e2e/travel-booking.spec.ts`, `e2e/chin-chao.spec.ts`.

## Round 2 expert-review changes (same day)

- **Halal tone softened:** removed "100% halal" and certification-led copy.
  Food copy now speaks about Arab/family-friendly restaurants, hotel buffets and
  resort awareness without certification claims.
- **Perhentian Islands added:** `malaysia-14` (5D/4N, seasonal) plus
  Perhentian in the shared destination list, search, quote form, chatbot and
  prompts. East-coast islands now carry a **mid-October–March** monsoon warning
  (Kuala Besut Jetty and most resorts close; reopen around March–April) and a
  rule-based chatbot answer that suggests Langkawi or Penang off-season. The
  card and FAQ also remind guests to bring MYR cash for island spending.
- **Destination parity:** a single `MALAYSIA_DESTINATIONS` list in the catalogue
  drives search, quote form, chatbot, knowledge vault and prompts. Ipoh, Desaru
  Coast, Pangkor, Kundasang and Perhentian were added and every one is covered
  by a package route:
  - `malaysia-10` (now 6D/5N): Ipoh · Cameron Highlands · Pangkor
  - `malaysia-12` (5D/4N): Melaka · Port Dickson · Desaru Coast
  - `malaysia-13` (5D/4N): Kota Kinabalu · Kundasang · Kinabalu Park
  - `malaysia-14` (5D/4N, seasonal): Kuala Terengganu · Perhentian Islands
- **Pacing honesty:** `malaysia-11` (Penang · Langkawi · Redang) was stretched
  to **9D/8N** (MYR 6,990 in the Round 4 price ladder) and displays a fast-pace warning recommending an
  extra rest day or only two islands with children. `malaysia-14` displays its
  monsoon/closure warning.
- **Pricing clarity:** two-traveller package prices are now labelled
  "إجمالي لشخصين" (total for two), not per person. The package section states
  the assumed 3–4 star hotel + private car with driver and that MYR is the
  charged currency while SAR/AED/USD are indicative.
- **Wizard now collapsed:** the self-serve booking wizard sits behind a
  "Custom quote" card with WhatsApp as the primary action. It opens only from
  `#book`, a chosen package (`?package=`) or its explicit button.
- **Legacy SEO redirects:** Pages middleware (`functions/_middleware.js` +
  `functions/_legacy-travel-redirects.js`) 301-redirects retired foreign
  destinations/offers/places/hotels/articles (and their EN/MS variants) to the
  matching `/travel/` page instead of 404.

## Round 3 operational guardrails

- **Perhentian accuracy:** warning widened to **mid-October–March**; transfer
  hub is **Kuala Besut Jetty** (not Kuala Terengganu); card and chatbot FAQ
  mention bringing MYR cash for island spending and that resorts reopen around
  March–April.
- **Domestic flight honesty:** `malaysia-11` and `malaysia-13` now have an
  explicit card note that domestic flights are not included in the package
  price, can be arranged on request, and are quoted separately for the dates.
- **Pricing block:** now states "Indicative total for 2 adults (sedan/3–4★
  hotel); larger families (MPV/van) quoted on WhatsApp", with MYR charged and
  SAR/AED/USD indicative.
- **Less choice overload:** exactly three starter packages (`malaysia-9`,
  `malaysia-10`, `malaysia-12`) are highlighted first under "3 باقات مقترحة
  للبداية"; the remaining nine appear below under "باقي الباقات". WhatsApp
  remains the primary CTA everywhere.
- **Repo hygiene:** legacy outbound URLs are redirected by Pages middleware;
  `robots.txt` and `sitemap.xml` are served live for Search Console.

## Round 4 pricing & conversion tuning

Target segment: middle-to-upper-middle-class Arab families who pay for a
zero-stress, airport-to-airport Arabic-hosted trip.

- **Price anchors (total for 2 adults):**
  - `malaysia-9` → **MYR 3,990** standard · Comfort 4–5★ from **MYR 5,490**
  - `malaysia-10` → **MYR 4,890** standard · Comfort from **MYR 6,590**
  - `malaysia-11` → **MYR 6,990** standard · Comfort from **MYR 9,490**
  - `malaysia-14` → **MYR 4,390** seasonal
- **FX references:** indicative 1 MYR ≈ 0.90 SAR ≈ 0.88 AED ≈ 0.24 USD
  (charged in MYR); the site's display converter uses the same references.
- **Positioning:** hero, starter block and pricing notes now lead with
  "من المطار إلى المطار — سائق ومنسّق عربي يتولى كل التفاصيل في ماليزيا".
- **Family Size Quick Guide:** four scannable rows under the pricing note:
  - 2 adults → private sedan, base price shown
  - 3–4 travellers → private MPV, WhatsApp quote
  - 5–7 travellers → spacious family van / Staria, WhatsApp quote
  - 8+ travellers → minibus / Coaster, WhatsApp quote
  - One pre-filled WhatsApp CTA at the end of the guide.
- **Synced data:** `packages.ts`, chatbot fallback, knowledge snapshot and
  EN/MS dictionaries updated.

## Round 5 margin protection & service contract

Quality-first pricing protects driver hours, hotel quality and coordinator time:

| Package | Standard (total for 2) | Comfort 4–5★ from |
|---|---|---|
| `malaysia-9` | MYR 4,690 | MYR 6,290 |
| `malaysia-10` | MYR 5,690 | MYR 7,490 |
| `malaysia-11` | MYR 7,990 | MYR 10,690 |
| `malaysia-14` | MYR 4,990 | MYR 6,490 |

Every Malaysia package card now has an expandable **"ماذا يشمل وماذا لا يشمل؟"**
service contract:

- **Included:** private airport-to-airport meet & greet transfers; private
  air-conditioned vehicle with driver (fuel, tolls, parking); 8–10 tour hours
  per day paced around prayer times and family breaks; 3–4★ Standard or 4–5★
  Comfort hotel with daily breakfast; dedicated Arabic-speaking WhatsApp
  coordinator throughout the trip.
- **Not included:** international & domestic flights; lunches, dinners and
  personal expenses; attraction/theme-park and cable-car tickets; driver
  overtime beyond 10 hrs/day (MYR 70–100/hr, agreed on WhatsApp); Malaysia
  Tourism Tax (MYR 10/room/night for non-Malaysian guests, paid at the hotel).

Prices, fallback prompt, EN/MS translations and knowledge snapshot are synced
to the Round 5 ladder.

## Round 6 QA fixes

- **Langkawi route:** `malaysia-5` now reads Langkawi · **Pantai Cenang** · Sky
  Bridge (was wrongly "Penang beach").
- **Perhentian badge:** now shows open season **"الأفضل: أبريل–منتصف أكتوبر"**
  instead of repeating the closed monsoon period as the badge.
- **LTR arrows:** Travel CTAs use `ArrowRight` with `rtl:rotate-180`, so arrows
  point right on English/Malay and left on Arabic.
- **Testimonials:** removed the "Google Business Profile — real reviews coming
  soon" disclaimer; initials now localise (S/M/F on EN/MS, ع/ح/ق on AR).
- **Assistant launcher label:** EN/MS aria-label now reads "Open Alyafie
  Assistant" / "Buka Pembantu Alyafie".
- **Service contracts:** `malaysia-3` (day tour) and `malaysia-4` (airport
  transfer) use dedicated Included / Not Included lists rather than the
  multi-day hotel template.
- **Search widget:** mobile "More options" now controls the wrapper containers
  (`guestsOptions`, `packageOptions`), not the inner selects.
- **Card CTA priority:** "Choose this package" is now the primary filled button;
  WhatsApp and Email sit in a compact secondary two-column row (email opens a
  pre-filled `sales@alyafie.my` inquiry).

## Round 7 — Hero pitch + booking UX & cart

- **Hero pitch:** "Discover Malaysia with Alyafie: Arabian hospitality — Your trip,
  fully handled" (replaces the old "Airport to airport" line); supporting copy reads
  "Your trip, fully handled — an Arabic-speaking driver and coordinator…".
- **Booking wizard (5 steps):** Package → Extra Services → Details → Contact → Review.
  Standalone services skip extra services and the date step (3-step flow).
- **Cart sidebar (Amazon/McDonald's pattern):** desktop fixed sidebar with quantity
  +/- controls, remove (X) buttons, price breakdown (package/services/add-ons/season),
  deposit/installment preview; mobile sticky bar with count + total.
- **Header mini-cart:** `CartSummary` reads `localStorage['alyafie-cart']` on every page.
- **Package cards:** add-to-cart with auto-advance; urgency badge (`stock <= 5`);
  price comparison (`comfortFrom` strikethrough); Stripe trust badge.
- **Storage keys:** `alyafie-cart`, `alyafie-booking-draft`, `alyafie-orders`
  (formerly `northstar-*`).
- **Bug fixes:** CTA label matches handoff; seasonal date validation
  (`seasonalAvailability` – Perhentian 04-01 → 10-15); no double-charging of the
  selected service as an extra; Turnstile on all online payments.

## Verification

- `pnpm typecheck`, `pnpm lint`, `pnpm format:check` — pass.
- `pnpm test` — 226 passed.
- `pnpm build` — static export completes (417 aliases; foreign routes removed).
- Playwright desktop / tablet / mobile — 327 passed, 6 skipped.
- Local route checks: retired foreign routes redirect 301 to `/travel/`;
  `/destinations/malaysia/` and Malaysian POI routes return 200.
- Sitemap contains no outbound destination, hotel, place, offer or article URLs.
- Artifact scan: no Arabic fallback on English/Malay Travel pages.
