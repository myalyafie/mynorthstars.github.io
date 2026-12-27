# tour.northstars.my – trilingual static site (EN / AR / MS)

Standalone static site for staff reference, served by the Cloudflare Pages
project **`northstars-tour`** at https://tour.northstars.my.

It is separate from the main `northstars-my` Pages project so it can be updated
independently of the Next.js site. No backend, API or runtime framework is used:
every language is a pre-rendered HTML page.

- `/` – language gate: redirects to `/en/` (or the visitor's saved choice)
- `/en/`, `/ar/` (RTL), `/ms/` – localized pages with localized title, meta
  description, canonical + `hreflang` alternates (`en`, `ar`, `ms`, `x-default`)

## Structure

| Path                              | Purpose                                                                   |
| --------------------------------- | ------------------------------------------------------------------------- |
| `src/i18n.mjs`                    | locale config (`en`, `ar`, `ms`) and `pickLocalized()` fallback helper    |
| `src/content.mjs`                 | packages, short trips and destinations with `_ar` / `_ms` translations    |
| `src/dictionaries/*.json`         | UI dictionaries (en, ar, ms), bundled at build time                       |
| `src/build.mjs`                   | generates `index.html`, `en/index.html`, `ar/index.html`, `ms/index.html` |
| `assets/styles.css`               | shared CSS with logical properties (RTL) + Arabic webfont                 |
| `assets/app.js`                   | language switcher (keeps path, query + hash; remembers the choice)        |
| `assets/logo.png`                 | site logo                                                                 |
| `en/`, `ar/`, `ms/`, `index.html` | generated static output (do not edit by hand)                             |

## Add / edit content

1. Edit `src/dictionaries/{en,ar,ms}.json` for UI strings, or `src/content.mjs`
   for packages/destinations (add `_ar` / `_ms` fields; missing ones fall back to
   English through `pickLocalized()`).
2. Rebuild and format:

   ```powershell
   node apps/tour/src/build.mjs
   pnpm exec prettier --write "apps/tour/**/*.{html,css,js,mjs,json,md}"
   ```

## Deploy

```powershell
$cred = ("protocol=https`nhost=api.cloudflare.com`n`n" | git credential-manager-core get) -split "`n"
$env:CLOUDFLARE_EMAIL   = ($cred | Where-Object { $_ -like 'username=*' }) -replace '^username=', ''
$env:CLOUDFLARE_API_KEY = ($cred | Where-Object { $_ -like 'password=*' }) -replace '^password=', ''

cd apps/tour
& "$env:APPDATA\npm\wrangler.cmd" pages deploy . --project-name=northstars-tour --branch=main
```

`_headers` adds basic security headers.
