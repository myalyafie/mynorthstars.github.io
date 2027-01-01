// Display helpers for store products: locale fallback and detail links.
import { translate, type Locale } from '@northstars/i18n';

import { STORE_PRODUCTS } from '@/data/storeProducts';

const BUILT_PRODUCT_SLUGS = new Set(STORE_PRODUCTS.map((product) => product.slug));

/** The subset of a product needed to render its name/description. */
export interface LocalizableProductText {
  nameAr?: string;
  nameEn?: string;
  nameMs?: string;
  descriptionAr?: string;
  descriptionEn?: string;
  descriptionMs?: string;
}

/**
 * Name and description for one locale:
 *   ar → Arabic, ms → Malay when present (else English), en → English.
 * Every field falls back to Arabic as the last resort so nothing renders empty.
 */
export function getLocalizedProductText(
  product: LocalizableProductText,
  locale: Locale
): { name: string; description: string } {
  const nameAr = product.nameAr || '';
  const descriptionAr = product.descriptionAr || '';
  if (locale === 'ar') {
    return { name: nameAr, description: descriptionAr };
  }
  // Some live D1 rows (legacy seeds / admin-created products) only carry
  // Arabic copy. Translate the fallback through the dictionary instead of
  // leaking Arabic text onto the English and Malay storefronts.
  if (locale === 'ms') {
    return {
      name: product.nameMs || product.nameEn || translate(nameAr, 'ms'),
      description: product.descriptionMs || product.descriptionEn || translate(descriptionAr, 'ms')
    };
  }
  return {
    name: product.nameEn || translate(nameAr, 'en'),
    description: product.descriptionEn || translate(descriptionAr, 'en')
  };
}

/**
 * Detail-page link for a product. Products present in the build snapshot keep
 * their SEO-friendly static page. Products added later through the admin panel
 * use the generic /product/?slug= page, which loads live data without a rebuild.
 */
export function getProductHref(product: { slug: string }): string {
  if (BUILT_PRODUCT_SLUGS.has(product.slug)) return '/products/' + product.slug + '/';
  return '/product/?slug=' + encodeURIComponent(product.slug);
}
