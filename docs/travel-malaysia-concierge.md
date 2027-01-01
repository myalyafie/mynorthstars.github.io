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
| Flights / OTA promises | Copy promised arranging international tickets; hero sold "world" travel | Rewritten to state Malaysia-only operations, international flights not included, and no ticket sales. |
| Search & quote forms | Destination dropdowns included Thailand/Indonesia/Singapore/Turkey | Replaced with Malaysia route options (KL, Putrajaya, Genting, Sunway, Cameron, Melaka, Port Dickson, Penang, Langkawi, Redang, Kota Kinabalu). |
| Concierge-first conversion | Package cards led only with a self-serve "choose package" button; no WhatsApp handoff on mobile/hero | Hero, sticky mobile CTA and every package card now deep-link to WhatsApp with a pre-filled Arabic message (package/route, tier, family-size and date placeholders). |
| Trust & cultural fit | Hero/FAQ copy used "100% halal certified" and vague global claims; no Arabic-driver or prayer-pacing reassurance | Added Arabic-speaking driver/coordinator, prayer-time-friendly pacing, family/privacy comfort, and careful halal-wording (no unverified certification promises). |
| Chatbot | Country lookup, prompt and fallback config still listed foreign packages/countries | Trimmed package catalogue, country keys and prompt guidance to Malaysia plus new destination keywords. Knowledge snapshot regenerated. |
| Translation | New Arabic copy lacked EN/MS equivalents | Added EN/MS dictionary entries; translation E2E suite green. |

## File-by-file highlights

- `AGENTS.md` — travel-specific operating guardrails.
- `apps/web/src/catalogue/index.ts` — Malaysia-only products, new tier packages,
  no ticket-sales wording, no foreign payment links.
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

## Verification

- `pnpm typecheck`, `pnpm lint`, `pnpm format:check` — pass.
- `pnpm test` — 225 passed.
- `pnpm build` — static export completes (417 aliases; foreign routes removed).
- Playwright desktop / tablet / mobile — 327 passed, 6 skipped.
- Local route checks: `/destinations/thailand/`, `/offers/turkey/`,
  `/blog/thailand-halal-travel/` → 404; `/destinations/malaysia/` and Malaysian
  POI routes → 200.
- Sitemap contains no outbound destination, hotel, place, offer or article URLs.
