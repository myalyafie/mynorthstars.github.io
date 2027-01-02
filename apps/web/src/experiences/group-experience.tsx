import {
  Briefcase,
  GraduationCap,
  Landmark,
  Mail,
  Plane,
  Quote,
  ShoppingBag,
  Sparkles,
  Stethoscope,
  UserRound,
  Wallet,
  type LucideIcon
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

import { BUSINESSES, BUSINESS_ORDER, GROUP_EMAIL, type BusinessKey } from '@northstars/branding';
import { localizePath, translate, type Locale } from '@northstars/i18n';

import { CorporateFooter } from '@/components/corporate/corporate-footer';

const BUSINESS_ICONS: Record<BusinessKey, LucideIcon> = {
  travel: Plane,
  medical: Stethoscope,
  ecommerce: ShoppingBag,
  ventures: Briefcase
};

const BUSINESS_SUMMARY: Record<BusinessKey, string> = {
  travel: 'السياحة والسفر: الباقات، المرشدون، الحجوزات والخدمات المرتبطة بالمسافر.',
  medical:
    'السياحة العلاجية: تنسيق كامل للعلاج في مستشفيات ماليزيا من التأشيرة والاستقبال إلى الإقامة والمتابعة.',
  ecommerce:
    'التجارة الإلكترونية: متجر اليافعي الإلكتروني، ومتجر التراث والحياة العربية، والمطعم والبقالة مع الشحن والتوصيل.',
  ventures: 'الاستثمار والمشاريع: شراكات الأعمال، تأسيس الشركات، الاستشارات والمطاعم.'
};

export function GroupExperience({ locale }: { locale: Locale }) {
  const t = (source: string) => translate(source, locale);

  return (
    <>
      <main className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto mb-12 max-w-2xl text-center">
          <p className="mb-3 font-display text-sm font-bold text-gold-600">Alyafie Group</p>
          <h1 className="mb-4 font-display text-3xl font-extrabold text-ocean-700 md:text-5xl">
            {t('مجموعة اليافعي')}
          </h1>
          <p className="leading-relaxed text-ocean-600">
            {t('مجموعة اليافعي — تأسست وتُدار من قبل')}{' '}
            <strong className="text-ocean-700">Maryam Alyafie</strong>
            {t(
              '، المؤسسة والرئيسة التنفيذية (CEO) للمجموعة، وتضم تحتها أربع شركات لكل منها مجالها وإيراداتها المستقلة.'
            )}
          </p>
        </div>

        {/* About the Group */}
        <section className="mb-8 grid gap-6 rounded-2xl border border-line-soft bg-white p-7 md:grid-cols-[auto_1fr] md:items-center md:p-8">
          <div className="mx-auto flex h-40 w-40 items-center justify-center rounded-2xl bg-sand-50 p-4 md:h-48 md:w-48">
            <Image
              src="/brand/alyafie-group-logo.png"
              alt="Alyafie Group logo"
              width={192}
              height={192}
              className="h-full w-full object-contain"
            />
          </div>
          <div>
            <p className="mb-2 inline-flex items-center gap-2 font-display text-xs font-bold uppercase tracking-wide text-emerald-700">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              {t('ما هي مجموعة اليافعي؟')}
            </p>
            <h2 className="mb-3 font-display text-2xl font-extrabold text-ocean-700">
              {t('أكثر من شركة… مجموعة تخدم المسافر والزائر في ماليزيا')}
            </h2>
            <p className="mb-3 leading-relaxed text-ocean-600">
              {t(
                'مجموعة اليافعي (Alyafie Group) هي مجموعة ماليزية مقرها كوالالمبور، تضم اليوم أربعة أنشطة رئيسية: اليافعي للسياحة والسفر، والغرامة للسياحة العلاجية، ومتجر اليافعي الإلكتروني، واليافعي للاستثمار والأعمال — وكل نشاط له فريقه وهويته وإيراداته المستقلة.'
              )}
            </p>
            <p className="leading-relaxed text-ocean-600">
              {t(
                'بدأت المجموعة برؤية واضحة: خدمة المسافر العربي في ماليزيا بمعايير عالمية، ثم توسّعت إلى السياحة العلاجية والتجارة الإلكترونية والاستثمار، وهي اليوم في حالة توسّع مستمر نحو قطاعات وأسواق جديدة.'
              )}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                {t('السياحة والسفر')}
              </span>
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                {t('السياحة العلاجية')}
              </span>
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                {t('التجارة الإلكترونية')}
              </span>
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                {t('الاستثمار والأعمال')}
              </span>
              <span className="rounded-full bg-gold-100 px-3 py-1 text-xs font-bold text-gold-700">
                {t('في حالة توسّع مستمر')}
              </span>
            </div>
          </div>
        </section>

        {/* Founder & CEO */}
        <section className="mb-8 rounded-2xl border border-line-soft border-s-4 border-s-gold-400 bg-white p-7 md:p-8">
          <div className="mb-4 flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gold-50">
              <UserRound className="h-5 w-5 text-gold-600" aria-hidden="true" />
            </div>
            <h2 className="font-display text-lg font-bold text-ocean-700">
              {t('المؤسسة والرئيسة التنفيذية')}
            </h2>
          </div>
          <p className="mb-1 font-display text-2xl font-extrabold text-ocean-700">
            Maryam Alyafie
          </p>
          <p className="mb-4 text-sm font-bold text-gold-600">
            {t('المؤسسة والرئيسة التنفيذية (CEO) – Alyafie Group')}
          </p>
          <p className="mb-3 leading-relaxed text-ocean-600">
            {t(
              'مريم اليافعي هي المؤسسة والرئيسة التنفيذية لمجموعة اليافعي. تحمل بكالوريوس العلوم الصحية (بمرتبة الشرف) من الجامعة الإسلامية العالمية بماليزيا (IIUM)، وتجمع بين خبرة عملية متنوعة اكتسبتها عبر العمل مع شركات متعددة الجنسيات، ورؤية ريادية طموحة تقود بها فريق المجموعة.'
            )}
          </p>
          <p className="leading-relaxed text-ocean-600">
            {t(
              'تقود مريم فريق المجموعة بروح القيادة الخدمية، وتشرف شخصيًا على جودة الخدمة وراحة العملاء في جميع أنشطتها.'
            )}
          </p>
          <ul className="mt-4 space-y-2 text-sm text-ocean-600">
            <li className="flex items-center gap-2">
              <GraduationCap className="h-4 w-4 text-emerald-600" aria-hidden="true" />
              {t('بكالوريوس العلوم الصحية (بمرتبة الشرف) – الجامعة الإسلامية العالمية بماليزيا (IIUM)')}
            </li>
            <li className="flex items-center gap-2">
              <Briefcase className="h-4 w-4 text-emerald-600" aria-hidden="true" />
              {t('خبرة متنوعة مع شركات متعددة الجنسيات')}
            </li>
          </ul>
        </section>

        {/* Mother company */}
        <div className="mb-4 rounded-2xl bg-ocean-700 p-8 text-center text-white">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gold-400/15">
            <Landmark className="h-7 w-7 text-gold-300" aria-hidden="true" />
          </div>
          <span className="mb-3 inline-block rounded-full bg-gold-400 px-3 py-0.5 font-display text-[11px] font-bold text-ocean-900">
            {t('الشركة الأم')}
          </span>
          <h2 className="mb-1 font-display text-2xl font-extrabold">Alyafie Group</h2>
          <p className="mb-2 text-sm text-sand-100/70">{t('المالكة لجميع الشركات التابعة')}</p>
          <p className="font-display font-bold text-gold-300">Maryam Alyafie</p>
          <p className="text-xs text-sand-100/70">{t('المؤسسة والرئيسة التنفيذية (CEO)')}</p>
          <a
            href={`mailto:${GROUP_EMAIL}`}
            dir="ltr"
            className="mt-3 inline-flex items-center gap-1.5 text-sm font-bold text-gold-300 transition-colors hover:text-gold-400"
          >
            <Mail className="h-4 w-4" aria-hidden="true" /> {GROUP_EMAIL}
          </a>
        </div>

        {/* Connector */}
        <div className="mx-auto h-10 w-px bg-emerald-200" aria-hidden="true" />

        {/* Subsidiaries */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {BUSINESS_ORDER.map((key) => {
            const brand = BUSINESSES[key];
            const Icon = BUSINESS_ICONS[key] ?? Landmark;
            return (
              <div
                key={key}
                className="flex flex-col rounded-2xl border border-line-soft bg-white p-6 text-center transition-all duration-300 hover:-translate-y-1 hover:border-emerald-500 hover:shadow-lg"
              >
                <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50">
                  <Icon className="h-6 w-6 text-emerald-600" aria-hidden="true" />
                </div>
                <h3 className="mb-1 font-display text-lg font-bold text-ocean-700">{brand.name}</h3>
                <p className="mb-4 flex-1 text-sm leading-relaxed text-ocean-500">
                  {t(BUSINESS_SUMMARY[key])}
                </p>
                <Link
                  href={localizePath(brand.href, locale)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-full bg-emerald-50 px-4 py-2.5 font-display text-sm font-bold text-emerald-700 transition-colors hover:bg-emerald-100 hover:text-emerald-800"
                >
                  {t('الموقع')}
                </Link>
              </div>
            );
          })}
        </div>

        {/* CEO note */}
        <div className="mt-8 rounded-2xl border border-line-soft border-s-4 border-s-gold-400 bg-white p-7 md:p-8">
          <div className="mb-4 flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gold-50">
              <Quote className="h-5 w-5 text-gold-600" aria-hidden="true" />
            </div>
            <h2 className="font-display text-lg font-bold text-ocean-700">
              {t('كلمة المؤسسة والرئيسة التنفيذية')}
            </h2>
          </div>
          <p className="mb-3 leading-relaxed text-ocean-600">
            {t('في Alyafie Group لا نبني شركات فحسب — بل نبني الثقة.')}
          </p>
          <p className="mb-3 leading-relaxed text-ocean-600">
            {t(
              'بدأت الحكاية بخدمة المسافر العربي في ماليزيا، وحلم بسيط: أن يشعر كل زائر أن في هذا البلد من يفهمه ويتحدث لغته ويقف إلى جانبه. من هذه البذرة نمت مجموعة اليافعي لتضم اليوم أربعة أنشطة — السياحة والسفر، والسياحة العلاجية، والتجارة الإلكترونية، والاستثمار — كل منها يخدم رؤية واحدة: جودة تستحق ثقتكم.'
            )}
          </p>
          <p className="mb-3 leading-relaxed text-ocean-600">
            {t(
              'نحن في حالة توسّع دائم؛ نفتح أبوابًا جديدة وندخل أسواقًا جديدة، ونؤمن بأن الشفافية أساس كل تعامل، وأن كل ريال تنفقونه يقابله وضوح في السعر وجودة في الخدمة.'
            )}
          </p>
          <p className="mb-5 leading-relaxed text-ocean-600">
            {t('شكرًا لثقتكم بنا، ويشرفنا أن نكون في خدمتكم اليوم وغدًا وفي كل خطوة من رحلتكم.')}
          </p>
          <div className="mt-5">
            <p className="font-display font-bold text-ocean-700">Maryam Alyafie</p>
            <p className="text-xs text-ocean-500">
              {t('المؤسسة والرئيسة التنفيذية (CEO) – Alyafie Group')}
            </p>
          </div>
        </div>

        {/* Revenue separation */}
        <div className="mt-8 flex items-start gap-4 rounded-2xl border border-line-soft bg-white p-7">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gold-50">
            <Wallet className="h-5 w-5 text-gold-600" aria-hidden="true" />
          </div>
          <div>
            <h2 className="mb-2 font-display text-lg font-bold text-ocean-700">
              {t('إيرادات مستقلة لكل شركة')}
            </h2>
            <p className="text-sm leading-relaxed text-ocean-500">
              {t('كل شركة تعمل بميزانيتها وإيراداتها المستقلة: فريق')}{' '}
              <strong className="text-ocean-700">Alyafie Travel</strong>{' '}
              {t(
                'لا يعتمد على إيرادات التجارة الإلكترونية أو الاستثمار، والعكس صحيح. هذا يعكس الهيكل المالي لكل شركة بوضوح ويعطي كل فريق عمل مسؤولياته وأهدافه الخاصة.'
              )}
            </p>
          </div>
        </div>
      </main>
      <CorporateFooter />
    </>
  );
}
