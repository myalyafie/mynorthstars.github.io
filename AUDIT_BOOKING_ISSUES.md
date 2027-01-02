# Booking Flow Audit - Issues & Fixes (RESOLVED 2027-01-02)

All issues below were audited, fixed and verified (227 unit tests + 72 Playwright tests pass).

## 1. CTA/Action Mismatch — ✅ Fixed

**Files**: `booking-wizard.tsx`, `wizard.ts` (`handoffFor`)

**Problem**: Submit button label `canPayNow ? 'ادفع الآن' : 'تأكيد الطلب'` did not match
dynamic Stripe checkout (peak season, add-ons, non-20% deposit, deposit < 1 MYR).

**Fix**: `canPayOnlineNow()` and `hasFixedStripeLink()` helpers; button labels:
- `ادفع الآن` → fixed Stripe link
- `متابعة للدفع` → dynamic checkout
- `تأكيد الطلب` → WhatsApp/transfer/installments

---

## 2. Package & Extra Services Selection Mismatch — ✅ Fixed

**Files**: `step-package.tsx`, `catalogue/index.ts`, `booking/wizard.ts`

**Problem**: Dropdown showed quote-only services; selection could double-count a service
as both main item and extra service.

**Fix**: Extra services grid only shows `category === 'bookable'` services; the currently
selected package is excluded from the extra services list (no double charge).

---

## 3. Date/Package Availability Validation — ✅ Fixed

**Files**: `step-details.tsx`, `catalogue/index.ts`, `booking/wizard.ts`

**Fix**: Added `PackageProduct.seasonalAvailability` (Perhentian: 04-01 → 10-15);
amber warning for out-of-season dates; `validateStep` blocks submission. Date is optional
for standalone services.

---

## 4. Stripe Dynamic Checkout Flow — ✅ Fixed

- Turnstile now renders for all online payments on the review step.
- `submittingDynamic` loading state (`جاري التوجيه للدفع...`).
- Handoff: online + non-installments → stripe-dynamic; `canPayOnlineNow` gate fixed.

---

## 5. Modern cart UX (added 2027-01-02)

- Persistent **CartSidebar** (desktop) + mobile sticky bar: quantity +/- , remove (X), live
  price breakdown, deposit/installments preview.
- Header **mini-cart** (`CartSummary`) with `localStorage['alyafie-cart']`.
- Package cards: "add to cart" + auto-advance, urgency badge (`stock <= 5`), price
  comparison (`comfortFrom` strikethrough), Stripe trust badge.
- Storage keys renamed `northstar-*` → `alyafie-*` (cart, booking draft, orders).
- Services use a shorter 3-step flow (item → contact → review).
