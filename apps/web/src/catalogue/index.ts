// =========================================================
// Alyafie Travel catalogue – single source of truth
// =========================================================
// Every bookable product of the Travel business lives here once:
// 9 Malaysia-only travel packages + 3 second-home packages + 6 standalone
// bookable services (plus 9 on-request services). The homepage search, the
// package listings, the service cards and the booking wizard all consume it.
//
// Prices are MYR. All calculations (seasonality, deposits, currency,
// references) stay in @northstars/travel-core.
import type { PaymentLinks } from '@northstars/travel-core';

export type CountryKey = 'malaysia';

export interface Country {
  key: CountryKey;
  label: string;
}

export const COUNTRIES: readonly Country[] = [{ key: 'malaysia', label: 'ماليزيا' }];

export type PriceUnit = 'person' | 'two-travellers' | 'car' | 'day' | 'product';

/** One inclusion line with its legacy icon (lucide name). */
export interface Inclusion {
  label: string;
  icon: string;
  /** When true, the line is rendered as the package's main attraction. */
  highlight?: boolean;
}

interface ProductBase {
  id: string;
  /** Arabic source title (dictionary key). */
  title: string;
  /** Arabic source subtitle shown under the title. */
  subtitle?: string;
  /** Arabic source description. */
  description?: string;
  /** Price in MYR; null for on-request services. */
  myr: number | null;
  /** What the price refers to (rendered as / للشخص etc.). */
  priceUnit?: PriceUnit;
  /** Current stock quantity (admin-managed via D1). null = unmanaged/unlimited. */
  stock?: number | null;
  includes: readonly Inclusion[];
  icon?: string;
}

export interface PackageProduct extends ProductBase {
  kind: 'package';
  country: CountryKey;
  cities: string;
  /** Optional second info line (legacy card layout). */
  location?: string;
  badge?: string;
  tier?: string;
  featured?: boolean;
  /**
   * Which business sells the package. `second-home` packages belong to
   * Alyafie Ventures (Second Home Explore Package) and are hidden from the
   * Travel listings and booking wizard.
   */
  segment?: 'travel' | 'second-home';
}

export interface ServiceProduct extends ProductBase {
  kind: 'service';
  /** Bookable online (fixed price) or on request (quote). */
  category: 'bookable' | 'quote';
  myr: number | null;
}

export type TravelProduct = PackageProduct | ServiceProduct;

const inc = (label: string, icon: string, highlight?: boolean): Inclusion => ({
  label,
  icon,
  ...(highlight ? { highlight } : {})
});

// International airfare is never baked into the package price and we do not
// sell air tickets. Make that explicit on every card so there is no surprise.
const FLIGHTS_NOT_INCLUDED = inc(
  'الطيران الدولي غير مشمول — لا نبيع تذاكر الطيران، ويمكنكم حجزها بأنفسكم',
  'plane'
);

const STANDARD_INCLUDES: readonly Inclusion[] = [
  inc('فندق', 'building-2'),
  inc('شريحة إنترنت', 'sim-card'),
  inc('سائق خاص وجولات سياحية', 'car'),
  inc('استقبال وتوديع من المطار', 'user-check'),
  FLIGHTS_NOT_INCLUDED
];

export const PACKAGES: readonly PackageProduct[] = [
  // ---- Malaysia ----
  {
    id: 'malaysia-0',
    kind: 'package',
    country: 'malaysia',
    title: '7 أيام / 6 ليالٍ',
    cities: 'سيلانجور · بينانج · كوالالمبور',
    myr: 4900,
    priceUnit: 'two-travellers',
    stock: 50,
    includes: STANDARD_INCLUDES
  },
  {
    id: 'malaysia-1',
    kind: 'package',
    country: 'malaysia',
    title: '8 أيام / 7 ليالٍ',
    cities: 'سيلانجور · لنكاوي · كوالالمبور',
    myr: 5900,
    priceUnit: 'two-travellers',
    stock: 40,
    includes: STANDARD_INCLUDES
  },
  {
    id: 'malaysia-2',
    kind: 'package',
    country: 'malaysia',
    title: '10 أيام / 9 ليالٍ',
    cities: 'سيلانجور · لنكاوي · بينانج · كوالالمبور',
    myr: 7900,
    priceUnit: 'two-travellers',
    badge: 'الأكثر شمولًا',
    featured: true,
    stock: 30,
    includes: STANDARD_INCLUDES
  },
  {
    id: 'malaysia-3',
    kind: 'package',
    country: 'malaysia',
    title: 'جولة كوالالمبور اليومية',
    cities: 'أبراج بتروناس · Batu Caves · ميدان مرديكا',
    myr: 180,
    priceUnit: 'person',
    badge: 'أرخص بداية',
    stock: 100,
    includes: [
      inc('نقل خاص من الفندق وإليه', 'car'),
      inc('مرشد ناطق بالعربية', 'user-check'),
      inc('أبرز معالم المدينة في 8 ساعات', 'map-pin')
    ]
  },
  {
    id: 'malaysia-4',
    kind: 'package',
    country: 'malaysia',
    title: 'استقبال وتوديع من المطار',
    cities: 'KLIA / KLIA2 · الفندق في كوالالمبور',
    myr: 150,
    priceUnit: 'car',
    stock: 200,
    includes: [
      inc('متوفر 24/7', 'clock-4'),
      inc('سائق يترقبكم عند باب الوصول', 'user-check'),
      inc('سيارة مكيفة خاصة', 'car')
    ]
  },
  {
    id: 'malaysia-5',
    kind: 'package',
    country: 'malaysia',
    title: 'هروب إلى لنكاوي – 3 أيام / 2 ليلة',
    cities: 'لنكاوي · شاطئ بينانغ · جسر السماء',
    myr: 1200,
    priceUnit: 'two-travellers',
    stock: 60,
    includes: [
      inc('فندق 3 نجوم', 'building-2'),
      inc('نقل خاص وجولات', 'car'),
      inc('استقبال من المطار', 'user-check')
    ]
  },
  {
    id: 'malaysia-6',
    kind: 'package',
    country: 'malaysia',
    segment: 'second-home',
    title: 'باقة الاستكشاف',
    cities: 'خطة رمزية لأول مشوار',
    myr: 10,
    badge: 'عرض تجريبي',
    featured: true,
    stock: 500,
    includes: [
      inc('استشارة أولية عبر واتساب', 'check'),
      inc('تخطيط مبدئي لمسار الرحلة', 'check'),
      inc('عرض مبدئي للفنادق والأنشطة', 'check')
    ]
  },
  {
    id: 'malaysia-7',
    kind: 'package',
    country: 'malaysia',
    segment: 'second-home',
    title: 'جولة استكشاف السكن الثاني',
    cities: 'كوالالمبور · سيلانجور · بينانج · لنكاوي',
    myr: 2500,
    priceUnit: 'two-travellers',
    badge: 'جولة استكشاف',
    stock: 30,
    includes: [
      inc('فندق', 'building-2'),
      inc('شريحة إنترنت', 'sim-card'),
      inc('سائق خاص وجولات استكشاف للسكن الثاني', 'car'),
      inc('استقبال وتوديع من المطار', 'user-check'),
      FLIGHTS_NOT_INCLUDED
    ]
  },
  {
    id: 'malaysia-8',
    kind: 'package',
    country: 'malaysia',
    segment: 'second-home',
    title: 'باقة الجولة الإسلامية – 7 أيام / 6 ليالٍ',
    cities: 'كوالالمبور · مساجد مختارة · مأكولات الشوارع',
    myr: 2200,
    priceUnit: 'person',
    badge: 'الحد الأدنى 4 أفراد',
    stock: 40,
    includes: [
      inc('فندق قريب من المساجد', 'building-2'),
      inc('شريحة إنترنت', 'sim-card'),
      inc('سائق خاص وجولات يومية', 'car'),
      inc('صلاة في مسجد مختلف كل يوم', 'map-pin', true),
      inc('مأكولات شوارع حلال وجولات حرة', 'check'),
      inc('استقبال وتوديع من المطار', 'user-check'),
      FLIGHTS_NOT_INCLUDED
    ]
  },

  {
    id: 'malaysia-9',
    kind: 'package',
    country: 'malaysia',
    tier: 'المدن والتلال',
    title: 'قلب ماليزيا العائلي – 5 أيام / 4 ليالٍ',
    cities: 'كوالالمبور · بوتراجايا · جنتنغ هايلاندز · صنواي لاجون',
    myr: 3900,
    priceUnit: 'two-travellers',
    badge: 'الأفضل للعائلات',
    featured: true,
    stock: 40,
    includes: [
      inc('فندق عائلي قريب من المساجد', 'building-2'),
      inc('سيارة خاصة وسائق ناطق بالعربية', 'car'),
      inc('جولة كوالالمبور وبوتراجايا', 'map-pin'),
      inc('يوم في جنتنغ هايلاندز ويوم في صنواي لاجون', 'check'),
      inc('شريحة إنترنت', 'sim-card'),
      FLIGHTS_NOT_INCLUDED
    ]
  },
  {
    id: 'malaysia-10',
    kind: 'package',
    country: 'malaysia',
    tier: 'المرتفعات والساحل',
    title: 'المرتفعات والساحل – 6 أيام / 5 ليالٍ',
    cities: 'كاميرون هايلاندز · ميلاكا · بورت ديكسون',
    myr: 4600,
    priceUnit: 'two-travellers',
    badge: 'طبيعة وهدوء',
    stock: 35,
    includes: [
      inc('فندق وإفطار', 'building-2'),
      inc('سيارة خاصة وسائق ناطق بالعربية', 'car'),
      inc('جولات المزارع والشاي في كاميرون', 'map-pin'),
      inc('جولة ميلاكا التاريخية', 'map-pin'),
      inc('شريحة إنترنت', 'sim-card'),
      FLIGHTS_NOT_INCLUDED
    ]
  },
  {
    id: 'malaysia-11',
    kind: 'package',
    country: 'malaysia',
    tier: 'الشمال والجزر',
    title: 'الشمال والجزر – 8 أيام / 7 ليالٍ',
    cities: 'بينانغ · لنكاوي · ريدانغ',
    myr: 6200,
    priceUnit: 'two-travellers',
    badge: 'الأكثر طلبًا للعائلات',
    stock: 30,
    includes: [
      inc('فندق وإفطار', 'building-2'),
      inc('سيارة خاصة وسائق ناطق بالعربية', 'car'),
      inc('جولات بينانغ ولنكاوي', 'map-pin'),
      inc('ترتيب التنقلات الداخلية بين الجزر حسب الجدول', 'car'),
      inc('شريحة إنترنت', 'sim-card'),
      FLIGHTS_NOT_INCLUDED
    ]
  }
];

export const SERVICES: readonly ServiceProduct[] = [
  {
    id: 'services-0',
    kind: 'service',
    category: 'bookable',
    title: 'جولة الطعام الحلال',
    subtitle: 'كوالالمبور · مرشد عربي',
    description: 'تذوق أشهر المطاعم الحلال مع مرشد عربي في كوالالمبور.',
    myr: 250,
    priceUnit: 'person',
    stock: 100,
    icon: 'utensils-crossed',
    includes: []
  },
  {
    id: 'services-1',
    kind: 'service',
    category: 'bookable',
    title: 'سائق خاص ليوم كامل',
    subtitle: 'كوالالمبور وما حولها',
    description: 'سيارة مكيفة وسائق مرن طوال اليوم حسب برنامجكم.',
    myr: 300,
    priceUnit: 'car',
    stock: 50,
    icon: 'car',
    includes: []
  },
  {
    id: 'services-2',
    kind: 'service',
    category: 'bookable',
    title: 'تخطيط رحلة مخصص',
    subtitle: 'عبر واتساب',
    description: 'خطة سفر مفصلة يومًا بيوم، تُخصم قيمتها عند الحجز الكامل.',
    myr: 199,
    stock: 200,
    icon: 'map-pin',
    includes: []
  },
  {
    id: 'services-3',
    kind: 'service',
    category: 'bookable',
    title: 'شريحة إنترنت (eSIM)',
    subtitle: 'تسليم رقمي فوري',
    description: 'إنترنت فور الوصول لجميع أفراد العائلة.',
    myr: 50,
    stock: 1000,
    icon: 'smartphone',
    includes: []
  },
  {
    id: 'services-4',
    kind: 'service',
    category: 'bookable',
    title: 'تأمين سفر – 30 يومًا',
    subtitle: 'لكل مسافر',
    description: 'تغطية سفر بالتعاون مع شركة تأمين معتمدة.',
    myr: 120,
    stock: 500,
    icon: 'shield-check',
    includes: []
  },
  {
    id: 'services-5',
    kind: 'service',
    category: 'bookable',
    title: 'مرشدة سياحية للنساء فقط',
    subtitle: 'كوالالمبور وما حولها',
    description: 'مرشدة عربية محترفة للمجموعات النسائية والرحلات العائلية النسائية.',
    myr: 450,
    priceUnit: 'day',
    stock: 30,
    icon: 'user-round',
    includes: []
  },
  {
    id: 'services-6',
    kind: 'service',
    category: 'quote',
    title: 'مرشد لمدوني الطعام العالميين',
    description:
      'جولات تذوق وتصوير في مطاعم كوالالمبور مع خبير محلي لمدوني الطعام وصناع المحتوى من خارج ماليزيا.',
    myr: null,
    stock: 100,
    icon: 'camera',
    includes: []
  },
  {
    id: 'services-7',
    kind: 'service',
    category: 'quote',
    title: 'باقة منشئي المحتوى',
    description: 'مواقع تصوير مميزة، مرشد يعرف أفضل الزوايا والأوقات، وتنسيق كامل ليوم تصوير.',
    myr: null,
    stock: 100,
    icon: 'clapperboard',
    includes: []
  },
  {
    id: 'services-8',
    kind: 'service',
    category: 'quote',
    title: 'حجز فندق فقط',
    description: 'فنادق مختارة بمعايير حلال وقرب من المساجد، دون باقة كاملة.',
    myr: null,
    stock: 1000,
    icon: 'building-2',
    includes: []
  },
  {
    id: 'services-10',
    kind: 'service',
    category: 'quote',
    title: 'خدمات الطلاب',
    description: 'استقبال، سكن، وتجديد التأشيرة للطلاب في ماليزيا.',
    myr: null,
    stock: 100,
    icon: 'graduation-cap',
    includes: []
  },
  {
    id: 'services-11',
    kind: 'service',
    category: 'quote',
    title: 'الاستقرار والسكن',
    description: 'بحث سكن، مدارس، وإجراءات الإقامة لعائلتكم.',
    myr: null,
    stock: 100,
    icon: 'home',
    includes: []
  },
  {
    id: 'services-12',
    kind: 'service',
    category: 'quote',
    title: 'المساعدة في التأشيرات',
    description: 'إرشاد وتجهيز مستندات التأشيرة خطوة بخطوة.',
    myr: null,
    stock: 100,
    icon: 'stamp',
    includes: []
  },
  {
    id: 'services-13',
    kind: 'service',
    category: 'quote',
    title: 'سفر الشركات والفعاليات',
    description: 'تنظيم رحلات العمل والفعاليات بفواتير رسمية.',
    myr: null,
    stock: 100,
    icon: 'briefcase',
    includes: []
  },
  {
    id: 'services-14',
    kind: 'service',
    category: 'quote',
    title: 'كونسيرج شهر العسل',
    description: 'ترتيبات رومانسية كاملة: فنادق، مطاعم، وجلسة تصوير.',
    myr: null,
    stock: 100,
    icon: 'heart',
    includes: []
  },
  {
    id: 'services-15',
    kind: 'service',
    category: 'quote',
    title: 'بطاقات الهدايا',
    description: 'أهدوا رحلة أو خدمة لمن تحبون، بقيمة تختارونها.',
    myr: null,
    stock: 1000,
    icon: 'gift',
    includes: []
  }
];

export const CATALOGUE: readonly TravelProduct[] = [...PACKAGES, ...SERVICES];

/** Travel packages only – second-home explorer packages belong to Ventures. */
export const TRAVEL_PACKAGES: readonly PackageProduct[] = PACKAGES.filter(
  (product) => product.segment !== 'second-home'
);

/** Second-home explorer packages sold by Alyafie Ventures (Second Home Explore Package). */
export const SECOND_HOME_PACKAGES: readonly PackageProduct[] = PACKAGES.filter(
  (product) => product.segment === 'second-home'
);

/** The 15 bookable Travel products: 9 Malaysia packages + 6 fixed-price services. */
export const BOOKABLE_PRODUCTS: readonly TravelProduct[] = CATALOGUE.filter((product) =>
  product.kind === 'package' ? product.segment !== 'second-home' : product.category === 'bookable'
);

export function productById(id: string): TravelProduct | undefined {
  return CATALOGUE.find((product) => product.id === id);
}

export function packagesByCountry(country: CountryKey): readonly PackageProduct[] {
  return TRAVEL_PACKAGES.filter((product) => product.country === country);
}

/** Unique package titles in catalogue order – the search "package type" options. */
export const PACKAGE_TYPES: readonly string[] = [...new Set(TRAVEL_PACKAGES.map((p) => p.title))];

/** Homepage destination option → country (legacy options kept). */
export const DESTINATION_COUNTRIES: Record<string, CountryKey | 'all'> = {
  ماليزيا: 'malaysia',
  كوالالمبور: 'malaysia',
  بوتراجايا: 'malaysia',
  'جنتنغ هايلاندز': 'malaysia',
  'صنواي لاجون': 'malaysia',
  'كاميرون هايلاندز': 'malaysia',
  ميلاكا: 'malaysia',
  'بورت ديكسون': 'malaysia',
  بينانج: 'malaysia',
  لنكاوي: 'malaysia',
  ريدانغ: 'malaysia',
  بورنيو: 'malaysia',
  'كوتا كينابالو': 'malaysia',
  'جميع الوجهات': 'all'
};

// ---- Payments ----
// Exact Stripe Payment Links from the legacy booking module.
export const PAYMENT_LINKS: PaymentLinks = {
  byPackage: {
    'malaysia-0:full': 'https://buy.stripe.com/00wdRb2UxfMpdgs0rScjS00',
    'malaysia-0:deposit': 'https://buy.stripe.com/28E00l3YB1Vz7W8b6wcjS01',
    'malaysia-1:full': 'https://buy.stripe.com/4gM4gB2UxdEh3FS7UkcjS02',
    'malaysia-1:deposit': 'https://buy.stripe.com/4gM3cx3YB1Vz7W80rScjS03',
    'malaysia-2:full': 'https://buy.stripe.com/dRm8wRfHj57Lcco0rScjS04',
    'malaysia-2:deposit': 'https://buy.stripe.com/3cI5kF3YB57Lekw0rScjS05',
    'malaysia-3:full': 'https://buy.stripe.com/14AbJ352F57Lekw3E4cjS0q',
    'malaysia-4:full': 'https://buy.stripe.com/dRm3cxeDf1Vz1xK8YocjS0r',
    'malaysia-5:full': 'https://buy.stripe.com/eVqfZj8eR0Rv6S46QgcjS0s',
    'malaysia-5:deposit': 'https://buy.stripe.com/3cI9AV0Mp2ZD90c7UkcjS0t',
    'malaysia-6:full': 'https://buy.stripe.com/cNicN7eDf43H5O0gqQcjS0p',
    'services-0:full': 'https://buy.stripe.com/dRm3cx66JdEhb8kfmMcjS0C',
    'services-1:full': 'https://buy.stripe.com/5kQ6oJ52FeIl90c2A0cjS0D',
    'services-2:full': 'https://buy.stripe.com/7sYfZjfHjbw92BO3E4cjS0E',
    'services-3:full': 'https://buy.stripe.com/9B65kFdzb9o12BO3E4cjS0F',
    'services-4:full': 'https://buy.stripe.com/14AfZj1Qt2ZDccob6wcjS0G',
    'services-5:full': 'https://buy.stripe.com/fZu6oJamZdEhb8k3E4cjS0I'
  }
};

export const WHATSAPP = 'https://wa.me/601157829925';

export function whatsappHref(message: string): string {
  return WHATSAPP + '?text=' + encodeURIComponent(message);
}
