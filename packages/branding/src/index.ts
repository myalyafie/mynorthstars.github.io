// Alyafie Group brand definitions.
//
// The corporate hierarchy lives here, once:
//   Alyafie Group (parent)
//   ├── Alyafie Travel
//   ├── Al-Gharamah Medical Tourism
//   ├── Alyafie eCommerce
//   └── Alyafie Ventures
//
// Colours come from the brand palette; `accent` is the per-business highlight colour.

export type BusinessKey = 'travel' | 'medical' | 'ecommerce' | 'ventures';
export type BrandKey = 'group' | BusinessKey;

export interface Brand {
  key: BrandKey;
  /** English brand name, used in the header and tabs. */
  name: string;
  /** Arabic descriptor of the business. */
  descriptor: string;
  /** Short positioning line. */
  tagline: string;
  /** Route of the brand's home page. */
  href: string;
  /** Lucide icon name. */
  icon: string;
  /** Highlight colour (from the brand palette). */
  accent: string;
  /** Public path of the brand's logo. */
  logo: string;
}

export const GROUP: Brand = {
  key: 'group',
  name: 'Alyafie Group',
  descriptor: 'الشركة الأم',
  tagline: 'TRAVEL · MEDICAL · ECOMMERCE · VENTURES',
  href: '/group/',
  icon: 'landmark',
  accent: '#f7941d',
  logo: '/brand/alyafie-group-mark.png'
};

// ---------- Email architecture ----------
//
// Each business owns its own mailboxes so staff only see mail for the
// business they belong to. The parent (group) keeps the shared inbox:
//
//   Alyafie Group   group@
//   Alyafie Travel   t.info@  t.sales@  t.contact@
//   Al-Gharamah Medical Tourism   m.info@  m.sales@  m.contact@
//   Alyafie eCommerce e.info@ e.sales@  e.contact@
//   Alyafie Ventures v.info@  v.sales@  v.contact@
//
// The old generic addresses (info@, sales@, contact@, travel@, ecommerce@,
// venture@) are retired.

export type EmailKind = 'info' | 'sales' | 'contact';

export interface BrandEmails {
  readonly info: string;
  readonly sales: string;
  readonly contact: string;
}

// Email domain is read at build time from NEXT_PUBLIC_EMAIL_DOMAIN so the
// whole site can switch to @alyafie.my with a rebuild, without editing code.
export const EMAIL_DOMAIN =
  (typeof process !== 'undefined' &&
    process.env &&
    process.env.NEXT_PUBLIC_EMAIL_DOMAIN &&
    process.env.NEXT_PUBLIC_EMAIL_DOMAIN.trim()) ||
  'northstars.my';

function mailbox(local: string): string {
  return local + '@' + EMAIL_DOMAIN;
}

/** Shared inbox for group-level mail and automated reports. */
export const GROUP_EMAIL = mailbox('group');

export const EMAILS: Record<BrandKey, BrandEmails> = {
  group: {
    info: GROUP_EMAIL,
    sales: GROUP_EMAIL,
    contact: mailbox('contact')
  },
  travel: {
    info: mailbox('t.info'),
    sales: mailbox('t.sales'),
    contact: mailbox('t.contact')
  },
  medical: {
    info: mailbox('m.info'),
    sales: mailbox('m.sales'),
    contact: mailbox('m.contact')
  },
  ecommerce: {
    info: mailbox('e.info'),
    sales: mailbox('e.sales'),
    contact: mailbox('e.contact')
  },
  ventures: {
    info: mailbox('v.info'),
    sales: mailbox('v.sales'),
    contact: mailbox('v.contact')
  }
};

/** The mailbox for a brand and purpose, e.g. emailFor('travel', 'sales'). */
export function emailFor(key: BrandKey, kind: EmailKind): string {
  return EMAILS[key][kind];
}

export const BUSINESSES: Record<BusinessKey, Brand> = {
  travel: {
    key: 'travel',
    name: 'Alyafie Travel',
    descriptor: 'السياحة والسفر',
    tagline: 'رحلات فاخرة حول العالم',
    href: '/travel/',
    icon: 'plane',
    accent: '#29abe2',
    logo: '/brand/travel-mark.png'
  },
  medical: {
    key: 'medical',
    name: 'Al-Gharamah Medical Tourism',
    descriptor: 'السياحة العلاجية',
    tagline: 'علاج موثوق في ماليزيا',
    href: '/medical/',
    icon: 'stethoscope',
    accent: '#0f766e',
    logo: '/brand/medical-mark.png'
  },
  ecommerce: {
    key: 'ecommerce',
    name: 'Alyafie eCommerce',
    descriptor: 'المتجر الإلكتروني',
    tagline: 'Yusof Product',
    href: '/ecommerce/',
    icon: 'shopping-bag',
    accent: '#146a8e',
    logo: '/brand/ecommerce-mark.png'
  },
  ventures: {
    key: 'ventures',
    name: 'Alyafie Ventures',
    descriptor: 'الاستثمار والأعمال',
    tagline: 'Yusof Business Partnership',
    href: '/ventures/',
    icon: 'briefcase',
    // AA-contrast adjusted (matches --color-gold-600); the original #b86408 fails.
    accent: '#a85a07',
    logo: '/brand/venture-mark.png'
  }
};

/** Sibling order – Alyafie Travel is the default business. */
export const BUSINESS_ORDER: readonly BusinessKey[] = [
  'travel',
  'medical',
  'ecommerce',
  'ventures'
];

export const DEFAULT_BUSINESS: BusinessKey = 'travel';

export function brandFor(key: BrandKey): Brand {
  return key === 'group' ? GROUP : BUSINESSES[key];
}

/**
 * The business a pathname belongs to. The URL is the source of truth for
 * the selected business; the group page and non-business pages belong to none.
 */
export function businessForPath(pathname: string): BusinessKey | null {
  const path = pathname.replace(/\/index\.html$/, '/');
  if (/^\/group(\.html)?(\/|$)/.test(path)) return null;
  const match = (['travel', 'medical', 'ecommerce', 'ventures'] as const).find(
    (key) => path === `/${key}` || path.startsWith(`/${key}/`)
  );
  if (match) return match;
  // Travel owns the home page; other pages (privacy, terms, guide…) belong to none.
  return path === '/' ? DEFAULT_BUSINESS : null;
}
