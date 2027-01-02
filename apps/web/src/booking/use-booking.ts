'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { useLanguage } from '@northstars/i18n/react';
import type { Currency } from '@northstars/travel-core';

import { productById, PACKAGES, type TravelProduct } from '@/catalogue';
import { trackEvent } from '@/lib/analytics';
import { useLivePackagePrices, withLivePrice } from '@/lib/live-prices';
import { useCurrency, displayPrice } from '@/components/travel/currency-context';
import { readTravelState, useTravelSearch } from '@/components/travel/search-context';

import {
  BOOKING_DRAFT_KEY,
  BOOKING_ORDERS_KEY,
  buildMessage,
  checkoutRequestBody,
  ensureReference,
  goBack,
  goNext,
  guestLabel,
  handoffFor,
  canJumpTo,
  normalizePaymentPlan,
  orderRecord,
  parseDraft,
  paymentContext,
  serializeDraft,
  toggleAddon,
  toggleExtraService,
  activeExtraServiceIds,
  validateStep,
  whatsappUrl
} from './wizard';
import {
  initialBookingState,
  isService,
  ADDONS,
  type AddonId,
  type AddonSelection,
  type BookingState,
  type ServiceId,
  type WizardStep
} from './types';
import { loadCart, saveCart, CART_STORAGE_KEY } from './cart-utils';

export interface BookingSuccess {
  reference: string;
  kind: 'stripe-link' | 'stripe-dynamic' | 'whatsapp';
  /** Stripe URL when a fixed link was used (for the "pay now" button). */
  url: string;
}

export interface UseBooking {
  state: BookingState;
  product: TravelProduct | undefined;
  minDate: string;
  /** True once the draft/URL state has been restored on the client. */
  ready: boolean;
  error: string;
  submitting: boolean;
  /** True while the dynamic Stripe checkout API call is in flight. */
  submittingDynamic: boolean;
  success: BookingSuccess | null;
  /** Display currency (the Stripe charge is always MYR). */
  currency: Currency;
  formatMoney: (myr: number) => string;
  set: <K extends keyof BookingState>(key: K, value: BookingState[K]) => void;
  toggleAddonSelection: (id: AddonId) => void;
  toggleExtraServiceSelection: (id: ServiceId) => void;
  next: () => void;
  back: () => void;
  jumpTo: (step: WizardStep) => void;
  submit: (turnstileToken?: string) => Promise<void>;
  restart: () => void;
}

/**
 * The single authoritative booking state.
 * - package/date are read from and synced to the URL (never personal data)
 * - the draft lives in sessionStorage (legacy key) and is validated on restore
 * - the reference is generated once and preserved
 */
export function useBooking(): UseBooking {
  const { selectedPackageId, date: urlDate, setDate, selectPackage } = useTravelSearch();
  const { t } = useLanguage();
  const { currency } = useCurrency();
  // Admin-editable prices from the live price map (falls back to catalogue defaults).
  const livePrices = useLivePackagePrices();

  const [state, setState] = useState<BookingState>(() => initialBookingState());
  const [hydrated, setHydrated] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittingDynamic, setSubmittingDynamic] = useState(false);
  const [success, setSuccess] = useState<BookingSuccess | null>(null);
  const submittingRef = useRef(false);
  // Only user interactions write package/date to the URL – a plain page load
  // or a draft restore must not add query parameters by itself.
  const interactedRef = useRef(false);

  const minDate = useMemo(() => {
    // The travel agency runs on Malaysia time (UTC+8): the earliest bookable
    // day is "today in Kuala Lumpur", independent of the device timezone.
    const now = new Date();
    const kl = new Date(now.getTime() + 8 * 3600 * 1000);
    return kl.toISOString().split('T')[0] ?? '';
  }, []);

  const formatMoney = useCallback(
    (myr: number) => {
      const { amount, label } = displayPrice(myr, currency);
      return amount + ' ' + t(label);
    },
    [currency, t]
  );

  // Restore once: URL package/date win over the stored draft, invalid drafts are dropped.
  // localStorage cart is used as a fallback when sessionStorage draft is missing
  // (e.g. after browser restart).
  useEffect(() => {
    const url = readTravelState(window.location.search);
    let draft: BookingState | null;
    try {
      draft = parseDraft(window.sessionStorage.getItem(BOOKING_DRAFT_KEY));
    } catch {
      draft = null;
    }
    // Fall back to localStorage cart if sessionStorage draft is missing
    if (!draft) {
      const cart = loadCart();
      if (cart && cart.packageId) {
        draft = {
          ...initialBookingState(),
          packageId: cart.packageId,
          productType: cart.productType ?? 'package',
          quantity: cart.quantity ?? 1,
          date: cart.date ?? '',
          addons: cart.addons ?? (ADDONS.reduce((acc, a) => ({ ...acc, [a.id]: false }), {} as AddonSelection)),
          extraServices: cart.extraServices ?? {}
        };
      }
    }
    const base = draft ?? initialBookingState();
    const validPackage = (id?: string | null) => (id && productById(id) ? id : '');
    setState({
      ...base,
      // Same default as the legacy wizard: the first package is preselected
      packageId:
        validPackage(url.selectedPackageId) ||
        validPackage(base.packageId) ||
        PACKAGES[0]?.id ||
        '',
      date: url.date || base.date
    });
    setHydrated(true);
  }, []);

  // Entry points (package card CTA, homepage search) update the URL after the
  // wizard has mounted – follow those changes without creating a loop.
  // Choosing a package from a card also advances past the package step: the
  // user came to book, so the huge step-1 list must not block the journey.
  useEffect(() => {
    if (!hydrated) return;
    if (selectedPackageId && selectedPackageId !== state.packageId) {
      setState((current) => ({
        ...current,
        packageId: selectedPackageId,
        step: current.step === 1 ? 2 : current.step
      }));
      setError('');
    }
  }, [selectedPackageId, hydrated, state.packageId]);

  useEffect(() => {
    if (!hydrated || !urlDate || urlDate === state.date) return;
    setState((current) => ({ ...current, date: urlDate }));
  }, [urlDate, hydrated, state.date]);

  // Keep the payment plan valid when the package (or season/date) changes.
  useEffect(() => {
    if (!hydrated) return;
    setState((current) => {
      const base = productById(current.packageId);
      const next = normalizePaymentPlan(
        current,
        base ? withLivePrice(base, livePrices) : undefined
      );
      return next === current ? current : next;
    });
  }, [hydrated, state.packageId, state.date, state.guestsIndex, state.addons, livePrices]);

  // Persist the draft on every change (the legacy only saved on navigation –
  // documented improvement) and drop it once the booking was submitted.
  // Also persist cart-relevant fields to localStorage so the header mini-cart
  // survives page reloads and browser restarts.
  useEffect(() => {
    if (!hydrated) return;
    try {
      if (success) {
        window.sessionStorage.removeItem(BOOKING_DRAFT_KEY);
        window.localStorage.removeItem(CART_STORAGE_KEY);
      } else {
        window.sessionStorage.setItem(BOOKING_DRAFT_KEY, serializeDraft(state));
        saveCart({
          packageId: state.packageId,
          productType: state.productType,
          quantity: state.quantity,
          date: state.date,
          addons: state.addons,
          extraServices: state.extraServices
        });
      }
    } catch {
      /* storage may be unavailable */
    }
  }, [state, hydrated, success]);

  // Keep package/date in the URL (non-personal data only).
  useEffect(() => {
    if (!hydrated || !interactedRef.current) return;
    const url = readTravelState(window.location.search);
    if (state.packageId && url.selectedPackageId !== state.packageId)
      selectPackage(state.packageId);
    if (url.date !== state.date) setDate(state.date);
  }, [state.packageId, state.date, hydrated, selectPackage, setDate]);

  const baseProduct = productById(state.packageId);
  const product = baseProduct ? withLivePrice(baseProduct, livePrices) : undefined;

  const set = useCallback(<K extends keyof BookingState>(key: K, value: BookingState[K]) => {
    interactedRef.current = true;
    setState((current) => {
      const next = { ...current, [key]: value };
      // Auto-detect product type when package changes
      if (key === 'packageId') {
        next.productType = isService(value as string) ? 'service' : 'package';
      }
      return next;
    });
  }, []);

  const toggleAddonSelection = useCallback((id: AddonId) => {
    setState((current) => toggleAddon(current, id));
  }, []);

  const toggleExtraServiceSelection = useCallback((id: ServiceId) => {
    setState((current) => toggleExtraService(current, id));
  }, []);

  const next = useCallback(() => {
    const validation = validateStep(state, minDate);
    if (!validation.ok) {
      setError(validation.error ?? '');
      return;
    }
    setError('');
    if (state.step === 1) {
      trackEvent('wizard_start', {
        category: 'travel',
        item_id: state.packageId || '',
        item_name: state.packageId || ''
      });
    }
    setState((current) => goNext(current));
  }, [state, minDate]);

  const back = useCallback(() => {
    setError('');
    setState((current) => goBack(current));
  }, []);

  const jumpTo = useCallback((step: WizardStep) => {
    setError('');
    setState((current) => (canJumpTo(current, step) ? { ...current, step } : current));
  }, []);

  const submit = useCallback(
    async (turnstileToken = '') => {
      if (submittingRef.current || success) return; // duplicate-submission guard
      // Re-validate every step – a restored draft can bypass the stepper.
      for (const step of [1, 2, 3, 4, 5] as WizardStep[]) {
        const validation = validateStep({ ...state, step }, minDate);
        if (!validation.ok) {
          setError(validation.error ?? '');
          setState((current) => ({ ...current, step }));
          return;
        }
      }
      setError('');
      submittingRef.current = true;
      setSubmitting(true);

      const withReference = ensureReference(state);
      const reference = withReference.reference as string;
      setState(withReference);

      const baseCurrent = productById(state.packageId);
      const currentProduct = baseCurrent ? withLivePrice(baseCurrent, livePrices) : undefined;
      const payment = paymentContext(state, currentProduct);
      const handoff = handoffFor(state, reference, currentProduct, { t, formatMoney });
      trackEvent('pay_click', {
        category: 'travel',
        value: payment.amountDue,
        currency: 'MYR',
        item_id: state.packageId,
        item_name: currentProduct?.title || state.packageId
      });

      // The Worker may replace a weak client reference with its own 40-bit ref
      // (returned in the /api/checkout response) — keep the order record in sync.
      let finalReference = reference;
      const isDynamic = handoff.kind === 'stripe-dynamic';
      if (isDynamic) setSubmittingDynamic(true);
      try {
        if (isDynamic) {
          // No fixed link fits: ask the Worker for the exact Checkout Session.
          const pending = window.open('about:blank', '_blank');
          let target = whatsappUrl(
            buildMessage(state, currentProduct, reference, { t, formatMoney })
          );
          try {
            const response = await fetch('/api/checkout', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(checkoutRequestBody(state, reference, turnstileToken))
            });
            const data = (await response.json().catch(() => ({}))) as {
              url?: string;
              ref?: string;
            };
            if (response.ok && data.url) target = data.url;
            if (response.ok && data.ref) finalReference = data.ref;
          } catch {
            /* fall back to WhatsApp */
          }
          if (pending) pending.location.href = target;
          else window.open(target, '_blank', 'noopener');
        } else {
          window.open(handoff.url, '_blank', 'noopener');
          // WhatsApp / bank-transfer / phone / installment handoffs do not go
          // through Stripe, so persist the request server-side before the tab
          // navigates. Otherwise it exists only in the WhatsApp message and
          // browser localStorage.
          if (handoff.kind === 'whatsapp') {
            try {
              const leadRes = await fetch('/api/lead', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  name: state.name,
                  phone: state.phone,
                  email: state.email,
                  dest: currentProduct?.title || state.packageId,
                  marketing: state.marketing,
                  business: 'travel',
                  notes: [
                    'Booking request ' + finalReference,
                    'Date: ' + (state.date || '-'),
                    'Guests: ' + guestLabel(state),
                    'Payment: ' + state.payMode + ' / ' + state.payChannel,
                    state.notes ? 'Notes: ' + state.notes : ''
                  ]
                    .filter(Boolean)
                    .join(' | ')
                    .slice(0, 2000)
                })
              });
              if (!leadRes.ok) setError('تعذّر حفظ الطلب، يرجى المحاولة مرة أخرى.');
            } catch {
              setError('تعذّر حفظ الطلب، يرجى المحاولة مرة أخرى.');
            }
          }
        }

        // Local order history – same key and shape as the legacy site
        try {
          const orders = JSON.parse(
            window.localStorage.getItem(BOOKING_ORDERS_KEY) ?? '[]'
          ) as unknown[];
          orders.push(orderRecord(state, finalReference, payment.amountDue, payment.total));
          window.localStorage.setItem(BOOKING_ORDERS_KEY, JSON.stringify(orders));
        } catch {
          /* ignore */
        }

        setSuccess({
          reference: finalReference,
          kind: handoff.kind,
          url: handoff.kind === 'stripe-link' ? handoff.url : ''
        });
      } finally {
        submittingRef.current = false;
        setSubmitting(false);
        setSubmittingDynamic(false);
      }
    },
    [state, success, minDate, t, formatMoney, livePrices]
  );

  const restart = useCallback(() => {
    // A fresh booking must also clear the URL state, otherwise the
    // follow-URL effect below would immediately re-apply the old package
    // and jump back past step 1.
    interactedRef.current = false;
    setState(initialBookingState());
    setSuccess(null);
    setError('');
    selectPackage('');
    setDate('');
    try {
      window.sessionStorage.removeItem(BOOKING_DRAFT_KEY);
      window.localStorage.removeItem(CART_STORAGE_KEY);
    } catch {
      /* ignore */
    }
  }, [selectPackage, setDate]);

  return {
    state,
    product,
    minDate,
    ready: hydrated,
    error,
    submitting,
    submittingDynamic,
    success,
    currency,
    formatMoney,
    set,
    toggleAddonSelection,
    toggleExtraServiceSelection,
    next,
    back,
    jumpTo,
    submit,
    restart
  };
}
