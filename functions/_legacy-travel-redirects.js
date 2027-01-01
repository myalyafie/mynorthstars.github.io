// Legacy outbound Travel URLs retired in the Malaysia-only realignment.
// The Pages middleware 301-redirects these (and their /en, /ms variants) to the
// matching /travel/ page. Keep in sync with scripts/sync-travel-sitemap.mjs.
export const FOREIGN_TRAVEL_COUNTRIES = [
  "indonesia",
  "thailand",
  "singapore",
  "turkey",
  "maldives",
  "sri-lanka",
  "vietnam",
  "egypt",
  "china",
  "united-kingdom",
  "russia"
];

export const FOREIGN_TRAVEL_PLACES = [
  "ubud-rice-terraces",
  "tanah-lot",
  "grand-palace-bangkok",
  "phi-phi-islands",
  "doi-suthep-temple",
  "gardens-by-the-bay",
  "sentosa-island",
  "hagia-sophia",
  "cappadocia-balloons",
  "blue-mosque",
  "giza-pyramids",
  "great-wall",
  "the-bund",
  "big-ben",
  "red-square",
  "hermitage-museum",
  "halal-bangkok",
  "halal-istanbul",
  "abu-tarek-koshary",
  "centralworld-bangkok",
  "shoppes-marina-bay-sands"
];

export const FOREIGN_TRAVEL_HOTELS = [
  "shangri-la-bangkok",
  "marina-bay-sands",
  "hilton-istanbul-bosphorus"
];

export const FOREIGN_TRAVEL_ARTICLES = [
  "thailand-halal-travel"
];
