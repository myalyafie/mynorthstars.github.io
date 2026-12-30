'use client';

import { useEffect, useState } from 'react';

import { localizePath, translate, type Locale } from '@northstars/i18n';

import { StoreProductExperience } from '@/experiences/store-product-experience';

/** Client-only product detail page for admin-created products without a static page. */
export function ProductQueryExperience({ locale }: { locale: Locale }) {
  const t = (source: string) => translate(source, locale);
  const [slug, setSlug] = useState<string | null>(null);

  useEffect(() => {
    setSlug(new URLSearchParams(window.location.search).get('slug') || '');
  }, []);

  if (slug === null) {
    return (
      <div className="mx-auto max-w-3xl rounded-2xl border border-line-soft bg-white p-10 text-center">
        <p className="text-sm text-ocean-500">{t('جاري التحميل...')}</p>
      </div>
    );
  }

  if (!slug) {
    return (
      <div className="mx-auto max-w-3xl rounded-2xl border border-line-soft bg-white p-10 text-center">
        <p className="mb-2 font-display font-bold text-ocean-700">{t('لم نجد هذا المنتج.')}</p>
        <a
          href={localizePath('/ecommerce/', locale)}
          className="text-sm font-bold text-emerald-700 underline-offset-2 hover:underline"
        >
          {t('العودة إلى المتجر')}
        </a>
      </div>
    );
  }

  return <StoreProductExperience locale={locale} slug={slug} />;
}
