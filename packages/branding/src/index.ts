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
// Alyafie Group is one company now, so every business shares the same general
// inboxes (no per-business prefixes):
//
//   group@    parent/company inbox and automated reports
//   info@     general information for all businesses
//   sales@    sales for all businesses
//   contact@  general contact for all businesses
//
// The old prefixed boxes (t./m./e./v. info, sales, contact) are retired.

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
  'alyafie.my';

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
    info: mailbox('info'),
    sales: mailbox('sales'),
    contact: mailbox('contact')
  },
  medical: {
    info: mailbox('info'),
    sales: mailbox('sales'),
    contact: mailbox('contact')
  },
  ecommerce: {
    info: mailbox('info'),
    sales: mailbox('sales'),
    contact: mailbox('contact')
  },
  ventures: {
    info: mailbox('info'),
    sales: mailbox('sales'),
    contact: mailbox('contact')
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
    logo: '/brand/ecommerce-mark.png?v=2'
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
    logo: '/brand/venture-mark.png?v=2'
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
