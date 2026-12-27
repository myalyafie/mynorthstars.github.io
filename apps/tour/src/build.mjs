#!/usr/bin/env node
// Static build for tour.northstars.my.
// Generates the root language gate plus /en/, /ar/ and /ms/ pages into apps/tour.
// Usage: node apps/tour/src/build.mjs  (then run Prettier before committing)
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { CONTACT, DESTINATIONS, PACKAGES, SHORT_TRIPS } from './content.mjs';
import { DEFAULT_LOCALE, LOCALE_CODES, LOCALES, SITE_ORIGIN, pickLocalized } from './i18n.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const SITE_ROOT = join(HERE, '..');

const OG_LOCALES = { en: 'en_US', ar: 'ar_AR', ms: 'ms_MY' };
const PHONE_HTML = `<strong><bdi dir="ltr">${CONTACT.phoneDisplay}</bdi></strong>`;

function readJson(file) {
  return JSON.parse(readFileSync(file, 'utf8'));
}

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/** Missing dictionary keys fall back to the English dictionary. */
function deepMerge(base, override) {
  if (Array.isArray(base) || Array.isArray(override)) {
    return Array.isArray(override) && override.length > 0 ? override : base;
  }
  if (isPlainObject(base) && isPlainObject(override)) {
    const merged = { ...base };
    for (const key of Object.keys(override)) {
      merged[key] = deepMerge(base[key], override[key]);
    }
    return merged;
  }
  return override === undefined || override === null || override === '' ? base : override;
}

function loadDictionary(locale) {
  const english = readJson(join(HERE, 'dictionaries', 'en.json'));
  if (locale === DEFAULT_LOCALE) return english;
  return deepMerge(english, readJson(join(HERE, 'dictionaries', `${locale}.json`)));
}

function esc(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function waLink(message) {
  return `https://wa.me/${CONTACT.whatsapp}?text=${encodeURIComponent(message)}`;
}

function renderLanguageSwitcher(locale, dict) {
  const options = LOCALE_CODES.map((code) => {
    const config = LOCALES[code];
    const current = code === locale ? ' aria-current="page"' : '';
    return `<a href="/${code}/" hreflang="${code}" lang="${code}" data-locale="${code}"${current} title="${esc(config.label)}">${esc(config.shortLabel)}</a>`;
  });
  return `<div class="lang" role="group" aria-label="${esc(dict.language.label)}" dir="ltr">${options.join(' <span aria-hidden="true">|</span> ')}</div>`;
}

function renderCard(item, locale, dict, common) {
  const name = pickLocalized(item, 'name', locale);
  const route = pickLocalized(item, 'route', locale);
  const unit = pickLocalized(item, 'unit', locale);
  const tag = pickLocalized(item, 'tag', locale);
  const features = pickLocalized(item, 'features', locale);
  const message = common.packageMessage
    .replaceAll('{name}', name)
    .replaceAll('{route}', route)
    .replaceAll('{price}', item.price);

  return `<article${tag ? ' class="featured"' : ''}>
              ${
                tag
                  ? `<div class="ribbon"><span class="ribbon-bar" aria-hidden="true"></span><b class="tag">${esc(tag)}</b></div>`
                  : ''
              }
              <h3>${esc(name)}</h3>
              <p class="route">${esc(route)}</p>
              <p class="price">
                <small>${esc(common.from)}</small>
                <strong><bdi dir="ltr">RM ${esc(item.price)}</bdi></strong>
                <small>${esc(unit)}</small>
              </p>
              <ul>
                ${features.map((feature) => `<li>${esc(feature)}</li>`).join('\n                ')}
              </ul>
              <a class="btn" href="${waLink(message)}" target="_blank" rel="noopener">${esc(common.ask)}</a>
            </article>`;
}

function renderDestinationChip(destination, locale, dict) {
  const name = pickLocalized(destination, 'name', locale);
  const message = dict.destinations.message.replaceAll('{destination}', name);
  return `<a href="${waLink(message)}" target="_blank" rel="noopener">${esc(name)}</a>`;
}

function renderPage(locale) {
  const dict = loadDictionary(locale);
  const {
    meta,
    nav,
    hero,
    showcase,
    packages,
    shortTrips,
    destinations,
    booking,
    footer,
    float,
    common
  } = dict;
  const dir = LOCALES[locale].dir;
  const helpLink = waLink(common.tripPlanningMessage);

  const hreflang = [
    ...LOCALE_CODES.map(
      (code) => `<link rel="alternate" hreflang="${code}" href="${SITE_ORIGIN}/${code}/" />`
    ),
    `<link rel="alternate" hreflang="x-default" href="${SITE_ORIGIN}/${DEFAULT_LOCALE}/" />`
  ].join('\n    ');

  const packageCards = PACKAGES.map((item) => renderCard(item, locale, dict, common)).join(
    '\n            '
  );
  const shortTripCards = SHORT_TRIPS.map((item) => renderCard(item, locale, dict, common)).join(
    '\n            '
  );
  const destinationChips = DESTINATIONS.map((item) =>
    renderDestinationChip(item, locale, dict)
  ).join('\n              ');
  const steps = booking.steps
    .map((step) => `<li><h3>${esc(step.title)}</h3>${esc(step.body)}</li>`)
    .join('\n            ');
  const warning = esc(booking.warning).replaceAll('{phone}', PHONE_HTML);
  const heroHighlights = (hero.highlights || [])
    .map((item) => `<li>${esc(item)}</li>`)
    .join('\n            ');
  const arrowIcon =
    '<svg class="icon flip-rtl" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>';

  return `<!doctype html>
<html lang="${locale}" dir="${dir}">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    <title>${esc(meta.title)}</title>
    <meta name="description" content="${esc(meta.description)}" />
    <link rel="canonical" href="${SITE_ORIGIN}/${locale}/" />
    ${hreflang}
    <meta property="og:type" content="website" />
    <meta property="og:title" content="${esc(meta.title)}" />
    <meta property="og:description" content="${esc(meta.description)}" />
    <meta property="og:url" content="${SITE_ORIGIN}/${locale}/" />
    <meta property="og:locale" content="${OG_LOCALES[locale]}" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&family=Manrope:wght@400;500;600;700;800&family=Sora:wght@600;700;800&display=swap"
      rel="stylesheet"
    />
    <link rel="stylesheet" href="/assets/styles.css" />
    <script defer src="/assets/app.js"></script>
  </head>
  <body>
    <header>
      <nav class="w">
        <a class="brand" href="#top"
          ><span class="brand-mark" aria-hidden="true"
            ><img src="/assets/logo.png" width="40" height="36" alt="" /></span
          >${esc(nav.brand)}</a
        >
        <a href="#packages">${esc(nav.packages)}</a>
        <a href="#booking">${esc(nav.howToBook)}</a>
        <a href="#contact">${esc(nav.contact)}</a>
        ${renderLanguageSwitcher(locale, dict)}
        <a class="btn" href="${helpLink}" target="_blank" rel="noopener">${esc(nav.whatsapp)}</a>
      </nav>
    </header>
    <main id="top">
      <div class="w hero">
        <div class="hero-copy">
          <p class="eyebrow">${esc(hero.eyebrow)}</p>
          <h1>${esc(hero.title)}</h1>
          <p class="lead">${esc(hero.lead)}</p>
          <p class="hero-actions">
            <a class="btn" href="#packages">${esc(hero.cta)}${arrowIcon}</a>
          </p>
          <ul class="hero-highlights">
            ${heroHighlights}
          </ul>
        </div>
        <div class="logo">
          <img src="/assets/logo.png" width="560" height="502" alt="${esc(hero.logoAlt)}" />
        </div>
      </div>
      <section class="showcase">
        <div class="w">
          <div class="section-head">
            <p class="eyebrow">${esc(showcase.eyebrow)}</p>
            <h2>${esc(showcase.title)}</h2>
            <p class="lead">${esc(showcase.lead)}</p>
          </div>
          <figure class="showcase-figure">
            <img
              src="/assets/malaysia-wonders.webp"
              width="1448"
              height="1086"
              loading="lazy"
              decoding="async"
              alt="${esc(showcase.alt)}"
            />
          </figure>
        </div>
      </section>
      <section id="packages" class="alt">
        <div class="w">
          <div class="section-head">
            <p class="eyebrow">${esc(packages.eyebrow)}</p>
            <h2>${esc(packages.title)}</h2>
            <p class="lead">${esc(packages.lead)}</p>
          </div>
          <div class="grid">
            ${packageCards}
          </div>
        </div>
      </section>
      <section>
        <div class="w">
          <div class="section-head">
            <p class="eyebrow">${esc(shortTrips.eyebrow)}</p>
            <h2>${esc(shortTrips.title)}</h2>
          </div>
          <div class="grid">
            ${shortTripCards}
          </div>
        </div>
      </section>
      <section class="alt">
        <div class="w">
          <div class="section-head">
            <p class="eyebrow">${esc(destinations.eyebrow)}</p>
            <h2>${esc(destinations.title)}</h2>
            <p class="lead">${esc(destinations.lead)}</p>
          </div>
          <div class="chips">
              ${destinationChips}
          </div>
        </div>
      </section>
      <section id="booking">
        <div class="w">
          <div class="section-head">
            <p class="eyebrow">${esc(booking.eyebrow)}</p>
            <h2>${esc(booking.title)}</h2>
          </div>
          <ol>
            ${steps}
          </ol>
          <p class="lead">${warning}</p>
        </div>
      </section>
    </main>
    <footer id="contact">
      <div class="w grid">
        <div>
          <h2>${esc(footer.brand)}</h2>
          ${esc(footer.tagline)}
        </div>
        <div>
          <h3>${esc(footer.name)}</h3>
          ${esc(footer.role)}
        </div>
        <div>
          <h3>${esc(footer.contact)}</h3>
          <a href="${helpLink}" target="_blank" rel="noopener">${esc(footer.whatsapp)} <bdi dir="ltr">${esc(CONTACT.phoneDisplay)}</bdi></a><br /><a href="mailto:${CONTACT.email}" dir="ltr">${esc(CONTACT.email)}</a>
        </div>
      </div>
    </footer>
    <a class="btn float" href="${helpLink}" target="_blank" rel="noopener">${esc(float.cta)}</a>
  </body>
</html>
`;
}

function renderRootPage() {
  return `<!doctype html>
<html lang="en" dir="ltr">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    <title>North Star Travel</title>
    <meta name="robots" content="noindex" />
    <link rel="canonical" href="${SITE_ORIGIN}/en/" />
    <link rel="alternate" hreflang="en" href="${SITE_ORIGIN}/en/" />
    <link rel="alternate" hreflang="ar" href="${SITE_ORIGIN}/ar/" />
    <link rel="alternate" hreflang="ms" href="${SITE_ORIGIN}/ms/" />
    <link rel="alternate" hreflang="x-default" href="${SITE_ORIGIN}/en/" />
    <link rel="stylesheet" href="/assets/styles.css" />
    <script>
      (function () {
        try {
          var saved = window.localStorage.getItem('tour.northstars.locale');
          if (saved === 'en' || saved === 'ar' || saved === 'ms') {
            window.location.replace('/' + saved + '/');
          }
        } catch (error) {
          /* storage unavailable – the meta refresh below still sends visitors to /en/ */
        }
      })();
    </script>
    <meta http-equiv="refresh" content="0; url=/en/" />
  </head>
  <body>
    <main class="w" style="padding-block: 48px">
      <h1>North Star Travel</h1>
      <p class="lead">Choose your language:</p>
      <ul>
        <li><a href="/en/" lang="en" hreflang="en">English</a></li>
        <li><a href="/ar/" lang="ar" hreflang="ar">العربية</a></li>
        <li><a href="/ms/" lang="ms" hreflang="ms">Bahasa Melayu</a></li>
      </ul>
    </main>
  </body>
</html>
`;
}

function write(file, content) {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, content, 'utf8');
  console.log('wrote', file.slice(SITE_ROOT.length + 1).replaceAll('\\', '/'));
}

for (const locale of LOCALE_CODES) {
  write(join(SITE_ROOT, locale, 'index.html'), renderPage(locale));
}
write(join(SITE_ROOT, 'index.html'), renderRootPage());
