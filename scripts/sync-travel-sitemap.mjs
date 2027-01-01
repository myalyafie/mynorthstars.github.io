// Keeps the Malaysia-only travel content hub URLs (destinations, cities,
// places, hotels, offers, blog articles and the info pages) in the static
// sitemap. Idempotent: run after editing apps/web/src/content/travel/*.ts.
// Also removes stale travel URLs that are no longer generated (for example
// outbound destinations retired when Travel became Malaysia-only).
//
// Usage: node scripts/sync-travel-sitemap.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const sitemapPath = resolve(root, 'apps/web/public/sitemap.xml');
const contentDir = resolve(root, 'apps/web/src/content/travel');

const destinationsSrc = readFileSync(resolve(contentDir, 'destinations.ts'), 'utf8');
const placesSrc = readFileSync(resolve(contentDir, 'places.ts'), 'utf8');
const articlesSrc = readFileSync(resolve(contentDir, 'articles.ts'), 'utf8');

const [destBlock, citiesBlock] = destinationsSrc.split('export const CITIES');
const [articlesBlock] = articlesSrc.split('export const OFFERS');
const [attractionsBlock, restOfPlaces] = placesSrc.split('export const RESTAURANTS');
const [restaurantsBlock, mallsAndHotels] = restOfPlaces.split('export const MALLS');
const [mallsBlock, hotelsBlock] = mallsAndHotels.split('export const HOTELS');

const destSlugs = [...(destBlock || '').matchAll(/^\s{4}slug: '([^']+)'/gm)]
  .map((m) => m[1])
  .filter((slug) => slug === 'malaysia');
const cities = [
  ...(citiesBlock || '').matchAll(/^\s{4}slug: '([^']+)',\s*\n\s{4}country: '([^']+)'/gm)
]
  .map((m) => ({ slug: m[1], country: m[2] }))
  .filter((c) => c.country === 'malaysia');

const malaysiaPoiSlugs = (block) =>
  [
    ...(block || '').matchAll(
      /^\s{4}slug: '([^']+)',\s*\n\s{4}type: '[^']+',\s*\n\s{4}country: '([^']+)'/gm
    )
  ]
    .filter((m) => m[2] === 'malaysia')
    .map((m) => m[1]);

const poiSlugs = [
  ...malaysiaPoiSlugs(attractionsBlock),
  ...malaysiaPoiSlugs(restaurantsBlock),
  ...malaysiaPoiSlugs(mallsBlock)
];
const hotelSlugs = [
  ...(hotelsBlock || '').matchAll(/^\s{4}slug: '([^']+)',\s*\n\s{4}country: '([^']+)'/gm)
]
  .filter((m) => m[2] === 'malaysia')
  .map((m) => m[1]);
const MALAYSIA_ARTICLES = new Set([
  'best-time-to-visit-malaysia',
  'halal-food-guide-malaysia',
  'langkawi-honeymoon-guide',
  'kuala-lumpur-family-itinerary',
  'malaysia-visa-guidance'
]);
const articleSlugs = [...(articlesBlock || '').matchAll(/^\s{4}slug: '([^']+)'/gm)]
  .map((m) => m[1])
  .filter((slug) => MALAYSIA_ARTICLES.has(slug));

const paths = new Set([
  '/travel/',
  '/destinations/',
  '/offers/',
  '/blog/',
  '/travel-info/',
  '/booking-terms/',
  '/credentials/',
  '/restaurant/'
]);
for (const slug of destSlugs) {
  paths.add(`/destinations/${slug}/`);
  paths.add(`/offers/${slug}/`);
}
for (const c of cities) paths.add(`/destinations/${c.country}/${c.slug}/`);
for (const slug of poiSlugs) paths.add(`/places/${slug}/`);
for (const slug of hotelSlugs) paths.add(`/hotels/${slug}/`);
for (const slug of articleSlugs) paths.add(`/blog/${slug}/`);

const sitemapPathRegex =
  /<loc>https:\/\/alyafie\.my(?:\/en|\/ms)?(\/(?:destinations|offers|places|hotels|blog)\/[^<]*)<\/loc>/;
const linePath = (line) => {
  const match = line.match(sitemapPathRegex);
  return match ? match[1] : null;
};

const sitemap = readFileSync(sitemapPath, 'utf8');
const kept = sitemap.split('\n').filter((line) => {
  const path = linePath(line);
  return !path || paths.has(path);
});
let next = kept.join('\n');

const altLinks = (path) =>
  `<xhtml:link rel="alternate" hreflang="ar" href="https://alyafie.my${path}"/>` +
  `<xhtml:link rel="alternate" hreflang="en" href="https://alyafie.my/en${path}"/>` +
  `<xhtml:link rel="alternate" hreflang="ms" href="https://alyafie.my/ms${path}"/>` +
  `<xhtml:link rel="alternate" hreflang="x-default" href="https://alyafie.my${path}"/>`;

const entries = [];
for (const path of [...paths].sort()) {
  for (const loc of ['', '/en', '/ms']) {
    entries.push(`  <url><loc>https://alyafie.my${loc}${path}</loc>${altLinks(path)}</url>`);
  }
}

const missing = entries.filter((line) => {
  const loc = line.match(/<loc>([^<]+)<\/loc>/)?.[1];
  return loc && !next.includes(`<loc>${loc}</loc>`);
});

if (missing.length) next = next.replace('</urlset>', missing.join('\n') + '\n</urlset>');
if (next !== sitemap) writeFileSync(sitemapPath, next);
console.log(
  `Sitemap travel URLs: ${paths.size} paths, ${missing.length} added, ${
    sitemap.split('\n').length - kept.length
  } stale lines removed.`
);
