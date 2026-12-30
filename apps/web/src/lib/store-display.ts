// Display helpers for store products: locale fallback and detail links.
import type { Locale } from '@northstars/i18n';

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
  if (locale === 'ar') {
    return { name: product.nameAr || '', description: product.descriptionAr || '' };
  }
  if (locale === 'ms') {
    return {
      name: product.nameMs || product.nameEn || product.nameAr || '',
      description: product.descriptionMs || product.descriptionEn || product.descriptionAr || ''
    };
  }
  return {
    name: product.nameEn || product.nameAr || '',
    description: product.descriptionEn || product.descriptionAr || ''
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
