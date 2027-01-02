# Booking Flow Audit - Issues & Fixes

## 1. CTA/Action Mismatch (HIGH PRIORITY)

**Files**: 
- `apps/web/src/components/travel/booking/booking-wizard.tsx` (lines 52-53, 140-147)
- `apps/web/src/booking/wizard.ts` (lines 398-412, `handoffFor`)

**Problem**: 
- Submit button label: `canPayNow ? 'ادفع الآن' : 'تأكيد الطلب'`
- `canPayNow = state.payChannel === 'online' && state.payMode !== 'installments'`
- But `handoffFor()` returns `stripe-dynamic` (not `stripe-link`) when:
  - Peak season date selected
  - Add-ons selected
  - Deposit mode with non-20% rate
  - Deposit amount < 1 MYR

**Result**: User sees "Pay now" but gets blank tab → API call → WhatsApp fallback

**Fix**: Update `canPayNow` to match actual `handoffFor` logic, or update button label to reflect dynamic checkout.

---

## 2. Package & Extra Services Selection Mismatch (HIGH PRIORITY)

**Files**:
- `apps/web/src/components/travel/booking/step-package.tsx` (lines 43-53)
- `apps/web/src/catalogue/index.ts` (lines 576-578, `BOOKABLE_PRODUCTS`)

**Problem**:
- Dropdown shows ALL services in "خدمات إضافية" optgroup
- `BOOKABLE_PRODUCTS` only includes services with `category === 'bookable'` (services-0 to services-5)
- Quote-only services (services-6 to services-15) have `myr: null` and fail step 1 validation

**Fix**: Filter the "خدمات إضافية" optgroup to only show `category === 'bookable'` services.

---

## 3. Date/Package Availability Validation (MEDIUM PRIORITY)

**Files**:
- `apps/web/src/components/travel/booking/step-details.tsx` (lines 20-28)
- `apps/web/src/catalogue/index.ts` (packages with `pacingNote`/`transferNote`)

**Problem**:
- No validation for seasonal packages (e.g., Perhentian Islands only April-mid Oct)
- No warning when selecting dates outside package availability
- `pacingNote`/`transferNote` are informational only

**Fix**: Add package-specific date validation with warnings.

---

## 4. Stripe Dynamic Checkout Flow Issues (HIGH PRIORITY)

### 4.1 Turnstile Token Handling
**Files**:
- `apps/web/src/components/travel/booking/booking-wizard.tsx` (lines 49-50, 108-110)
- `apps/web/src/booking/use-booking.ts` (lines 257-279)

**Problem**: 
- Turnstile only rendered on step 4 when `canPayNow` is true
- But `handoffFor` can return `stripe-dynamic` even when `canPayNow` is true
- If token empty and Turnstile secret configured → server returns 403

### 4.2 Race Condition in Dynamic Checkout
**Files**: `apps/web/src/booking/use-booking.ts` (lines 257-279)

**Problem**:
- Opens `about:blank` tab first
- Then calls `/api/checkout`
- If user closes tab before API responds → redirect fails silently
- No loading indicator during API call

### 4.3 Client/Server Price Calculation Mismatch
**Files**: 
- `apps/web/src/booking/wizard.ts` (`quoteFor` using `travel-core`)
- `workers/api/src/worker.mjs` (lines 5163-5188, server-side logic)

**Problem**:
- Client uses `travel-core` `SEASONS` array
- Server uses KV `map.seasons`
- Potential mismatch if KV differs from code

---

## Fix Implementation Plan

### Phase 1: CTA/Action Mismatch
1. Create `canPayOnlineNow()` helper that matches `handoffFor` logic exactly
2. Update button label logic in `booking-wizard.tsx`
3. Add "جاري التوجيه..." loading state for dynamic checkout

### Phase 2: Package/Services Filter
1. Filter "خدمات إضافية" optgroup to only `category === 'bookable'` services
2. Add visual distinction between packages and services

### Phase 3: Date Validation
1. Add package-specific date validation in `step-details.tsx`
2. Show warning for seasonal packages

### Phase 4: Stripe Dynamic Checkout
1. Always render Turnstile when `payChannel === 'online'` on step 4
2. Add loading state during `/api/checkout` call
3. Handle tab close gracefully
4. Consider syncing server/client seasonal rules