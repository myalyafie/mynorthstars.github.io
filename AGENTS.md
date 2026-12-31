# AI agent routing — read this first

This workspace contains the **Alyafie Group** project only.

| If the user says… | Work here | Hosting |
| --- | --- | --- |
| **`alyafie.my`** / Alyafie Group / Alyafie Travel / Alyafie eCommerce / Alyafie Ventures / medical | `C:\Users\fucha\Desktop\Maryam\Alyafie_Web_App` (this repo: `myalyafie/nextjs-web-app.github.io`) | Cloudflare Pages + Worker |
| **`northstars.my`** / NorthStar Travel / `tour.northstars.my` | **Different repo:** `C:\Users\fucha\Desktop\Maryam\NorthStars_Website` (`northstar20251/travel`) | GitHub Pages + Namecheap DNS — **not Cloudflare** |

Rules:
- **Never mix the two projects.** Do not copy Alyafie branding or code into `northstars.my`, and do not add `northstars.my`/`travel.northstars.my` records or routes back into Cloudflare.
- Alyafie email addresses use `@alyafie.my` (shared `contact@alyafie.my` for every business). Stripe still uses **NORTH STAR SERVICES** until the planned migration in `docs/alyafie-migration.md`.
- Full working rules: `agent.md`. Architecture: `architecture.md`. Pending tasks: `PENDING.md`.
