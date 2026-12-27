'use client';

import { useCallback, useEffect, useState } from 'react';
import { Mail, Plus, X } from 'lucide-react';

import { adminFetch, type AdminLang } from '@/components/admin/admin-shell';

interface ReportGroup {
  key: string;
  name: string;
  recipients: string[];
}

const TR = {
  ar: {
    title: 'مستلمو التقارير اليومية',
    subtitle:
      'عناوين البريد التي تستلم التقرير اليومي لكل مجموعة. أضف أو احذف العناوين — كل مجموعة تستلم تقريرها الخاص فقط.',
    add: 'إضافة',
    remove: 'حذف',
    placeholder: 'بريد إلكتروني جديد',
    empty: 'لا يوجد مستلمون — لن يُرسل تقرير هذه المجموعة.',
    loading: 'جاري التحميل...',
    error: 'تعذّر تحديث المستلمين، حاول مرة أخرى.',
    invalid: 'الرجاء إدخال بريد إلكتروني صحيح.'
  },
  en: {
    title: 'Daily report recipients',
    subtitle:
      'Receiving addresses for each group\u2019s daily report. Add or remove addresses — every group receives only its own report.',
    add: 'Add',
    remove: 'Remove',
    placeholder: 'New email address',
    empty: 'No recipients — this group\u2019s report will not be sent.',
    loading: 'Loading...',
    error: 'Could not update recipients. Please try again.',
    invalid: 'Please enter a valid email address.'
  }
};

/** Super-admin panel: per-group daily analytics report recipients (add/remove). */
export function ReportRecipientsPanel({ lang }: { lang: AdminLang }) {
  const t = (key: keyof typeof TR.ar) => TR[lang][key];
  const [groups, setGroups] = useState<ReportGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminFetch('/report-recipients');
      if (!res.ok) throw new Error('load');
      const data = await res.json();
      setGroups(data.groups || []);
    } catch {
      setError(t('error'));
    } finally {
      setLoading(false);
    }
  }, [lang]);

  useEffect(() => {
    void load();
  }, [load]);

  const save = async (business: string, recipients: string[]) => {
    setBusy(business);
    setError('');
    try {
      const res = await adminFetch('/report-recipients', {
        method: 'PUT',
        body: JSON.stringify({ business, recipients })
      });
      if (!res.ok) throw new Error('save');
      const data = await res.json();
      const next: string[] = data.recipients || [];
      setGroups((prev) =>
        prev.map((group) => (group.key === business ? { ...group, recipients: next } : group))
      );
    } catch {
      setError(t('error'));
    } finally {
      setBusy('');
    }
  };

  const addRecipient = (group: ReportGroup) => {
    const email = (drafts[group.key] || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError(t('invalid'));
      return;
    }
    if (group.recipients.includes(email)) {
      setDrafts((d) => ({ ...d, [group.key]: '' }));
      return;
    }
    setDrafts((d) => ({ ...d, [group.key]: '' }));
    void save(group.key, [...group.recipients, email]);
  };

  const removeRecipient = (group: ReportGroup, email: string) => {
    void save(
      group.key,
      group.recipients.filter((address) => address !== email)
    );
  };

  return (
    <section className="rounded-2xl border border-line-soft bg-white p-5 shadow-sm">
      <div className="mb-1 flex items-center gap-2">
        <Mail className="h-4 w-4 text-emerald-600" aria-hidden="true" />
        <h3 className="font-display text-base font-bold text-ocean-900">{t('title')}</h3>
      </div>
      <p className="mb-4 text-xs text-ocean-500">{t('subtitle')}</p>

      {error ? (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-bold text-red-700">
          {error}
        </div>
      ) : null}

      {loading ? (
        <p className="text-xs text-ocean-400">{t('loading')}</p>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {groups.map((group) => (
            <div
              key={group.key}
              className="rounded-xl border border-line-soft bg-sand-50/40 p-4"
            >
              <p className="mb-2 text-sm font-bold text-ocean-800">{group.name}</p>
              {group.recipients.length ? (
                <ul className="mb-3 flex flex-wrap gap-1.5">
                  {group.recipients.map((email) => (
                    <li
                      key={email}
                      className="inline-flex items-center gap-1 rounded-full border border-line-soft bg-white px-2.5 py-1 text-[11px] font-bold text-ocean-700"
                      dir="ltr"
                    >
                      <span className="max-w-[200px] truncate">{email}</span>
                      <button
                        type="button"
                        onClick={() => removeRecipient(group, email)}
                        disabled={busy === group.key}
                        aria-label={`${t('remove')} ${email}`}
                        className="rounded-full p-0.5 text-ocean-400 transition-colors hover:bg-red-50 hover:text-red-600 disabled:opacity-40"
                      >
                        <X className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mb-3 text-[11px] text-ocean-400">{t('empty')}</p>
              )}
              <div className="flex items-center gap-1.5">
                <input
                  type="email"
                  dir="ltr"
                  value={drafts[group.key] || ''}
                  placeholder={t('placeholder')}
                  aria-label={`${group.name} — ${t('placeholder')}`}
                  onChange={(event) =>
                    setDrafts((d) => ({ ...d, [group.key]: event.target.value }))
                  }
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      event.preventDefault();
                      addRecipient(group);
                    }
                  }}
                  className="min-w-0 flex-1 rounded-lg border border-line bg-white px-2.5 py-1.5 text-xs text-ocean-800 focus:border-emerald-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => addRecipient(group)}
                  disabled={busy === group.key}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-bold text-white transition-colors hover:bg-emerald-700 disabled:opacity-50"
                >
                  <Plus className="h-3 w-3" aria-hidden="true" />
                  {t('add')}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
