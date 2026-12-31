'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Tag } from 'lucide-react';

import { translate } from '@northstars/i18n';

import { PACKAGES as TRAVEL_PACKAGES, SERVICES } from '@/catalogue';
import {
  AdminShell,
  adminFetch,
  adminLogout,
  useAdminLang,
  useRequireAdmin
} from '@/components/admin/admin-shell';

const TR = {
  ar: {
    title: 'أسعار الباقات',
    subtitle: 'تعديل أسعار الباقات والخدمات المستخدمة في صفحة الدفع والحجز',
    hint: 'التغييرات تُحدّث السعر الفعلي في Stripe والحجز فورًا، وتظهر على الموقع مباشرة.',
    packageCol: 'الباقة',
    serviceCol: 'الخدمة',
    nameCol: 'الاسم على Stripe',
    priceCol: 'السعر (RM)',
    save: 'حفظ الأسعار',
    saving: 'جارٍ الحفظ…',
    saved: 'تم حفظ الأسعار بنجاح.',
    error: 'حدث خطأ، يُرجى المحاولة مرة أخرى.',
    invalid: 'سعر غير صالح — يجب أن يكون رقمًا أكبر من صفر.',
    noChanges: 'لا توجد تغييرات للحفظ.'
  },
  en: {
    title: 'Package prices',
    subtitle: 'Edit the prices of packages and services used at checkout and booking',
    hint: 'Changes update the live Stripe checkout price immediately and appear on the site.',
    packageCol: 'Package',
    serviceCol: 'Service',
    nameCol: 'Stripe display name',
    priceCol: 'Price (RM)',
    save: 'Save prices',
    saving: 'Saving…',
    saved: 'Prices saved successfully.',
    error: 'An error occurred. Please try again.',
    invalid: 'Invalid price — must be a number greater than zero.',
    noChanges: 'No changes to save.'
  }
};

export default function AdminPackagePrices() {
  const router = useRouter();
  const [lang, setLang] = useAdminLang();
  const user = useRequireAdmin();
  const t = (key: keyof typeof TR.ar) => TR[lang][key];

  const [prices, setPrices] = useState<Record<string, number>>({});
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [names, setNames] = useState<Record<string, string>>({});
  const [nameDraft, setNameDraft] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useState('');
  const [error, setError] = useState('');

  const products = useMemo(
    () =>
      [...TRAVEL_PACKAGES, ...SERVICES]
        // Quote-only services have no online price and no checkout row.
        .filter((product) => product.myr !== null)
        .map((product) => ({
          id: product.id,
          title: translate(product.title, lang === 'ar' ? 'ar' : 'en'),
          kind: product.kind === 'package' ? ('package' as const) : ('service' as const)
        })),
    [lang]
  );

  useEffect(() => {
    if (!user) return;
    adminFetch('/package-prices')
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            packages?: Record<string, number>;
            names?: Record<string, string>;
          } | null
        ) => {
          if (!data || !data.packages) return;
          setPrices(data.packages);
          setDraft(
            Object.fromEntries(
              Object.entries(data.packages).map(([id, value]) => [id, String(value)])
            )
          );
          const nextNames = data.names || {};
          setNames(nextNames);
          setNameDraft({ ...nextNames });
        }
      )
      .catch(() => setError(t('error')));
  }, [user]);

  const save = async () => {
    if (busy) return;
    setBusy(true);
    setFlash('');
    setError('');
    const changed: Record<string, number> = {};
    for (const product of products) {
      const raw = draft[product.id];
      if (raw === undefined || raw.trim() === '') continue;
      const value = Number(raw);
      if (!Number.isFinite(value) || value < 1) {
        setError(t('invalid'));
        setBusy(false);
        return;
      }
      if (Math.round(value) !== Number(prices[product.id])) changed[product.id] = Math.round(value);
    }
    const nameChanges: Record<string, string> = {};
    for (const product of products) {
      const raw = (nameDraft[product.id] ?? '').trim();
      if (!raw) continue;
      if (raw !== (names[product.id] || '')) nameChanges[product.id] = raw;
    }
    if (!Object.keys(changed).length && !Object.keys(nameChanges).length) {
      setFlash(t('noChanges'));
      setBusy(false);
      return;
    }
    try {
      const res = await adminFetch('/package-prices', {
        method: 'PUT',
        body: JSON.stringify({ prices: changed, names: nameChanges })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error === 'invalid_price' ? t('invalid') : t('error'));
        return;
      }
      if (data.prices) {
        setPrices(data.prices);
        setDraft(
          Object.fromEntries(Object.entries(data.prices).map(([id, value]) => [id, String(value)]))
        );
      }
      if (data.names) {
        setNames(data.names);
        setNameDraft({ ...data.names });
      }
      setFlash(t('saved'));
    } catch {
      setError(t('error'));
    } finally {
      setBusy(false);
    }
  };

  const packages = products.filter((product) => product.kind === 'package');
  const services = products.filter((product) => product.kind === 'service');

  const row = (product: { id: string; title: string }) => (
    <tr key={product.id}>
      <td className="px-4 py-2 font-bold text-ocean-800">{product.title}</td>
      <td className="px-4 py-2 text-xs text-ocean-400" dir="ltr">
        {product.id}
      </td>
      <td className="px-4 py-2">
        <input
          type="text"
          value={nameDraft[product.id] ?? ''}
          onChange={(e) => setNameDraft((prev) => ({ ...prev, [product.id]: e.target.value }))}
          aria-label={product.title + ' — ' + t('nameCol')}
          placeholder={product.title}
          className="w-full min-w-48 rounded-lg border border-line px-2 py-1.5 text-xs focus:border-emerald-600 focus:outline-none"
        />
      </td>
      <td className="px-4 py-2 text-end">
        <input
          type="number"
          min={1}
          value={draft[product.id] ?? ''}
          onChange={(e) => setDraft((prev) => ({ ...prev, [product.id]: e.target.value }))}
          aria-label={product.title + ' — ' + t('priceCol')}
          className="w-28 rounded-lg border border-line px-2 py-1.5 text-end text-sm focus:border-emerald-600 focus:outline-none"
          dir="ltr"
        />
      </td>
    </tr>
  );

  return (
    <AdminShell
      title={t('title')}
      icon={Tag}
      lang={lang}
      onLangChange={setLang}
      onLogout={async () => {
        await adminLogout();
        router.replace('/admin/login/');
      }}
    >
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        <h2 className="mb-1 font-display text-xl font-bold text-ocean-900">{t('title')}</h2>
        <p className="mb-1 text-sm text-ocean-500">{t('subtitle')}</p>
        <p className="mb-6 text-xs text-ocean-400">{t('hint')}</p>

        {flash && (
          <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-bold text-emerald-700">
            {flash}
          </div>
        )}
        {error && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-bold text-red-700">
            {error}
          </div>
        )}

        <div className="overflow-x-auto rounded-2xl border border-line-soft bg-white shadow-sm">
          <table className="w-full text-sm">
            <thead className="bg-sand-100 text-ocean-600">
              <tr>
                <th className="px-4 py-3 text-start">{t('packageCol')}</th>
                <th className="px-4 py-3 text-start">ID</th>
                <th className="px-4 py-3 text-start">{t('nameCol')}</th>
                <th className="px-4 py-3 text-end">{t('priceCol')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line-soft">{packages.map(row)}</tbody>
            {services.length > 0 && (
              <>
                <thead className="bg-sand-100 text-ocean-600">
                  <tr>
                    <th className="px-4 py-3 text-start" colSpan={4}>
                      {t('serviceCol')}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line-soft">{services.map(row)}</tbody>
              </>
            )}
          </table>
        </div>

        <div className="mt-4 flex items-center gap-2">
          <button
            type="button"
            onClick={save}
            disabled={busy}
            className="rounded-full bg-emerald-600 px-5 py-2 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
          >
            {busy ? t('saving') : t('save')}
          </button>
        </div>
      </div>
    </AdminShell>
  );
}
