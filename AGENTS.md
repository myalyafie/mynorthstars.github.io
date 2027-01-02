# AI agent routing — read this first

This workspace contains the **Alyafie Group** project only.

| If the user says…                                                                                  | Work here                                                                                         | Hosting                                           |
| -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| **`alyafie.my`** / Alyafie Group / Alyafie Travel / Alyafie eCommerce / Alyafie Ventures / medical | `C:\Users\fucha\Desktop\Maryam\Alyafie_Web_App` (this repo: `myalyafie/nextjs-web-app.github.io`) | Cloudflare Pages + Worker                         |
| **`northstars.my`** / NorthStar Travel / `tour.northstars.my`                                      | **Different repo:** `C:\Users\fucha\Desktop\Maryam\NorthStars_Website` (`northstar20251/travel`)  | GitHub Pages + Namecheap DNS — **not Cloudflare** |

Rules:

- **Never mix the two projects.** Do not copy Alyafie branding or code into `northstars.my`, and do not add `northstars.my`/`travel.northstars.my` records or routes back into Cloudflare.
- Alyafie email addresses use `@alyafie.my` (shared `contact@alyafie.my` for every business). Stripe still uses **NORTH STAR SERVICES** until the planned migration in `docs/alyafie-migration.md`.
- Full working rules: `agent.md`. Architecture: `architecture.md`. Pending tasks: `PENDING.md`.

## Alyafie Travel (`/travel`) — Malaysia-only Arabic concierge

This section governs all work on the Travel business (`apps/web/src/components/travel`, `apps/web/src/components/travel-hub`, `apps/web/src/catalogue`, `apps/web/src/data/packages.ts`, `apps/web/src/content/travel`, and the travel routes). It does not change the rules for Medical, eCommerce, Ventures or Group.

### Mission & scope

- **Strictly Malaysia-only operations.** We do not have foreign facilities or cross-border fulfilment. Never add destinations, tours, packages or stays outside Malaysia, and never claim global OTA-style inventory. On-ground execution inside Malaysia is the product.
- **Audience:** non-technical Arabic-speaking travellers, especially families, who value trust, clear Arabic communication, a real human on WhatsApp, and smooth on-ground hospitality more than a self-serve booking engine.
- **Audit first:** before editing, list every page/component/data file that mentions non-Malaysia travel, generic OTA features, flight-booking promises, or confusing forms. Propose a short file-by-file plan, then implement.

### Product & UX rules

1. **Concierge-first conversion.** Every package card and key page should offer a one-tap WhatsApp Arabic handoff, pre-filled with the package / route tier plus placeholders for dates and family size. Booking forms stay optional and secondary; simple cards, clear "what's included / not included" and estimate bands beat multi-step walls.
2. **Prices:** show MYR and let visitors switch to SAR/AED/USD estimates. State that the charge is in MYR and estimates are indicative.
3. **Realistic Malaysia routing** (do not overpack families or chain long drives):
   - **Core City & Hills (3–5D):** Kuala Lumpur (KLCC / Twin Towers), Putrajaya, Genting Highlands, Sunway Lagoon. Pair KL + Putrajaya; keep theme-park days separate from shopping.
   - **Driveable Escapes (5–7D):** Cameron Highlands (tea / strawberries), Melaka, Port Dickson. Allow for mountain/highway traffic; avoid back-to-back 4+ hour transfers.
   - **Islands & North (7–10D):** Penang, Langkawi, Redang. Respect monsoon, ferry and flight windows; buffer arrival and departure days.
   - Flag unrealistic same-day combinations or heavy drive fatigue in itinerary builders and templates.
4. **Trust & cultural fit:** highlight Arabic-speaking drivers/coordinators, family and privacy comfort, prayer-time-friendly pacing, and halal dining notes. Never promise unverified halal certifications or legal guarantees.
5. **Arabic hospitality tone:** warm, respectful, unambiguous Arabic with clean RTL support; no jargon, fake urgency timers or OTA clutter.
6. **Not included / flights:** international airfare is not included in package prices, but we can arrange flights on request as a separate quote. Never imply flights are included or guarantee fares; say plainly that tickets are arranged separately on request.
7. **Verification:** after edits run typecheck, lint and build, scan English/Malay pages for untranslated Arabic fallbacks, confirm no foreign destinations/packages or dead WhatsApp links remain, and update the generated knowledge snapshot (`UPDATE_KNOWLEDGE=1 pnpm exec vitest run knowledgeVault`).

### Round 2 business & copy rules

- **Halal tone:** Do NOT lead with loud "100% halal" or certification claims. Keep food copy natural (family/Arab-friendly dining options, resort/buffet awareness).
- **Seasonal islands:** Include **Perhentian Islands** alongside Redang, Langkawi and Penang; flag east-coast monsoon closures/boat disruption (**mid-October–March**, Kuala Besut Jetty and most resorts close, reopening around March–April) with automatic Langkawi/Penang alternatives and a "bring MYR cash for island spending" tip.
- **Domestic flights & transfers:** Package cards must say whether domestic flights are excluded or quoted separately — especially Kota Kinabalu/Kundasang and multi-island routes.
- **Choice overload:** Show three recommended starter packages first, with the remaining packages below; WhatsApp stays the #1 CTA.
- **Destination parity:** `apps/web/src/catalogue/index.ts` (`MALAYSIA_DESTINATIONS`) is the shared list used by search, quote form, chatbot and prompts. Cover Ipoh, Desaru Coast, Pangkor, Kundasang and Perhentian alongside the existing places; never list a place without a package/route that serves it.
- **Price & transfer honesty:** Prices are in MYR; show "Indicative total for 2 adults (sedan/3–4★ hotel); larger families (MPV/van) quoted on WhatsApp." SAR/AED/USD displays are indicative only (1 MYR ≈ 0.90 SAR ≈ 0.88 AED ≈ 0.24 USD). Flag tight multi-island durations (e.g. Penang + Langkawi + Redang) with a pacing warning.
- **Round 5 price ladder (current):** `malaysia-9` 4,690 (Comfort 6,290), `malaysia-10` 5,690 (Comfort 7,490), `malaysia-11` 7,990 (Comfort 10,690), `malaysia-14` 4,990 (Comfort 6,490). Keep the Family Size Quick Guide (2 adults sedan; 3–4 MPV; 5–7 Staria; 8+ Coaster) and the "Arabian hospitality — Your trip, fully handled" positioning in hero and starter copy.
- **Service contract block:** every Malaysia package card must expose the standard Included / Not Included contract (airport-to-airport meet & greet, private AC vehicle with driver/fuel/tolls/parking, 8–10 tour hours paced around prayer/family breaks, 3–4★ Standard or 4–5★ Comfort hotel with breakfast, Arabic WhatsApp coordinator; exclusions: international/domestic flights, lunches/dinners/personal expenses, attraction/theme-park/cable-car tickets, driver overtime beyond 10 hrs/day at MYR 70–100/hr, Malaysia Tourism Tax MYR 10/room/night paid at hotel).
- **Conversion priority:** WhatsApp concierge is the single primary CTA on hero, package cards and the mobile bar. Keep the booking wizard collapsed behind a "Custom quote" card; it opens only when requested (`#book`, a chosen package or the custom-quote button).
- **Legacy outbound URLs:** 301-redirect retired foreign destinations/offers/places/hotels/articles to the matching `/travel/` locale (see `functions/_middleware.js` + `functions/_legacy-travel-redirects.js`).
- **Round 6 QA rules:** package cards keep "Choose this package" as the primary filled CTA, with WhatsApp and Email as a compact secondary row; use direction-aware `ArrowRight` + `rtl:rotate-180`; give day-tour and airport-transfer products their own service contracts; label Perhentian's badge as the open season (Apr–mid-Oct); never show a "real reviews coming soon" disclaimer.
