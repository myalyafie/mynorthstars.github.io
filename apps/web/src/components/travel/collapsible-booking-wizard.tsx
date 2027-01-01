'use client';

import { useEffect, useState } from 'react';

import { MessageCircle, ReceiptText } from 'lucide-react';

import { translate, type Locale } from '@northstars/i18n';

import { whatsappHref } from '@/catalogue';

import { BookingWizard } from './booking/booking-wizard';

const CUSTOM_QUOTE_MESSAGE =
  'السلام عليكم، أرغب بعرض سعر مخصص لرحلة عائلية داخل ماليزيا. عدد الأفراد: … · تاريخ السفر التقريبي: … · الوجهات المقترحة: …';

/**
 * The self-serve wizard stays collapsed behind a "Custom quote" card so the
 * WhatsApp concierge remains the primary conversion path. It opens from the
 * #book link, the custom-quote button, a chosen package (query param) or the
 * `northstar:open-booking` event sent by package cards.
 */
export function CollapsibleBookingWizard({ locale }: { locale: Locale }) {
  const t = (source: string) => translate(source, locale);
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setMounted(true);
    const openIfRequested = () => {
      if (
        window.location.hash === '#book' ||
        new URLSearchParams(window.location.search).has('package')
      ) {
        setOpen(true);
      }
    };
    openIfRequested();

    const onOpen = () => setOpen(true);
    const onHash = () => {
      if (window.location.hash === '#book') setOpen(true);
    };
    window.addEventListener('northstar:open-booking', onOpen);
    window.addEventListener('hashchange', onHash);
    return () => {
      window.removeEventListener('northstar:open-booking', onOpen);
      window.removeEventListener('hashchange', onHash);
    };
  }, []);

  if (open) return <BookingWizard />;

  return (
    <section id="book" data-ready={mounted} className="scroll-mt-24 bg-ocean-900 py-16 text-white">
      <div className="mx-auto max-w-3xl px-4 text-center sm:px-6 lg:px-8">
        <p className="mb-3 inline-flex items-center gap-2 font-display text-sm font-bold text-gold-300">
          <ReceiptText className="h-4 w-4" aria-hidden="true" />
          {t('تفضلون الحجز الذاتي؟')}
        </p>
        <h2 className="font-display text-2xl font-extrabold md:text-3xl">{t('عرض سعر مخصص')}</h2>
        <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-sand-100/80 md:text-base">
          {t(
            'الأسرع للعائلات هو التواصل مع المنسّق عبر واتساب. وإن كنتم تفضلون اختيار الباقة والتواريخ بأنفسكم، افتحوا نموذج الحجز الذاتي من هنا.'
          )}
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <a
            href={whatsappHref(CUSTOM_QUOTE_MESSAGE)}
            target="_blank"
            rel="noopener"
            className="inline-flex items-center gap-2 rounded-full bg-gold-400 px-6 py-3 font-display font-bold text-ocean-900 transition-colors hover:bg-gold-500"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            {t('اطلبوا عرض سعر عبر واتساب')}
          </a>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-6 py-3 font-display font-bold text-white transition-colors hover:bg-white/20"
          >
            {t('فتح نموذج الحجز الذاتي')}
          </button>
        </div>
      </div>
    </section>
  );
}
