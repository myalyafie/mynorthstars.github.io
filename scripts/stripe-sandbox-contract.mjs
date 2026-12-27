// Stripe API-level sandbox contract check.
//
// Exercises the real Stripe test-mode API with a TEST key to verify:
//   1. the key is test mode (livemode === false),
//   2. a Product + Price can be created in MYR,
//   3. a Checkout Session matches the priced amount,
//   4. the production webhook endpoint is subscribed to the checkout events,
//   5. temporary objects are cleaned up.
//
// Usage:
//   STRIPE_TEST_KEY=sk_test_... node scripts/stripe-sandbox-contract.mjs
//   (or place the key in ./stripe-test.key or %TEMP%/opencode/stripe-test.key)
//
// With no test key the script prints SKIP and exits 0. A live key (sk_live_ /
// rk_live_) is rejected outright so it can never touch real payments.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const API = 'https://api.stripe.com/v1';
const WEBHOOK_URL = 'https://alyafie.my/api/stripe-webhook';

function loadTestKey() {
  if (process.env.STRIPE_TEST_KEY) return process.env.STRIPE_TEST_KEY.trim();
  const candidates = [
    join(process.cwd(), 'stripe-test.key'),
    join(tmpdir(), 'opencode', 'stripe-test.key')
  ];
  for (const path of candidates) {
    if (existsSync(path)) return readFileSync(path, 'utf8').trim();
  }
  return '';
}

async function stripe(method, path, form) {
  const res = await fetch(API + path, {
    method,
    headers: {
      Authorization: 'Bearer ' + key,
      ...(form ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {})
    },
    body: form ? form.toString() : undefined
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data?.error?.message || 'Stripe HTTP ' + res.status);
    err.status = res.status;
    throw err;
  }
  return data;
}

const key = loadTestKey();
if (!key) {
  console.log('SKIP: no Stripe test key (set STRIPE_TEST_KEY or create stripe-test.key).');
  process.exit(0);
}
if (!/^(sk|rk)_test_/.test(key)) {
  console.error(
    'REFUSING: the key is not a Stripe TEST key (must start with sk_test_ or rk_test_).'
  );
  process.exit(2);
}

const results = [];
let productId = '';
let priceId = '';

try {
  // 1. Test-mode guard
  const balance = await stripe('GET', '/balance');
  results.push({ check: 'test-mode key', ok: balance.livemode === false });
  if (balance.livemode !== false) throw new Error('key is not in test mode');

  // 2. Product + Price
  const productForm = new URLSearchParams();
  productForm.set('name', 'Northstar sandbox contract product');
  productForm.set('metadata[contract]', '1');
  const product = await stripe('POST', '/products', productForm);
  productId = product.id;
  results.push({ check: 'create product', ok: Boolean(productId) });

  const priceForm = new URLSearchParams();
  priceForm.set('product', productId);
  priceForm.set('unit_amount', '1000');
  priceForm.set('currency', 'myr');
  const price = await stripe('POST', '/prices', priceForm);
  priceId = price.id;
  results.push({ check: 'create MYR price', ok: Boolean(priceId) && price.unit_amount === 1000 });

  // 3. Checkout Session carries the server-side amount
  const sessionForm = new URLSearchParams();
  sessionForm.set('mode', 'payment');
  sessionForm.set('line_items[0][price]', priceId);
  sessionForm.set('line_items[0][quantity]', '1');
  sessionForm.set(
    'success_url',
    'https://alyafie.my/booking-confirmed/?session_id={CHECKOUT_SESSION_ID}'
  );
  sessionForm.set('cancel_url', 'https://alyafie.my/');
  sessionForm.set('client_reference_id', 'SANDBOX-CONTRACT');
  sessionForm.set('metadata[package_id]', 'contract-test:full');
  const session = await stripe('POST', '/checkout/sessions', sessionForm);
  results.push({
    check: 'checkout session amount',
    ok: Boolean(session.id) && session.amount_total === 1000 && session.currency === 'myr'
  });

  const fetched = await stripe('GET', '/checkout/sessions/' + encodeURIComponent(session.id));
  results.push({
    check: 'checkout session retrievable',
    ok: fetched.id === session.id && fetched.amount_total === 1000 && fetched.livemode === false
  });

  // 4. The production webhook endpoint is subscribed to checkout events
  const hooks = await stripe('GET', '/webhook_endpoints?limit=100');
  const hook = (hooks.data || []).find((h) => h.url === WEBHOOK_URL && h.status === 'enabled');
  const subscribers = hook ? hook.enabled_events || [] : [];
  results.push({
    check: 'webhook endpoint subscribed (completed + async + expired)',
    ok:
      Boolean(hook) &&
      subscribers.includes('checkout.session.completed') &&
      subscribers.includes('checkout.session.async_payment_succeeded') &&
      subscribers.includes('checkout.session.expired')
  });
} catch (err) {
  results.push({ check: 'contract run', ok: false, error: String(err.message || err) });
} finally {
  try {
    if (priceId)
      await stripe(
        'POST',
        '/prices/' + encodeURIComponent(priceId),
        new URLSearchParams({ active: 'false' })
      );
  } catch {
    /* cleanup best effort */
  }
  try {
    if (productId) {
      await stripe(
        'POST',
        '/products/' + encodeURIComponent(productId),
        new URLSearchParams({ active: 'false' })
      );
    }
  } catch {
    /* cleanup best effort */
  }
}

let failed = 0;
for (const r of results) {
  console.log((r.ok ? 'PASS' : 'FAIL') + ' - ' + r.check + (r.error ? ' (' + r.error + ')' : ''));
  if (!r.ok) failed += 1;
}
process.exit(failed ? 1 : 0);
