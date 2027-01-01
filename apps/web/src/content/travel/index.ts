// Travel content hub — aggregate exports + lookups.
// Kept free of path-alias imports so scripts can import it directly.
import { ARTICLES as ALL_ARTICLES, OFFERS as ALL_OFFERS } from './articles';
import { CITIES as ALL_CITIES, DESTINATIONS as ALL_DESTINATIONS } from './destinations';
import {
  ATTRACTIONS as ALL_ATTRACTIONS,
  HOTELS as ALL_HOTELS,
  MALLS as ALL_MALLS,
  RESTAURANTS as ALL_RESTAURANTS
} from './places';

export * from './types';
export * from './info';

// Alyafie Travel operates strictly inside Malaysia. The raw files still keep
// older editorial entries, but nothing outside Malaysia is exported into
// routes, search, sitemap or the chatbot knowledge snapshot.
export const DESTINATIONS = ALL_DESTINATIONS.filter((d) => d.slug === 'malaysia');
export const CITIES = ALL_CITIES.filter((c) => c.country === 'malaysia');
export const ATTRACTIONS = ALL_ATTRACTIONS.filter((p) => p.country === 'malaysia');
export const RESTAURANTS = ALL_RESTAURANTS.filter((p) => p.country === 'malaysia');
export const MALLS = ALL_MALLS.filter((p) => p.country === 'malaysia');
export const HOTELS = ALL_HOTELS.filter((h) => h.country === 'malaysia');
export const OFFERS = ALL_OFFERS.filter((o) => o.country === 'malaysia');
const MALAYSIA_ARTICLE_SLUGS = new Set([
  'best-time-to-visit-malaysia',
  'halal-food-guide-malaysia',
  'langkawi-honeymoon-guide',
  'kuala-lumpur-family-itinerary',
  'malaysia-visa-guidance'
]);
export const ARTICLES = ALL_ARTICLES.filter((a) => MALAYSIA_ARTICLE_SLUGS.has(a.slug));

export const ALL_POIS = [...ATTRACTIONS, ...RESTAURANTS, ...MALLS] as const;

export function getDestination(slug: string) {
  return DESTINATIONS.find((d) => d.slug === slug);
}

export function getCity(country: string, slug: string) {
  return CITIES.find((c) => c.country === country && c.slug === slug);
}

export function citiesByCountry(country: string) {
  return CITIES.filter((c) => c.country === country);
}

export function getPoi(slug: string) {
  return ALL_POIS.find((p) => p.slug === slug);
}

export function getHotel(slug: string) {
  return HOTELS.find((h) => h.slug === slug);
}

export function getArticle(slug: string) {
  return ARTICLES.find((a) => a.slug === slug);
}

export function getOffer(slug: string) {
  return OFFERS.find((o) => o.slug === slug);
}

export function getOffersByCountry(country: string) {
  return OFFERS.filter((o) => o.country === country);
}

export function hotelsByCity(city: string) {
  return HOTELS.filter((h) => h.city === city);
}

export function poisByCity(city: string, type?: 'attraction' | 'restaurant' | 'mall') {
  return ALL_POIS.filter((p) => p.city === city && (!type || p.type === type));
}

export function poisByCountry(country: string, type?: 'attraction' | 'restaurant' | 'mall') {
  return ALL_POIS.filter((p) => p.country === country && (!type || p.type === type));
}

export function hotelsByCountry(country: string) {
  return HOTELS.filter((h) => h.country === country);
}

/** Every travel content path (without locale prefix or trailing slash). */
export function allTravelContentPaths(): string[] {
  const paths = [
    'destinations',
    'offers',
    'blog',
    'travel-info',
    'booking-terms',
    'credentials',
    'search'
  ];
  for (const d of DESTINATIONS) {
    paths.push(`destinations/${d.slug}`);
    paths.push(`offers/${d.slug}`);
  }
  for (const c of CITIES) paths.push(`destinations/${c.country}/${c.slug}`);
  for (const p of ALL_POIS) paths.push(`places/${p.slug}`);
  for (const h of HOTELS) paths.push(`hotels/${h.slug}`);
  for (const a of ARTICLES) paths.push(`blog/${a.slug}`);
  return paths;
}
