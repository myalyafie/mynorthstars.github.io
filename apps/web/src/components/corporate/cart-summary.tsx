'use client';

import { useEffect, useState } from 'react';

import { ShoppingBag, CreditCard } from 'lucide-react';

import { useLanguage } from '@northstars/i18n/react';

import { loadCart } from '@/booking/cart-utils';
import { productById } from '@/catalogue';
import { ADDONS } from '@/booking/types';

interface CartSummaryProps {
  /** When true, return null when cart is empty (for dropdown mode). */
  dropdown?: boolean;
}

export function CartSummary({ dropdown = false }: CartSummaryProps) {
  const { t } = useLanguage();
  const [cartItems, setCartItems] = useState<number>(0);
  const [cartTotal, setCartTotal] = useState<number>(0);

  useEffect(() => {
    const cart = loadCart();
    if (!cart) {
      setCartItems(0);
      setCartTotal(0);
      return;
    }

    let count = 0;
    let total = 0;

    // Main item (package or service)
    const mainItem = cart.packageId ? productById(cart.packageId) : undefined;
    if (mainItem && mainItem.myr !== null) {
      count += cart.quantity ?? 1;
      total += mainItem.myr * (cart.quantity ?? 1);
    }

    // Extra services
    Object.entries(cart.extraServices ?? {}).forEach(([id, selected]) => {
      if (selected) {
        const svc = productById(id);
        if (svc && svc.myr !== null) {
          count += 1;
          total += svc.myr;
        }
      }
    });

    // Add-ons
    Object.entries(cart.addons ?? {}).forEach(([id, selected]) => {
      if (selected) {
        const addon = ADDONS.find((a) => a.id === id);
        if (addon) {
          count += 1;
          total += addon.price;
        }
      }
    });

    setCartItems(count);
    setCartTotal(total);
  }, []);

  if (cartItems === 0 && cartTotal === 0) {
    return null;
  }

  // Format MYR with thousands separator
  const formattedTotal = new Intl.NumberFormat('en-US').format(cartTotal);

  return (
    <button
      type="button"
      className="flex items-center gap-2 rounded-full border border-gold-400/30 bg-gold-50/20 px-3 py-1.5 text-xs font-bold text-gold-300 transition-colors hover:bg-gold-50/40 hover:text-gold-400"
      aria-label={
        t('سلة المشتريات') +
        ': ' +
        cartItems +
        ' ' +
        t('عنصر' + (cartItems > 1 ? 'ات' : '')) +
        ', ' +
        formattedTotal +
        ' ر.م'
      }
    >
      <ShoppingBag className="h-4 w-4 text-gold-400" />
      <span className="hidden sm:inline">
        {cartItems} {t('عنصر' + (cartItems > 1 ? 'ات' : ''))}
      </span>
      <span className="font-black">
        {formattedTotal} ر.م
      </span>
      <CreditCard className="h-3.5 w-3.5 text-gold-400 ml-1" />
    </button>
  );
}
