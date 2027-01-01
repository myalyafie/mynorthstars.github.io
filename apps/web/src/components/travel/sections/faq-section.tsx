import { ChevronDown } from 'lucide-react';

import { translate, type Locale } from '@northstars/i18n';

export const FAQS = [
  {
    question: 'هل الرحلات مناسبة للعائلات والأطفال؟',
    answer:
      'نعم، نصمم البرامج لتناسب العائلات: فنادق عائلية، أوقات مرنة، أنشطة للأطفال، ويمكن تعديل أي باقة حسب أعماركم.'
  },
  {
    question: 'هل يوجد سائق أو منسّق يتحدث العربية؟',
    answer:
      'نعم، نرتب لكم سائقًا أو منسّقًا ناطقًا بالعربية حسب البرنامج، ونخطط الجولات حول أوقات الصلاة وراحة الأطفال.'
  },
  {
    question: 'هل توجد خيارات طعام مناسبة للعائلات العربية؟',
    answer:
      'نرشّح مطاعم عربية ومحلية تناسب العائلات، ونوضح خيارات الفندق والبوفيه (خاصة في المنتجعات) قبل السفر، مع مراعاة احتياجاتكم الغذائية.'
  },
  {
    question: 'ماذا يشمل سعر الباقة؟',
    answer:
      'كل باقة تعرض ما تشمله بالتفصيل في بطاقتها (الإقامة، التنقل، الجولات داخل ماليزيا). الطيران الدولي غير مشمول، ويؤكد المنسّق التفاصيل النهائية عبر واتساب قبل الحجز.'
  },
  {
    question: 'هل تذاكر الطيران مشمولة في الباقة؟',
    answer:
      'لا، الطيران الدولي غير مشمول في سعر الباقة، لكن يمكننا ترتيب تذاكر الطيران لكم عند الطلب بشكل منفصل حسب التواريخ والوجهة. نساعدكم أيضًا في ترتيب التنقلات الداخلية داخل ماليزيا.'
  },
  {
    question: 'كيف أدفع؟',
    answer:
      'أونلاين ببطاقة الائتمان أو FPX عبر Stripe الآمن، أو بالتحويل البنكي (Maybank)، أو بالتنسيق معنا هاتفيًا. تتوفر دفعة حجز 20% وخطة تقسيط حسب الباقة.'
  },
  {
    question: 'هل يمكن تخصيص الباقة؟',
    answer:
      'نعم، باقة مخصصة بالكامل: الوجهات، عدد الأيام، الفنادق، والأنشطة — أخبرونا برغباتكم وسنصمم العرض.'
  },
  {
    question: 'هل أحتاج تأشيرة لدخول ماليزيا؟',
    answer:
      'تختلف متطلبات التأشيرة حسب جنسيتكم. ننصح بالتحقق من سفارة ماليزيا، أو راسلونا وسنساعدكم بالإرشاد.'
  }
] as const;

export function FaqSection({ locale }: { locale: Locale }) {
  const t = (source: string) => translate(source, locale);

  return (
    <section id="faq" className="mx-auto max-w-4xl scroll-mt-24 px-4 py-20 sm:px-6 lg:px-8">
      <div className="mx-auto mb-12 max-w-2xl text-center">
        <p className="mb-3 inline-flex items-center gap-2.5 font-display text-sm font-bold text-gold-600 before:inline-block before:h-0.5 before:w-7 before:bg-gold-400">
          {t('أسئلة شائعة')}
        </p>
        <h2 className="font-display text-3xl font-extrabold text-ocean-700 md:text-4xl">
          {t('كل ما تحتاجون معرفته قبل الحجز')}
        </h2>
      </div>

      <div className="space-y-3">
        {FAQS.map((faq) => (
          <details
            key={faq.question}
            data-testid="faq-item"
            className="group rounded-2xl border border-line-soft bg-white p-5"
          >
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-xl px-2 py-1 font-display font-bold text-ocean-700 transition-colors hover:bg-sand-50 hover:text-emerald-700">
              {t(faq.question)}
              <ChevronDown
                className="h-5 w-5 shrink-0 transition-transform group-open:rotate-180"
                aria-hidden="true"
              />
            </summary>
            <p className="mt-3 text-sm leading-relaxed text-ocean-500">{t(faq.answer)}</p>
          </details>
        ))}
      </div>

      <p className="mt-10 text-center text-ocean-500">
        {t('لم تجدوا إجابتكم؟')}{' '}
        <a
          href="https://wa.me/601157829925"
          target="_blank"
          rel="noopener"
          className="font-bold text-emerald-600 underline hover:text-emerald-800"
        >
          {t('راسلونا على واتساب')}
        </a>
      </p>
    </section>
  );
}
