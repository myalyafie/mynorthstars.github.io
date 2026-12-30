'use client';

import { useLanguage } from '@northstars/i18n/react';

/** Clears the saved analytics consent and reloads so the banner can be answered again. */
export function CookieSettingsButton({ className }: { className?: string }) {
  const { t } = useLanguage();
  return (
    <button
      type="button"
      onClick={() => {
        try {
          window.localStorage.removeItem('ns_consent');
        } catch {
          /* storage unavailable */
        }
        window.location.reload();
      }}
      className={className}
    >
      {t('ملفات تعريف الارتباط')}
    </button>
  );
}
