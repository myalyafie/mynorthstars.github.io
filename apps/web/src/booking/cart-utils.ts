// Cart persistence utilities – localStorage so the cart survives page refreshes
// and is shared between the header mini-cart and the booking wizard.
import type { BookingState } from './types';
import { serializeDraft, parseDraft } from './wizard';
import { initialBookingState } from './types';

export const CART_STORAGE_KEY = 'northstar-cart';

/** Read the persisted cart from localStorage. */
export function loadCart(): Partial<BookingState> | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || typeof data !== 'object') return null;
    return data as Partial<BookingState>;
  } catch {
    return null;
  }
}

/** Save the cart to localStorage. */
export function saveCart(cart: Partial<BookingState>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
  } catch {
    /* storage may be unavailable */
  }
}

/** Clear the cart from localStorage. */
export function clearCart(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(CART_STORAGE_KEY);
  } catch {
    /* ignore */
  }
}

/** Merge a cart snapshot into a BookingState, keeping only cart-relevant fields. */
export function mergeCartIntoState(
  state: BookingState,
  cart: Partial<BookingState>
): BookingState {
  return {
    ...state,
    packageId: cart.packageId ?? state.packageId,
    productType: cart.productType ?? state.productType,
    quantity: cart.quantity ?? state.quantity,
    date: cart.date ?? state.date,
    addons: cart.addons ?? state.addons,
    extraServices: cart.extraServices ?? state.extraServices
  };
}
