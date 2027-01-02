'use client';

import {
  ArrowRight,
  Briefcase,
  Building2,
  Camera,
  Car,
  Check,
  Clapperboard,
  Clock4,
  Gift,
  GraduationCap,
  Heart,
  Home,
  Mail,
  MapPin,
  MessageCircle,
  Plane,
  ShieldCheck,
  Smartphone,
  Stamp,
  Stethoscope,
  UserCheck,
  UserRound,
  UtensilsCrossed,
  type LucideIcon
} from 'lucide-react';
import { Fragment, useEffect, useMemo, useRef, useState } from 'react';

import { EMAILS } from '@northstars/branding';
import { translate, type Locale } from '@northstars/i18n';

import {
  COUNTRIES,
  DESTINATION_COUNTRIES,
  SERVICES,
  packagesByCountry,
  whatsappHref,
  type CountryKey,
  type PackageProduct,
  type ServiceProduct,
  type TravelProduct
} from '@/catalogue';

import { livePriceFor, useLivePackagePrices } from '@/lib/live-prices';

import { displayPrice, useCurrency } from './currency-context';
import { useTravelSearch } from './search-context';
import { saveCart } from '@/booking/cart-utils';
import { type AddonSelection } from '@/booking/types';


const SERVICE_ICONS: Record<string, LucideIcon> = {
  'utensils-crossed': UtensilsCrossed,
  car: Car,
  'map-pin': MapPin,
  smartphone: Smartphone,
  'shield-check': ShieldCheck,
  'user-round': UserRound,
  camera: Camera,
  clapperboard: Clapperboard,
  'building-2': Building2,
  stethoscope: Stethoscope,
  'graduation-cap': GraduationCap,
  home: Home,
  stamp: Stamp,
  briefcase: Briefcase,
  heart: Heart,
  gift: Gift
};

/** Legacy inclusion icons, rendered per line. */
const INCLUSION_ICONS: Record<string, LucideIcon> = {
  plane: Plane,
  'building-2': Building2,
  'sim-card': Smartphone,
  car: Car,
  'user-check': UserCheck,
  'map-pin': MapPin,
  'clock-4': Clock4,
  check: Check
};

const PRICE_UNITS: Record<string, string> = {
  person: 'للشخص',
  'two-travellers': 'إجمالي لشخصين',
  car: 'للسيارة',
  day: 'لليوم'
};

const FAMILY_GUIDE = [
  { size: 'بالغان (2)', vehicle: 'سيارة خاصة سيدان', note: 'السعر الأساسي المعروض' },
  { size: '3–4 أفراد', vehicle: 'سيارة MPV خاصة', note: 'عرض سعر عبر واتساب' },
  { size: '5–7 أفراد', vehicle: 'فان عائلي واسع / Staria', note: 'عرض سعر عبر واتساب' },
  { size: '8+ أفراد', vehicle: 'حافلة صغيرة / Coaster', note: 'عرض سعر خاص عبر واتساب' }
] as const;

const FAMILY_QUOTE_MESSAGE =
  'السلام عليكم، أرغب بعرض سعر لرحلة عائلية داخل ماليزيا. عدد الأفراد: … · أعمار الأطفال: … · تاريخ السفر التقريبي: … · الوجهات المقترحة: …';

const CONTRACT_INCLUDED = [
  'استقبال وتوديع خاصان — رحلتكم، مدارة بالكامل (Meet & Greet)',
  'سيارة خاصة مكيفة مع سائق (الوقود والرسوم والمواقف مشمولة)',
  '8–10 ساعات يوميًا للجولات، بوتيرة تراعي أوقات الصلاة وراحة العائلة',
  'فندق 3–4 نجوم (ستاندرد) أو 4–5 نجوم (راحة) مع إفطار يومي',
  'منسّق عربي مخصص عبر واتساب طوال الرحلة'
] as const;

const CONTRACT_EXCLUDED = [
  'الطيران الدولي والداخلي',
  'الغداء والعشاء والمصاريف الشخصية',
  'تذاكر دخول المعالم والملاهي والتلفريك',
  'ساعات إضافية للسائق فوق 10 ساعات/اليوم (70–100 ر.م/ساعة، تُتفق عبر واتساب)',
  'ضريبة السياحة الماليزية (10 ر.م/غرفة/ليلة للضيوف غير الماليزيين، تُدفع في الفندق)'
] as const;

const DAY_TOUR_INCLUDED = [
  'استقبال من الفندق والعودة إليه داخل كوالالمبور',
  'سيارة خاصة مكيفة مع سائق/مرشد ناطق بالعربية (الوقود والرسوم والمواقف مشمولة)',
  'جولة لمدة 8 ساعات بوتيرة مرنة تراعي أوقات الصلاة وراحة العائلة',
  'تنسيق عبر واتساب قبل الجولة وأثناءها'
] as const;

const DAY_TOUR_EXCLUDED = [
  'تذاكر دخول المعالم والملاهي والتلفريك',
  'الغداء والعشاء والمصاريف الشخصية',
  'ساعات إضافية فوق 8 ساعات (تُتفق عبر واتساب)',
  'الإقامة الفندقية والتنقلات من خارج كوالالمبور'
] as const;

const TRANSFER_INCLUDED = [
  'استقبال وتوديع خاص من المطار إلى الفندق أو العكس (اتجاه واحد)',
  'لافتة استقبال ومساعد أمتعة عند الوصول (Meet & Greet)',
  'سيارة خاصة مكيفة مع سائق (الوقود والرسوم والمواقف مشمولة)',
  'منسّق عربي عبر واتساب لمتابعة موعد الرحلة'
] as const;

const TRANSFER_EXCLUDED = [
  'الإقامة الفندقية والجولات',
  'الوجبات والمصاريف الشخصية',
  'الوقوف الإضافي أو التوقف في محطات إضافية (يُتفق عليه عبر واتساب)',
  'التنقلات خارج نطاق KLIA/KLIA2 والفنادق داخل كوالالمبور'
] as const;

function contractFor(product: PackageProduct): {
  included: readonly string[];
  excluded: readonly string[];
} {
  if (product.id === 'malaysia-3') {
    return { included: DAY_TOUR_INCLUDED, excluded: DAY_TOUR_EXCLUDED };
  }
  if (product.id === 'malaysia-4') {
    return { included: TRANSFER_INCLUDED, excluded: TRANSFER_EXCLUDED };
  }
  return { included: CONTRACT_INCLUDED, excluded: CONTRACT_EXCLUDED };
}

export function PackagesSection({ locale }: { locale: Locale }) {
  const t = (source: string) => translate(source, locale);
  const { query, date, selectedPackageId, selectPackage, clearQuery } = useTravelSearch();

  const [country, setCountry] = useState<CountryKey | 'all'>('malaysia');
  const tabs = [{ key: 'all' as const, label: 'جميع الوجهات' }, ...COUNTRIES];
  const { currency } = useCurrency();
  const livePrices = useLivePackagePrices();
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);


  // The search query selects the country tab ("all" shows every country).
  useEffect(() => {
    if (!query) return;
    const mapped = Object.hasOwn(DESTINATION_COUNTRIES, query.dest)
      ? DESTINATION_COUNTRIES[query.dest]
      : undefined;
    if (mapped) setCountry(mapped);
  }, [query]);

  // External tab control + deep links (e.g. from «خادم زربيان»):
  // `?tab=<country>` or a `northstar:tab` window event switches the country
  // tab, then the #hash target is scrolled into view and briefly highlighted.
  useEffect(() => {
    const applyTab = (tab: string | null | undefined) => {
      if (tab && COUNTRIES.some((c) => c.key === tab)) setCountry(tab as CountryKey);
    };
    applyTab(new URLSearchParams(window.location.search).get('tab'));
    const onTab = (event: Event) => applyTab((event as CustomEvent<{ tab?: string }>).detail?.tab);
    window.addEventListener('northstar:tab', onTab);

    const hash = window.location.hash.slice(1);
    if (hash) {
      window.setTimeout(() => {
        const el = document.getElementById(hash);
        if (!el) return;
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        el.classList.add('chin-chao-highlight');
        window.setTimeout(() => el.classList.remove('chin-chao-highlight'), 2100);
      }, 350);
    }
    return () => window.removeEventListener('northstar:tab', onTab);
  }, []);

  const products =
    country === 'all'
      ? COUNTRIES.flatMap((entry) => packagesByCountry(entry.key))
      : packagesByCountry(country);
  // Three starter packages lead the grid; the rest follow under their own heading.
  const orderedProducts = [...products].sort(
    (a, b) => Number(Boolean(b.starter)) - Number(Boolean(a.starter))
  );
  const starterCount = orderedProducts.filter((product) => product.starter).length;

  const matchedIds = useMemo(() => {
    if (!query || query.type === 'باقة مخصصة') return [];
    return products.filter((product) => product.title === query.type).map((product) => product.id);
  }, [query, products]);

  const filtering = Boolean(query && matchedIds.length > 0);

  function price(product: TravelProduct): string {
    const myr = livePriceFor(livePrices, product.id, product.myr);
    if (myr === null) return t('حسب الطلب');
    const { amount, label } = displayPrice(myr, currency);
    const unit = product.priceUnit ? PRICE_UNITS[product.priceUnit] : '';
    return unit ? amount + ' ' + t(label) + ' / ' + t(unit) : amount + ' ' + t(label);
  }

  function choose(id: string) {
    selectPackage(id);
    // Save to cart so the header mini-cart shows it immediately
    saveCart({
      packageId: id,
      productType: 'package',
      quantity: 1,
      date: '',
      addons: {} as AddonSelection,
      extraServices: {}
    });
    window.dispatchEvent(new Event('northstar:open-booking'));
    document.getElementById('book')?.scrollIntoView({ behavior: 'smooth' });
  }

  function whatsappInquiry(product: PackageProduct): string {
    return whatsappHref(
      [
        'السلام عليكم، أرغب بالاستفسار عن باقة: ' + t(product.title),
        'المسار داخل ماليزيا: ' + t(product.cities),
        product.tier ? 'الفئة: ' + t(product.tier) : '',
        'عدد الأفراد: …',
        'تاريخ السفر التقريبي: …'
      ]
        .filter(Boolean)
        .join('\n')
    );
  }

  function onTabKeyDown(event: React.KeyboardEvent, index: number) {
    const rtl = document.documentElement.dir === 'rtl';
    let next: number | null = null;
    if (event.key === 'ArrowRight') next = rtl ? index - 1 : index + 1;
    else if (event.key === 'ArrowLeft') next = rtl ? index + 1 : index - 1;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = tabs.length - 1;
    if (next === null) return;
    event.preventDefault();
    const target = (next + tabs.length) % tabs.length;
    const entry = tabs[target];
    if (!entry) return;
    setCountry(entry.key);
    tabRefs.current[target]?.focus();
  }

  function renderService(service: ServiceProduct) {
    const Icon = SERVICE_ICONS[service.icon ?? ''] ?? Briefcase;
    return (
      <article
        key={service.id}
        id={'svc-' + service.id}
        data-testid="service-card"
        data-product-id={service.id}
        data-price-myr={livePriceFor(livePrices, service.id, service.myr) ?? ''}
        className="flex scroll-mt-28 flex-col rounded-2xl border-2 border-line bg-white p-6 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-emerald-600 hover:shadow-xl"
      >
        <div className="mb-3 flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50">
            <Icon className="h-5 w-5 text-emerald-600" aria-hidden="true" />
          </span>
          <h3 className="font-display text-lg font-bold text-ocean-700">{t(service.title)}</h3>
        </div>
        {service.subtitle ? (
          <p className="mb-2 text-sm text-ocean-500">{t(service.subtitle)}</p>
        ) : null}
        <p className="mb-5 text-sm leading-relaxed text-ocean-500">
          {t(service.description ?? '')}
        </p>
        <div className="mt-auto flex items-center justify-between gap-3">
          <div className="font-display text-2xl font-black text-emerald-600">{price(service)}</div>
          {service.category === 'bookable' ? (
            <button
              type="button"
              onClick={() => choose(service.id)}
              className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-4 py-2.5 font-display text-sm font-bold text-emerald-700 transition-colors hover:bg-emerald-100"
            >
              {t('احجز')} <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
            </button>
          ) : (
            <a
              href={whatsappHref(t('أرغب بعرض سعر لخدمة:') + ' ' + t(service.title))}
              target="_blank"
              rel="noopener"
              className="inline-flex items-center gap-1.5 rounded-full bg-gold-50 px-4 py-2.5 font-display text-sm font-bold text-gold-600 transition-colors hover:bg-gold-100"
            >
              {t('اطلب عرض سعر')}{' '}
              <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
            </a>
          )}
        </div>
      </article>
    );
  }

  return (
    <>
      <section id="packages" className="mx-auto max-w-7xl scroll-mt-24 px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto mb-10 max-w-2xl text-center">
          <p className="mb-3 inline-flex items-center gap-2.5 font-display text-sm font-bold text-gold-600 before:inline-block before:h-0.5 before:w-7 before:bg-gold-400">
            {t('باقات مصممة بعناية')}
          </p>
          <h2 className="font-display text-3xl font-extrabold text-ocean-700 md:text-4xl">
            {t('باقات السفر الشاملة')}
          </h2>
          <p className="mt-4 leading-relaxed text-ocean-500">
            {t(
              'كل باقة تشمل الإقامة والتنقل والجولات داخل ماليزيا. الطيران الدولي غير مشمول في سعر الباقة، ويمكننا ترتيب تذاكر الطيران عند الطلب بشكل منفصل، إضافة إلى ترتيب التنقلات الداخلية.'
            )}
          </p>
          <p className="mt-2 text-sm font-semibold text-ocean-500">
            {t(
              'إجمالي تقديري لشخصين بالغين (سيارة سيدان/فندق 3–4 نجوم)؛ العائلات الأكبر (MPV/فان) يُسعّر لها عبر واتساب. تُدفع القيمة بالرينغت الماليزي (MYR)؛ المعدلات التقريبية: 1 MYR ≈ 0.90 SAR ≈ 0.88 AED ≈ 0.24 USD (تقديرية فقط).'
            )}
          </p>
          <p className="mt-2 text-sm font-bold text-emerald-700">
            {t('— رحلتكم، مدارة بالكامل — سائق ومنسّق عربي يتولى كل التفاصيل في ماليزيا.')}
          </p>

          <div
            data-testid="family-size-guide"
            className="mx-auto mt-6 max-w-4xl rounded-2xl border border-line-soft bg-white p-4 text-start shadow-sm sm:p-5"
          >
            <p className="font-display text-sm font-black text-ocean-800">
              {t('دليل سريع لحجم العائلة')}
            </p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {FAMILY_GUIDE.map((row) => (
                <div key={row.size} className="rounded-xl bg-sand-50 p-3">
                  <p className="font-display text-sm font-black text-ocean-800">{t(row.size)}</p>
                  <p className="mt-1 text-xs font-bold text-emerald-700">{t(row.vehicle)}</p>
                  <p className="mt-0.5 text-[11px] font-medium text-ocean-500">{t(row.note)}</p>
                </div>
              ))}
            </div>
            <a
              href={whatsappHref(FAMILY_QUOTE_MESSAGE)}
              target="_blank"
              rel="noopener"
              data-testid="family-quote-whatsapp"
              className="mt-4 inline-flex items-center justify-center gap-2 rounded-full bg-emerald-600 px-5 py-2.5 font-display text-sm font-bold text-white transition-colors hover:bg-emerald-700"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              {t('احصلوا على سعر عائلتكم عبر واتساب')}
            </a>
          </div>
        </div>

        {query ? (
          <div className="mb-8 flex flex-wrap items-center gap-3 rounded-2xl border border-gold-400/50 bg-white p-4">
            <p className="font-display text-sm font-bold text-ocean-700">
              {t('نتيجة بحثكم:')} {t(query.dest)}
              {date ? ' · ' + date : ''}
              {query.guests ? ' · ' + t(query.guests) : ''}
              {query.type ? ' · ' + t(query.type) : ''}
            </p>
            <button
              type="button"
              onClick={clearQuery}
              className="rounded-full bg-sand-100 px-3 py-1 text-xs font-bold text-ocean-600 transition-colors hover:bg-sand-200"
            >
              {t('مسح البحث')}
            </button>
            {filtering ? (
              <span className="rounded-full bg-gold-400/20 px-3 py-1 text-xs font-bold text-gold-600">
                {matchedIds.length} {t('باقة مطابقة')}
              </span>
            ) : null}
          </div>
        ) : null}

        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-line-soft pb-2">
          <div
            role="tablist"
            aria-label={t('وجهات الباقات')}
            className="flex flex-wrap gap-2 sm:gap-6"
          >
            {tabs.map((entry, index) => {
              const active = entry.key === country;
              return (
                <button
                  key={entry.key}
                  ref={(element) => {
                    tabRefs.current[index] = element;
                  }}
                  id={`country-tab-${entry.key}`}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-controls={`country-panel-${entry.key}`}
                  tabIndex={active ? 0 : -1}
                  onClick={() => setCountry(entry.key)}
                  onKeyDown={(event) => onTabKeyDown(event, index)}
                  className={[
                    'inline-flex items-center gap-2 border-b-[3px] px-1 pb-3 font-display font-bold transition-colors',
                    'focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold-400',
                    active
                      ? 'border-gold-400 text-emerald-700'
                      : 'border-transparent text-ocean-500 hover:text-emerald-700'
                  ].join(' ')}
                >
                  <MapPin className="h-4 w-4" aria-hidden="true" />
                  {t(entry.label)}
                </button>
              );
            })}
          </div>
        </div>

        <div
          id={`country-panel-${country}`}
          role="tabpanel"
          aria-labelledby={`country-tab-${country}`}
          className="grid items-stretch gap-6 md:grid-cols-3"
        >
          {orderedProducts.map((product, index) => {
            const isMatch = matchedIds.includes(product.id);
            const selected = product.id === selectedPackageId;
            const featured = Boolean(product.featured);
            const contract = contractFor(product);
            const emailHref =
              'mailto:' +
              EMAILS.travel.sales +
              '?subject=' +
              encodeURIComponent(t('استفسار عن باقة') + ': ' + t(product.title)) +
              '&body=' +
              encodeURIComponent(
                t('أرغب بالاستفسار عن باقة') + ': ' + t(product.title) + '\n' + t(product.cities)
              );
            return (
              <Fragment key={product.id}>
                {index === 0 && starterCount > 0 ? (
                  <div className="rounded-2xl border border-gold-400/50 bg-gold-50/70 p-5 md:col-span-3">
                    <p className="font-display text-xs font-black uppercase tracking-widest text-gold-600">
                      {t('ابدأوا من هنا')}
                    </p>
                    <h3 className="mt-1 font-display text-xl font-black text-ocean-800">
                      {t('3 باقات مقترحة للبداية')}
                    </h3>
                    <p className="mt-1 text-sm font-medium text-ocean-600">
                      {t(
                        'الأقصر والأسهل للعائلات التي تزور ماليزيا أول مرة — رحلتكم، مدارة بالكامل مع سائق ومنسّق عربي.'
                      )}
                    </p>
                  </div>
                ) : null}
                {starterCount > 0 && index === starterCount ? (
                  <div className="flex items-end justify-between gap-3 border-t border-line-soft pt-4 md:col-span-3">
                    <div>
                      <h3 className="font-display text-xl font-black text-ocean-800">
                        {t('باقي الباقات')}
                      </h3>
                      <p className="mt-1 text-sm font-medium text-ocean-600">
                        {t('خيارات أطول أو أكثر تخصصًا — استفسروا عبر واتساب وسنرشّح الأنسب.')}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-sand-100 px-3 py-1 text-xs font-bold text-ocean-600">
                      {orderedProducts.length - starterCount} {t('باقة')}
                    </span>
                  </div>
                ) : null}
                <article
                  id={'pkg-' + product.id}
                  data-testid="package-card"
                  data-product-id={product.id}
                  data-starter={product.starter ? 'true' : undefined}
                  data-price-myr={livePriceFor(livePrices, product.id, product.myr) ?? ''}
                  data-match={isMatch ? 'true' : undefined}
                  data-selected={selected ? 'true' : undefined}
                  className={[
                    'relative flex scroll-mt-28 flex-col rounded-2xl border-2 p-8 transition-all duration-200',
                    featured
                      ? 'border-ocean-700 bg-ocean-800 text-white shadow-2xl hover:-translate-y-1'
                      : product.starter
                        ? 'border-gold-400/70 bg-white shadow-md hover:-translate-y-1 hover:border-gold-500 hover:shadow-xl'
                        : 'border-line bg-white shadow-sm hover:-translate-y-1 hover:border-emerald-600 hover:shadow-xl',
                    isMatch ? 'ring-2 ring-gold-400' : '',
                    query && matchedIds.length > 0 && !isMatch ? 'opacity-50' : '',
                    selected ? 'ring-2 ring-emerald-500' : ''
                  ].join(' ')}
                >
                  {product.badge ? (
                    <span className="absolute -top-3 start-8 rounded-full bg-gold-400 px-3 py-1 font-display text-xs font-bold text-ocean-900">
                      {t(product.badge)}
                    </span>
                  ) : null}
                  {product.stock !== undefined && product.stock !== null && product.stock <= 5 ? (
                    <span className="absolute -top-3 start-24 rounded-full bg-red-500 px-3 py-1 font-display text-xs font-bold text-white animate-pulse">
                      {t('باقي')} {product.stock} {t('فقط')}
                    </span>
                  ) : null}
                  {product.tier ? (
                    <p
                      className={
                        'mb-2 text-[11px] font-bold uppercase tracking-wide ' +
                        (featured ? 'text-gold-300' : 'text-emerald-700')
                      }
                    >
                      {t(product.tier)}
                    </p>
                  ) : null}
                  <h3
                    className={
                      'mb-1 font-display text-xl font-bold ' +
                      (featured ? 'text-white' : 'text-ocean-700')
                    }
                  >
                    {t(product.title)}
                  </h3>
                  <p
                    className={
                      'mb-5 flex items-center gap-1.5 text-sm ' +
                      (featured ? 'text-sand-100/70' : 'text-ocean-500')
                    }
                  >
                    <MapPin className="h-4 w-4" aria-hidden="true" /> {t(product.cities)}
                  </p>
                  {product.location ? (
                    <p
                      className={
                        'mb-5 flex items-center gap-1.5 text-sm ' +
                        (featured ? 'text-sand-100/70' : 'text-ocean-500')
                      }
                    >
                      <MapPin className="h-4 w-4" aria-hidden="true" /> {t(product.location)}
                    </p>
                  ) : null}
                  {product.pacingNote ? (
                    <p
                      data-testid="package-pacing-note"
                      className={
                        'mb-3 rounded-xl border p-3 text-xs font-semibold leading-relaxed ' +
                        (featured
                          ? 'border-gold-400/40 bg-gold-400/10 text-gold-100'
                          : 'border-gold-400/50 bg-gold-50 text-ocean-700')
                      }
                    >
                      {t(product.pacingNote)}
                    </p>
                  ) : null}
                  {product.transferNote ? (
                    <p
                      data-testid="package-transfer-note"
                      className={
                        'mb-5 rounded-xl border p-3 text-xs font-semibold leading-relaxed ' +
                        (featured
                          ? 'border-white/15 bg-white/5 text-sand-100/85'
                          : 'border-line-soft bg-sand-50 text-ocean-600')
                      }
                    >
                      {t(product.transferNote)}
                    </p>
                  ) : null}
                  <div
                    className={'mb-1 text-xs ' + (featured ? 'text-sand-100/70' : 'text-ocean-500')}
                  >
                    {t('يبدأ من')}
                  </div>
                  <div className="mb-2 flex items-baseline gap-2">
                    {product.comfortFrom &&
                    product.comfortFrom > (livePriceFor(livePrices, product.id, product.myr) ?? 0) && (
                      <span className="text-xs font-medium text-ocean-400 line-through">
                        {product.comfortFrom.toLocaleString('en-US')} MYR
                      </span>
                    )}
                    <div
                      className={
                        'font-display text-3xl font-black ' +
                        (featured ? 'text-gold-300' : 'text-emerald-600')
                      }
                    >
                      {price(product)}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <ShieldCheck className="h-4 w-4 text-emerald-500" />
                    <span className="text-[10px] font-bold text-emerald-600">
                      {t('دفع آمن عبر Stripe')}
                    </span>
                  </div>
                  {product.comfortFrom ? (
                    <p
                      data-testid="package-comfort-tier"
                      className={
                        'mb-5 text-xs font-bold ' + (featured ? 'text-gold-200' : 'text-ocean-600')
                      }
                    >
                      {t('فئة الراحة (4–5 نجوم) تبدأ من')}{' '}
                      <span dir="ltr">{product.comfortFrom.toLocaleString('en-US')} MYR</span>
                    </p>
                  ) : null}
                  <ul className="mb-8 space-y-3 text-sm">
                    {product.includes.map((item) => {
                      const Icon = INCLUSION_ICONS[item.icon] ?? Check;
                      const highlighted = Boolean(item.highlight);
                      return (
                        <li
                          key={item.label}
                          data-icon={item.icon}
                          className={
                            'flex items-center gap-3 rounded-lg p-2 ' +
                            (highlighted
                              ? 'bg-gold-50 border border-gold-400 text-ocean-700 font-bold'
                              : featured
                                ? 'text-sand-100/90'
                                : 'text-ocean-600')
                          }
                        >
                          <span
                            className={
                              'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ' +
                              (highlighted
                                ? 'bg-gold-100'
                                : featured
                                  ? 'bg-white/10'
                                  : 'bg-emerald-50')
                            }
                          >
                            <Icon
                              className={
                                'h-4 w-4 ' +
                                (highlighted
                                  ? 'text-gold-600'
                                  : featured
                                    ? 'text-gold-300'
                                    : 'text-emerald-600')
                              }
                              aria-hidden="true"
                            />
                          </span>
                          {t(item.label)}
                        </li>
                      );
                    })}
                  </ul>
                  <div className="mt-auto">
                    <details
                      data-testid="package-contract"
                      className={
                        'mb-5 rounded-xl border p-3 text-xs ' +
                        (featured
                          ? 'border-white/15 bg-white/5 text-sand-100/90'
                          : 'border-line-soft bg-sand-50 text-ocean-600')
                      }
                    >
                      <summary className="cursor-pointer font-display font-bold">
                        {t('ماذا يشمل وماذا لا يشمل؟')}
                      </summary>
                      <div className="mt-3 grid gap-3 text-start">
                        <div>
                          <p className="font-bold text-emerald-500">{t('المشمول في الخدمة')}</p>
                          <ul className="mt-1 list-disc space-y-1 ps-4 leading-relaxed">
                            {contract.included.map((item) => (
                              <li key={item}>{t(item)}</li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <p className="font-bold text-gold-600">{t('غير المشمول')}</p>
                          <ul className="mt-1 list-disc space-y-1 ps-4 leading-relaxed">
                            {contract.excluded.map((item) => (
                              <li key={item}>{t(item)}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </details>
                    <div className="flex flex-col gap-2">
                      <button
                        type="button"
                        onClick={() => choose(product.id)}
                        className={
                          'block w-full rounded-full py-3 text-center font-display font-bold shadow-sm transition-colors ' +
                          (featured
                            ? 'bg-gold-400 text-ocean-900 hover:bg-gold-500'
                            : 'bg-emerald-600 text-white hover:bg-emerald-700')
                        }
                      >
                        {selected ? t('تم الاختيار') : t('اختر هذه الباقة')}
                      </button>
                      <div className="grid grid-cols-2 gap-2">
                        <a
                          href={whatsappInquiry(product)}
                          target="_blank"
                          rel="noopener"
                          data-testid="package-whatsapp"
                          className={
                            'inline-flex items-center justify-center gap-1.5 rounded-full px-3 py-2.5 text-center font-display text-xs font-bold transition-colors ' +
                            (featured
                              ? 'border border-white/25 bg-white/10 text-white hover:bg-white/20'
                              : 'border border-emerald-600/30 bg-white text-emerald-700 hover:bg-emerald-50')
                          }
                        >
                          <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                          {t('استفسر عبر واتساب')}
                        </a>
                        <a
                          href={emailHref}
                          data-testid="package-email"
                          className={
                            'inline-flex items-center justify-center gap-1.5 rounded-full px-3 py-2.5 text-center font-display text-xs font-bold transition-colors ' +
                            (featured
                              ? 'border border-white/25 bg-white/5 text-white hover:bg-white/15'
                              : 'border border-line-soft bg-white text-ocean-700 hover:bg-sand-50')
                          }
                        >
                          <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
                          {t('استفسار بالبريد')}
                        </a>
                      </div>
                    </div>
                  </div>
                </article>
              </Fragment>
            );
          })}
        </div>
      </section>

      <section
        id="extra-services"
        className="mx-auto max-w-7xl scroll-mt-24 px-4 py-20 sm:px-6 lg:px-8"
      >
        <div className="mx-auto mb-14 max-w-2xl text-center">
          <p className="mb-3 inline-flex items-center gap-2.5 font-display text-sm font-bold text-gold-600 before:inline-block before:h-0.5 before:w-7 before:bg-gold-400">
            {t('أكثر من باقات')}
          </p>
          <h2 className="font-display text-3xl font-extrabold text-ocean-700 md:text-4xl">
            {t('خدمات إضافية نصممها لكم')}
          </h2>
          <p className="mt-4 leading-relaxed text-ocean-500">
            {t('من الجولات اليومية إلى خدمات الطلاب والاستقرار في ماليزيا.')}
          </p>
        </div>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {SERVICES.map(renderService)}
        </div>
      </section>
    </>
  );
}
