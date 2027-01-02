'use client';

import { useLanguage } from '@northstars/i18n/react';

import { BOOKABLE_PRODUCTS, COUNTRIES, packagesByCountry } from '@/catalogue';
import type { UseBooking } from '@/booking/use-booking';
import { quoteFor } from '@/booking/wizard';
import { isService } from '@/booking/types';
import { livePriceFor, useLivePackagePrices } from '@/lib/live-prices';

export function StepPackage({ booking }: { booking: UseBooking }) {
  const { t } = useLanguage();
  const { state, product, formatMoney } = booking;
  const quoted = quoteFor(state, product);
  const livePrices = useLivePackagePrices();

  const grouped = COUNTRIES.map((country) => ({
    label: country.label,
    products: packagesByCountry(country.key)
  }));

  return (
    <fieldset>
      <legend className="sr-only">{t('اختيار الباقة')}</legend>

      <label htmlFor="wizPackage" className="mb-2 block text-sm font-bold text-ocean-700">
        {t('اختر الباقة')}
      </label>
      <select
        id="wizPackage"
        value={state.packageId}
        onChange={(event) => booking.set('packageId', event.target.value)}
        className="w-full rounded-xl border border-line-soft px-4 py-3 text-sm transition-colors hover:border-line focus:border-emerald-600 focus:outline-none"
      >
        {grouped.map((group) => (
          <optgroup key={group.label} label={t(group.label)}>
            {group.products.map((entry) => (
              <option key={entry.id} value={entry.id}>
                {t(entry.title)} – {livePriceFor(livePrices, entry.id, entry.myr)} {t('ر.م')}
              </option>
            ))}
          </optgroup>
        ))}
      </select>

      <div className="mt-4 grid gap-2 sm:grid-cols-2" data-testid="wizard-package-cards">
        {grouped.flatMap((group) => group.products).map((entry) => {
          const selected = entry.id === state.packageId;
          const handleSelect = () => {
            booking.set('packageId', entry.id);
            // Auto-advance: skip step 2 (extra services) for standalone services
            if (state.step === 1) {
              const next = isService(entry.id) ? 3 : 2;
              booking.set('step', next);
            }
          };
          return (
            <div
              key={entry.id}
              className={[
                'group rounded-xl border px-4 py-3 text-start text-sm transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 relative',
                selected
                  ? 'border-emerald-600 bg-emerald-50 shadow-sm ring-1 ring-emerald-500/40'
                  : 'border-line-soft bg-white hover:-translate-y-0.5 hover:border-emerald-600 hover:bg-emerald-50/70 hover:shadow-md active:translate-y-0'
              ].join(' ')}
            >
              {selected && (
                <div className="absolute top-2 right-2 rtl:right-auto rtl:left-2 bg-emerald-600 text-white px-2 py-0.5 rounded-full text-xs font-bold">
                  ✓ {t('مُضافة للسلة')}
                </div>
              )}
              <div className="pr-8">
                <h4 className="font-display font-bold text-ocean-700 transition-colors group-hover:text-ocean-900">
                  {t(COUNTRIES.find((c) => c.key === entry.country)?.label ?? '') + ' · '}
                  {t(entry.title)}
                </h4>
                <div className="mt-1 flex items-center justify-between gap-2 text-xs text-ocean-500">
                  <span>{t(entry.cities)}</span>
                  <span className="shrink-0 font-bold text-emerald-600 transition-colors group-hover:text-emerald-700">
                    {(() => {
                      const myr = livePriceFor(livePrices, entry.id, entry.myr);
                      return myr !== null ? formatMoney(myr) : t('حسب الطلب');
                    })()}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={handleSelect}
                className={[
                  'absolute right-3 rtl:right-auto rtl:left-3 top-1/2 -translate-y-1/2 px-3 py-1.5 rounded-full text-xs font-bold transition-all',
                  selected
                    ? 'bg-emerald-100 text-emerald-700 cursor-default'
                    : 'bg-gold-400 text-ocean-900 hover:bg-gold-500'
                ].join(' ')}
                disabled={selected}
              >
                {selected ? t('مُضافة') : t('أضف للسلة')}
              </button>
            </div>
          );
        })}
      </div>

      <div
        data-testid="wizard-package-info"
        className="mt-4 rounded-xl border border-line-soft bg-sand-100 p-4 text-sm leading-relaxed text-ocean-600"
      >
        {product ? (
          <>
            <strong className="block text-ocean-700">
              {product.kind === 'package'
                ? t(COUNTRIES.find((c) => c.key === product.country)?.label ?? '') + ' · '
                : ''}
              {t(product.title)}
            </strong>
            <span>
              {product.kind === 'package' ? t(product.cities) : t(product.subtitle ?? '')}
            </span>
            <span className="mt-1 flex items-center gap-2 font-display font-black text-emerald-600">
              {formatMoney(quoted.total)}
              {quoted.season ? (
                <span className="text-[11px] font-bold text-gold-600">
                  {t(quoted.season.label)}
                </span>
              ) : null}
            </span>
          </>
        ) : (
          t('اختر باقة لعرض تفاصيلها.')
        )}
      </div>
    </fieldset>
  );
}
