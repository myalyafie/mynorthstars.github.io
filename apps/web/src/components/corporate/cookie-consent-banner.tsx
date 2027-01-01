'use client';

import { useEffect, useState } from 'react';

import { ShieldCheck, X } from 'lucide-react';

import { useLanguage } from '@northstars/i18n/react';

/** Cookie consent banner shown on first visit. PDPA / GDPR compliant:
 * analytics are disabled until the visitor explicitly accepts. Choice is
 * stored in localStorage under `ns_consent` and can be changed anytime
 * via the Cookie Settings link in the footer. */
export function CookieConsentBanner() {
  const { locale, t } = useLanguage();
  const [show, setShow] = useState<boolean | null>(null); // null = checking

  const dir = locale === 'ar' ? 'rtl' : 'ltr';

  useEffect(() => {
    let consent: string | null = null;
    try {
      consent = window.localStorage.getItem('ns_consent');
    } catch {
      /* storage unavailable – treat as not consented */
    }
    setShow(consent !== 'granted' && consent !== 'denied');
  }, []);

  const accept = () => {
    try {
      window.localStorage.setItem('ns_consent', 'granted');
    } catch {
      /* ignore */
    }
    setShow(false);
    // Dispatch so analytics-tracker can re-initialize with consent.
    window.dispatchEvent(new CustomEvent('ns-consent-changed', { detail: { granted: true } }));
  };

  const deny = () => {
    try {
      window.localStorage.setItem('ns_consent', 'denied');
    } catch {
      /* ignore */
    }
    setShow(false);
    window.dispatchEvent(new CustomEvent('ns-consent-changed', { detail: { granted: false } }));
  };

  if (!show) return null;

  return (
    <div
      role="region"
      className="fixed inset-0 z-[100] flex items-end justify-center p-4 sm:p-6 pointer-events-none"
      aria-label={t('إشعار بملفات تعريف الارتباط')}
      dir={dir}
    >
      <div className="pointer-events-auto relative w-full sm:max-w-md rounded-2xl border border-line bg-white shadow-2xl p-6 sm:p-8">
        <div className="flex items-start gap-3">
          <ShieldCheck className="h-5 w-5 shrink-0 text-emerald-600 mt-0.5" aria-hidden="true" />
          <div className="flex-1">
            <h3 className="font-display font-bold text-lg text-ocean-900 mb-1">
              {t('ملفات تعريف ارتباط الموقع')}
            </h3>
            <p className="text-sm text-ocean-600 leading-relaxed mb-4">
              {t(
                'نستخدم ملفات تعريف الارتباط لتحليل الزيارات بشكل مجهول وتحسين الموقع. لا تُستخدم ملفات تعريف الارتباط الإعلانية إلا بموافقتكم. يمكن تعديل هذا الاختيار في أي وقت من إعدادات ملفات تعريف الارتباط في تذييل الصفحة.'
              )}
            </p>
            <div className="flex gap-2 sm:gap-3">
              <button
                type="button"
                onClick={accept}
                className="flex-1 rounded-full bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-emerald-700"
              >
                {t('قبول')}
              </button>
              <button
                type="button"
                onClick={deny}
                className="flex-1 rounded-full border border-line bg-white px-4 py-2.5 text-xs font-bold text-ocean-700 transition-colors hover:bg-sand-50"
              >
                {t('رفض')}
              </button>
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setShow(false)}
          className="absolute end-3 top-3 rounded-full p-1 text-ocean-400 transition-colors hover:text-ocean-600"
          aria-label={t('إغلاق')}
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
