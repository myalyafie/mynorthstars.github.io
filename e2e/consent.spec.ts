import { expect, test } from '@playwright/test';

// The shared Playwright config pre-seeds `ns_consent` so unrelated tests are
// not blocked by the first-visit notice. These tests start from a genuinely
// fresh browser context instead.
test('first-visit cookie notice is accessible, fits mobile and stores the choice', async ({
  browser,
  baseURL
}) => {
  const context = await browser.newContext({
    baseURL,
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true
  });
  // Clear any consent seeded by the shared test config once per tab (the
  // reload below must keep the choice the test just made).
  await context.addInitScript(() => {
    try {
      if (!sessionStorage.getItem('ns_consent_test_cleared')) {
        localStorage.removeItem('ns_consent');
        sessionStorage.setItem('ns_consent_test_cleared', '1');
      }
    } catch {
      /* ignore */
    }
  });
  const page = await context.newPage();
  await page.goto('/travel/');

  const notice = page.getByRole('region', { name: 'إشعار بملفات تعريف الارتباط' });
  await expect(notice).toBeVisible();

  // The close button must sit inside the notice card, not in the viewport corner.
  const cardBox = await notice.locator(':scope > div').boundingBox();
  const closeBox = await notice.getByRole('button', { name: 'إغلاق' }).boundingBox();
  expect(cardBox).not.toBeNull();
  expect(closeBox).not.toBeNull();
  if (cardBox && closeBox) {
    expect(closeBox.x).toBeGreaterThanOrEqual(cardBox.x);
    expect(closeBox.x + closeBox.width).toBeLessThanOrEqual(cardBox.x + cardBox.width);
    expect(closeBox.y).toBeGreaterThanOrEqual(cardBox.y);
    expect(closeBox.y + closeBox.height).toBeLessThanOrEqual(cardBox.y + cardBox.height);
  }

  await notice.getByRole('button', { name: 'قبول' }).click();
  await expect(notice).toBeHidden();
  expect(await page.evaluate(() => localStorage.getItem('ns_consent'))).toBe('granted');

  await page.reload();
  await expect(notice).toHaveCount(0);
  await context.close();
});
