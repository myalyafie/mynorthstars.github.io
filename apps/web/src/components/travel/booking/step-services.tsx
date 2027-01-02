'use client';

import { useLanguage } from '@northstars/i18n/react';

import { getBookableExtraServices } from '@/booking/wizard';
import type { UseBooking } from '@/booking/use-booking';

export function StepServices({ booking }: { booking: UseBooking }) {
  const { t } = useLanguage();
  const { state, formatMoney, toggleExtraServiceSelection } = booking;
  const services = getBookableExtraServices(state);

  return (
    <fieldset>
      <legend className="sr-only">{t('الخدمات الإضافية')}</legend>

      <p className="mb-6 text-sm text-ocean-600">
        {t('يمكنكم إضافة خدمات إضافية لرحلتكم. جميع الأسعار بالرنغت الماليزي (MYR).')}
      </p>

      <div
        data-testid="wizard-services-grid"
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
      >
        {services.map((service) => {
          const selected = state.extraServices[service.id];
          return (
            <button
              key={service.id}
              type="button"
              aria-pressed={selected}
              onClick={() => toggleExtraServiceSelection(service.id)}
              className={[
                'group relative rounded-xl border p-4 text-start transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2',
                selected
                  ? 'border-emerald-600 bg-emerald-50 shadow-sm ring-1 ring-emerald-500/40'
                  : 'border-line-soft bg-white hover:-translate-y-0.5 hover:border-emerald-600 hover:bg-emerald-50/70 hover:shadow-md active:translate-y-0'
              ].join(' ')}
            >
              {selected && (
                <span className="absolute top-2 left-2 rtl:left-auto rtl:right-2 rounded-full bg-emerald-600 p-1 text-white">
                  <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                </span>
              )}
              <div className="flex items-start gap-3">
                <span className="shrink-0 rounded-xl bg-emerald-50 p-3 text-emerald-600">
                  {service.icon && (
                    <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={service.icon} />
                    </svg>
                  )}
                  {!service.icon && (
                    <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                    </svg>
                  )}
                </span>
                <div className="flex-1 min-w-0">
                  <h4 className="font-display font-bold text-ocean-700 group-hover:text-ocean-900 transition-colors">
                    {t(service.label)}
                  </h4>
                  {service.subtitle && (
                    <p className="mt-0.5 text-sm text-ocean-500">{t(service.subtitle)}</p>
                  )}
                  <p className="mt-2 font-display font-black text-emerald-600">
                    {formatMoney(service.price)}
                    {service.priceUnit && <span className="font-normal text-sm text-ocean-500"> / {t(service.priceUnit)}</span>}
                  </p>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {Object.keys(state.extraServices).some((id) => state.extraServices[id]) && (
        <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
          <p className="font-bold text-emerald-700">{t('إجمالي الخدمات الإضافية')}</p>
          <p className="mt-1 font-display text-xl font-black text-emerald-600">
            {formatMoney(
              services.reduce((sum, s) => (state.extraServices[s.id] ? sum + s.price : sum), 0)
            )}
          </p>
        </div>
      )}
    </fieldset>
  );
}