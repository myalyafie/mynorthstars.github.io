// Travel package catalogue.
import { expect, test } from '@playwright/test';

test('the Malaysia tab shows Malaysia-only package cards', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#country-tab-malaysia')).toBeVisible();
  await expect(page.locator('#country-tab-thailand')).toHaveCount(0);
  await page.locator('#country-tab-malaysia').click();
  await expect(page.getByTestId('package-card').first()).toBeVisible();
  await expect(page.getByTestId('package-card')).toHaveCount(12);
  const ids = await page
    .getByTestId('package-card')
    .evaluateAll((cards) => cards.map((card) => card.getAttribute('data-product-id')));
  expect(ids.every((id) => id?.startsWith('malaysia-'))).toBe(true);
});

test('hero and package cards lead with a Malaysia-only WhatsApp concierge', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('[data-ready="true"]')).toBeVisible();
  const concierge = page.getByRole('link', { name: 'تحدثوا مع المنسّق عبر واتساب' });
  const href = await concierge.getAttribute('href');
  expect(href).toMatch(/^https:\/\/wa\.me\/601157829925\?text=/);
  expect(decodeURIComponent(href ?? '')).toContain('داخل ماليزيا');

  const cardCta = page
    .locator('[data-product-id="malaysia-9"] [data-testid="package-whatsapp"]')
    .first();
  const cardHref = await cardCta.getAttribute('href');
  const message = decodeURIComponent(cardHref ?? '');
  expect(message).toContain('قلب ماليزيا العائلي');
  expect(message).toContain('المدن والتلال');
  expect(message).toContain('عدد الأفراد');
  expect(message).toContain('تاريخ السفر');

  // Airport-to-airport positioning, starter pricing and family-size guide.
  const familyGuide = page.getByTestId('family-size-guide');
  await expect(familyGuide).toContainText('MPV');
  await expect(familyGuide).toContainText('Staria');
  const coreStarter = page.locator('[data-product-id="malaysia-9"]');
  await expect(coreStarter).toContainText('4,690');
  await expect(coreStarter).toContainText('6,290 MYR');
  await expect(page.getByTestId('package-contract')).toHaveCount(12);
  const firstContract = page.getByTestId('package-contract').first();
  await firstContract.locator('summary').click();
  await expect(firstContract).toContainText('8–10');
  await expect(firstContract).toContainText('70–100');

  // One-day products get their own applicable contract, not the multi-day hotel template.
  const dayTour = page.locator('[data-product-id="malaysia-3"] [data-testid="package-contract"]');
  await dayTour.locator('summary').click();
  await expect(dayTour).toContainText('8 ساعات');
  await expect(dayTour).not.toContainText('8–10 ساعات');
  const transfer = page.locator('[data-product-id="malaysia-4"] [data-testid="package-contract"]');
  await transfer.locator('summary').click();
  await expect(transfer).toContainText('اتجاه واحد');

  // Pricing basis, pacing warning and seasonal island warning are visible.
  const islands = page.locator('[data-product-id="malaysia-11"]');
  await expect(islands).toContainText('9 أيام / 8 ليالٍ');
  await expect(islands).toContainText('وتيرة سريعة');
  await expect(islands).toContainText('إجمالي لشخصين');
  await expect(islands).toContainText('الطيران الداخلي');
  await expect(page.locator('[data-product-id="malaysia-13"]')).toContainText('الطيران الداخلي');
  await expect(page.locator('#packages')).toContainText('MPV/فان');
  const perhentian = page.locator('[data-product-id="malaysia-14"]');
  await expect(perhentian).toContainText('منتصف أكتوبر–مارس');
  await expect(perhentian).toContainText('Kuala Besut Jetty');
  await expect(perhentian).toContainText('نقدًا');
  await expect(perhentian).toContainText('لنكاوي أو بينانغ');

  const destinationOptions = await page.locator('#destInput option').allInnerTexts();
  for (const place of ['إيبوه', 'ديسارو كوست', 'بانكور', 'كيندانسانغ', 'بيرهنتيان']) {
    expect(destinationOptions).toContain(place);
  }

  const body = await page.locator('main').innerText();
  for (const outside of [
    'تايلاند',
    'تركيا',
    'المالديف',
    'سريلانكا',
    'فيتنام',
    'الصين',
    'بريطانيا',
    'روسيا'
  ]) {
    expect(body).not.toContain(outside);
  }
});

test('the services grid shows 15 service cards', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('service-card')).toHaveCount(15);
});

test('six bookable services are distinguished from nine on-request ones', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('service-card').locator('button')).toHaveCount(6);
  const quoteLinks = page.getByTestId('service-card').locator('a[href*="wa.me"]');
  await expect(quoteLinks).toHaveCount(9);

  const first = await quoteLinks.first().getAttribute('href');
  expect(decodeURIComponent(first ?? '')).toContain('مرشد لمدوني الطعام العالميين');
});

test('choosing a product records it and the booking notice shows it', async ({ page }) => {
  await page.goto('/');
  // Wait for client hydration so the click is not lost under parallel load.
  await expect(page.locator('[data-ready="true"]')).toBeVisible();
  await page
    .locator('[data-product-id="malaysia-2"]')
    .getByRole('button', { name: 'اختر هذه الباقة' })
    .click();

  await expect(page).toHaveURL(/package=malaysia-2/);
  await expect(page.locator('[data-product-id="malaysia-2"]')).toHaveAttribute(
    'data-selected',
    'true'
  );
  // Choosing a card opens the collapsed self-serve wizard with that package selected.
  await expect(page.locator('#wizPackage')).toHaveValue('malaysia-2');
  await expect(page.getByRole('button', { name: 'التالي' })).toBeVisible();
});

test('the search preselects the matching packages', async ({ page }) => {
  await page.goto('/');
  const width = page.viewportSize()?.width ?? 1280;
  if (width < 768) await page.getByRole('button', { name: 'خيارات أكثر' }).click();
  await page.locator('#destInput').selectOption({ label: 'جنتنغ هايلاندز' });
  await page
    .locator('#packageInput')
    .selectOption({ label: 'قلب ماليزيا العائلي – 5 أيام / 4 ليالٍ' });
  await page.getByRole('button', { name: 'بحث' }).click();

  await expect(page.locator('#country-tab-malaysia')).toHaveAttribute('aria-selected', 'true');
  const matches = page.locator('[data-testid="package-card"][data-match="true"]');
  await expect(matches).toHaveCount(1);
  await expect(matches).toHaveAttribute('data-product-id', 'malaysia-9');

  // The query survives a reload
  await page.reload();
  await expect(page.locator('#country-tab-malaysia')).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('[data-match="true"]')).toHaveCount(1);
});

test('package content is translated on the English route', async ({ page }) => {
  await page.goto('/en/');
  await expect(page.locator('#country-tab-malaysia')).toContainText('Malaysia');
  await expect(page.getByTestId('package-card').first()).toHaveAttribute('data-starter', 'true');
  await expect(page.locator('[data-product-id="malaysia-9"]')).toContainText('5 days / 4 nights');
  await expect(page.locator('[data-starter="true"]')).toHaveCount(3);
  // Directional icons point right on LTR pages (and rotate back under RTL).
  await expect(page.locator('.lucide-arrow-right').first()).toHaveClass(/rtl:rotate-180/);
  await expect(page.locator('.lucide-arrow-left')).toHaveCount(0);
});

test('no horizontal overflow on any migrated page at this viewport', async ({ page }) => {
  for (const path of ['/', '/en/', '/ms/ventures/', '/ecommerce/']) {
    await page.goto(path);
    const overflow = await page.evaluate(() => {
      const doc = document.documentElement;
      // Classic scrollbars are counted in scrollWidth by this engine, so
      // subtract their width before measuring real content overflow.
      const scrollbar = window.innerWidth - doc.clientWidth;
      return doc.scrollWidth - doc.clientWidth - scrollbar;
    });
    expect(overflow, path).toBeLessThanOrEqual(0);
  }
});
