# Alyafie Group – Company Structure (as stated by the owner)

Recorded: 2026-12-21 · Updated: 2027-01-02 · Source: the owner's instructions in this project chat.
This is the authoritative description of the group hierarchy.

## Apex

**Alyafie Group** is the mother company and sits at the top (apex).
- **Founder & Chief Executive Officer (CEO): Maryam Alyafie** – Bachelor of Communication (Honours), IIUM, with diverse multinational experience.
- There is no ambiguity about who is in charge: Maryam Alyafie is the Founder & CEO of the group.
- The group has no "Book now" button – that is a Travel property, not a group property.
- The public `/group/` page includes an "About Alyafie Group" section with the group logo, the four current businesses (travel & tourism, medical tourism, ecommerce, ventures), a statement that the group is continuously expanding, and a Founder & CEO profile + message.

## Four sub-groups (threads)

Under Alyafie Group, four companies, each on its own path:

| Sub-group | Path | What it does |
| --- | --- | --- |
| **Alyafie Travel** (default) | `alyafie.my/` (travel paths) | Tourism: packages, guides, bookings, travel services |
| **Al-Gharamah Medical Tourism** | `medical.alyafie.my/` (also `alyafie.my/medical/`) | Medical tourism: Malaysian hospitals, health screening and treatment packages, visa, stay, Arabic companion |
| **Alyafie eCommerce** | `ecommerce.alyafie.my/` (also `alyafie.my/ecommerce/`; `alyafie.my/` root = store) | Product store (soya milk etc.), shipping via PosLaju/DHL/FedEx/UPS/EMS |
| **Alyafie Ventures** | `ventures.alyafie.my/` also `venture.alyafie.my/` (and `alyafie.my/ventures/`) | Business partnerships, company establishment, consulting, restaurants, and second-home scouting / MM2H (Venture & Second Home) |

Domains: **`alyafie.my`** is the primary/canonical domain (Google treats it as the main site).
`northstars.my` is a separate partner NorthStar static site in its own repository
(`https://github.com/northstar20251/travel`), served via GitHub Pages + Namecheap
DNS, not an Alyafie property; it must not carry Alyafie branding and has been
removed from Cloudflare. Email stays `@northstars.my` until the planned
`@alyafie.my` migration (`docs/alyafie-migration.md`).

Related brand names:
- The store operates as **Yusof Product**.
- The partnership/consulting arm operates as **Yusof Business Partnership**.

## Revenue independence

- Each company has its own revenue and budget. Staff of Alyafie Travel should
  **not** expect revenue from eCommerce or Ventures, and vice versa.
- eCommerce has its **own bank account**; Ventures may get one later.
- Today all online payments go to one Stripe account (NORTH STAR SERVICES);
  the platform is already flexible enough to split Stripe accounts per thread
  later (see `agent.md` → "Multi-account Stripe").

## Where this is reflected

- `/group/` – public page with the hierarchy and the CEO's note ("كلمة الرئيس التنفيذي").
- Header of the site: "Alyafie Group" apex brand with the four threads beneath it.
- `docs/access-control.md` – staff units, roles and permissions.
- `agent.md`, `PENDING.md`, `USED_SERVICES.md` – internal records for future work.
