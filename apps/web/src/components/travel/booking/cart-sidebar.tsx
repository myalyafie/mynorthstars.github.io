'use client';

import { useLanguage } from '@northstars/i18n/react';
import { X, Plus, Minus, Package, ShoppingBag, CreditCard, ArrowRight } from 'lucide-react';

import type { UseBooking } from '@/booking/use-booking';
import { getBookableExtraServices, quoteFor, depositFor, schemeFor, canPayOnlineNow } from '@/booking/wizard';
import { COUNTRIES, productById } from '@/catalogue';
import { ADDONS, type AddonId } from '@/booking/types';

interface CartItem {
  id: string;
  type: 'package' | 'service' | 'addon';
  title: string;
  subtitle?: string;
  price: number;
  priceUnit?: string;
  quantity: number;
  icon?: string;
}

export function CartSidebar({ booking }: { booking: UseBooking }) {
  const { t } = useLanguage();
  const { state, formatMoney, set, toggleAddonSelection, toggleExtraServiceSelection } = booking;
  
  // Build cart items from current state
  const cartItems: CartItem[] = [];
  
  // Main package
  const pkg = productById(state.packageId);
  if (pkg && pkg.kind === 'package') {
    const country = COUNTRIES.find(c => c.key === pkg.country);
    cartItems.push({
      id: pkg.id,
      type: 'package',
      title: t(pkg.title),
      subtitle: country ? t(country.label) + ' · ' + t(pkg.cities) : t(pkg.cities),
      price: pkg.myr ?? 0,
      priceUnit: pkg.priceUnit,
      quantity: 1,
      icon: 'package'
    });
  }

  // Extra services
  const services = getBookableExtraServices();
  services.forEach(svc => {
    if (state.extraServices[svc.id]) {
      cartItems.push({
        id: svc.id,
        type: 'service',
        title: t(svc.label),
        subtitle: svc.subtitle ? t(svc.subtitle) : undefined,
        price: svc.price,
        priceUnit: svc.priceUnit,
        quantity: 1,
        icon: svc.icon
      });
    }
  });

  // Add-ons
  ADDONS.forEach((addon) => {
    if (state.addons[addon.id]) {
      cartItems.push({
        id: addon.id,
        type: 'addon',
        title: t(addon.label),
        subtitle: t(addon.note),
        price: addon.price,
        priceUnit: 'unit',
        quantity: 1,
        icon: 'shopping-bag'
      });
    }
  });

  // Calculate totals
  const packageTotal = cartItems.filter(i => i.type === 'package').reduce((sum, i) => sum + i.price * i.quantity, 0);
  const servicesTotal = cartItems.filter(i => i.type === 'service').reduce((sum, i) => sum + i.price * i.quantity, 0);
  const addonsTotal = cartItems.filter(i => i.type === 'addon').reduce((sum, i) => sum + i.price * i.quantity, 0);
  const subtotal = packageTotal + servicesTotal + addonsTotal;

  // Seasonal multiplier
  const quoted = quoteFor(state, pkg);
  const seasonalAmount = quoted.season ? quoted.total - subtotal : 0;

  const grandTotal = subtotal + seasonalAmount;
  const deposit = depositFor(grandTotal, state.packageId);

  const canPayOnline = canPayOnlineNow(state);
  const isDynamicCheckout = state.payChannel === 'online' && state.payMode !== 'installments' && !canPayOnline;

  // Remove handlers
  const removePackage = () => set('packageId', '');
  const removeService = (id: string) => toggleExtraServiceSelection(id);
  const removeAddon = (id: string) => toggleAddonSelection(id as AddonId);

  const submitLabel = canPayOnline
    ? 'ادفع الآن'
    : isDynamicCheckout
      ? 'متابعة للدفع'
      : 'تأكيد الطلب';

  if (cartItems.length === 0) return null;

  return (
    <>
      {/* Cart Sidebar - Desktop */}
      <aside className="hidden lg:block fixed right-4 top-24 bottom-24 w-80 max-h-[calc(100vh-8rem)] overflow-y-auto z-40">
        <div className="bg-white rounded-2xl shadow-xl border border-line-soft p-5 sticky top-24">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-lg font-bold text-ocean-700 flex items-center gap-2">
              <ShoppingBag className="h-5 w-5 text-emerald-600" />
              {t('ملخص الحجز')}
            </h3>
            <span className="text-sm font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-full">
              {cartItems.length} {t('عنصر' + (cartItems.length > 1 ? 'ات' : ''))}
            </span>
          </div>

          {/* Cart Items */}
          <div className="space-y-3 mb-4" data-testid="cart-items">
            {cartItems.map(item => (
              <div key={item.id} className="flex gap-3 p-3 rounded-xl border border-line-soft bg-sand-50 relative group">
                <div className="shrink-0 rounded-lg bg-emerald-50 p-2 text-emerald-600">
                  {item.type === 'package' && <Package className="h-5 w-5" />}
                  {item.type === 'service' && <ShoppingBag className="h-5 w-5" />}
                  {item.type === 'addon' && <ShoppingBag className="h-5 w-5" />}
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="font-display font-bold text-sm text-ocean-700 truncate">{item.title}</h4>
                  {item.subtitle && <p className="text-[11px] text-ocean-500 truncate">{item.subtitle}</p>}
                  <div className="mt-1 flex items-center gap-2">
                    <span className="font-display font-bold text-emerald-600 text-sm">
                      {formatMoney(item.price * item.quantity)}
                    </span>
                    {item.priceUnit && (
                      <span className="text-[11px] text-ocean-500">/ {t(item.priceUnit)}</span>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={
                    item.type === 'package' ? removePackage :
                    item.type === 'service' ? () => removeService(item.id) :
                    () => removeAddon(item.id)
                  }
                  className="absolute top-2 left-2 rtl:left-auto rtl:right-2 opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded hover:bg-red-100 text-red-500"
                  aria-label={t('إزالة')}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          {/* Price Breakdown */}
          <div className="border-t border-line-soft pt-4 space-y-2 text-sm">
            <div className="flex justify-between text-ocean-600">
              <span>{t('الباقة الأساسية')}</span>
              <span className="font-bold">{formatMoney(packageTotal)}</span>
            </div>
            {servicesTotal > 0 && (
              <div className="flex justify-between text-ocean-600">
                <span>{t('الخدمات الإضافية')}</span>
                <span className="font-bold">{formatMoney(servicesTotal)}</span>
              </div>
            )}
            {addonsTotal > 0 && (
              <div className="flex justify-between text-ocean-600">
                <span>{t('الإضافات')}</span>
                <span className="font-bold">{formatMoney(addonsTotal)}</span>
              </div>
            )}
            {seasonalAmount > 0 && (
              <div className="flex justify-between text-gold-600">
                <span>{t('موسم مرتفع')} <span className="text-[11px] font-normal">(+{Math.round((quoted.season!.multiplier - 1) * 100)}%)</span></span>
                <span className="font-bold">+{formatMoney(seasonalAmount)}</span>
              </div>
            )}
            <div className="border-t border-line-soft pt-2 flex justify-between font-display font-black text-lg text-ocean-800">
              <span>{t('الإجمالي')}</span>
              <span>{formatMoney(grandTotal)}</span>
            </div>
            {state.payMode === 'deposit' && deposit > 0 && deposit < grandTotal && (
              <p className="text-[11px] text-ocean-500 bg-sand-50 rounded p-2">
                {t('دفعة اليوم')} ({Math.round(require('@/booking/wizard').schemeFor(state.packageId).depositRate * 100)}%): <strong>{formatMoney(deposit)}</strong>
              </p>
            )}
            {state.payMode === 'installments' && (
              <p className="text-[11px] text-ocean-500 bg-sand-50 rounded p-2">
                {t('تقسيط')} ({require('@/booking/wizard').schemeFor(state.packageId).installmentMonths} {t('دفعات')}): <strong>{formatMoney(Math.ceil(grandTotal / require('@/booking/wizard').schemeFor(state.packageId).installmentMonths))}</strong> × {require('@/booking/wizard').schemeFor(state.packageId).installmentMonths}
              </p>
            )}
          </div>

          {/* Pay Now Button */}
          <button
            type="button"
            onClick={() => {
              const form = document.querySelector('#booking-form') as HTMLFormElement;
              form?.requestSubmit();
            }}
            disabled={booking.submitting || booking.submittingDynamic}
            className="w-full mt-6 rounded-full bg-emerald-600 px-6 py-4 font-display text-lg font-bold text-white transition-all hover:-translate-y-0.5 hover:bg-emerald-700 active:translate-y-0 disabled:opacity-60 flex items-center justify-center gap-2"
          >
            <CreditCard className="h-5 w-5" />
            {t(submitLabel)}
            <ArrowRight className="h-5 w-5 rtl:rotate-180" />
          </button>

          <p className="mt-3 text-center text-[11px] text-ocean-500">
            {t('الدفع يتم بالرنغت الماليزي (MYR) عبر Stripe الآمن')}
          </p>
        </div>
      </aside>

      {/* Mobile Cart Bar */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-line-soft shadow-xl">
        <div className="p-3">
          <div className="flex items-center justify-between mb-2">
            <span className="font-display font-bold text-ocean-700">{t('ملخص الحجز')}</span>
            <span className="bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full text-xs font-bold">
              {cartItems.length} {t('عنصر' + (cartItems.length > 1 ? 'ات' : ''))} · {formatMoney(grandTotal)}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              const form = document.querySelector('#booking-form') as HTMLFormElement;
              form?.requestSubmit();
            }}
            disabled={booking.submitting || booking.submittingDynamic}
            className="w-full rounded-full bg-emerald-600 py-3 font-display font-bold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
          >
            {t(submitLabel)}
          </button>
        </div>
      </div>
    </>
  );
}