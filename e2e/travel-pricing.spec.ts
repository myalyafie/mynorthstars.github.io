// Travel pricing engine, package selection and quotation logic.
import { expect, test } from '@playwright/test';

const PEAK_DATE = '2027-12-24'; // Christmas/New Year +30%
const OFF_SEASON_DATE = '2027-02-10';

test('seasonal pricing follows the selected date exactly', async ({ page }) => {
  async function summaryFor(date: string) {
    // The URL is the shared source of truth – deterministic, no UI race.
    // #book opens the collapsed self-serve wizard.
    await page.goto('/?date=' + date + '#book');
    await expect(page.getByTestId('wizard-package-info')).toContainText('ر.م');
    const text = await page.getByTestId('wizard-package-info').innerText();
    return text.replace(/\s+/g, ' ');
  }

  // Peak season: 4,900 × 1.3 = 6,370 (deposit covered by the wizard suite)
  const peak = await summaryFor(PEAK_DATE);
  expect(peak).toContain('موسم الذروة');
  expect(peak).toContain('6,370');

  // Exact boundary: 2027-01-10 is the last peak day, 2027-01-11 is not
  expect(await summaryFor('2027-01-10')).toContain('6,370');
  expect(await summaryFor('2027-01-11')).toContain('4,900');

  // Off-season: base price
  expect(await summaryFor(OFF_SEASON_DATE)).toContain('4,900');
});

test('currency switch updates cards and summary consistently', async ({ page }) => {
  await page.goto('/');
  await page.locator('[data-product-id="malaysia-0"] button').click();

  const card = page.locator('[data-product-id="malaysia-0"]');
  await expect(card).toContainText('4,900 ر.م');

  await page.getByTestId('travel-header').locator('select').selectOption('USD');
  await expect(card).toContainText('1,107 دولار');
  await expect(page.getByTestId('wizard-package-info')).toContainText('1,107');

  await page.getByTestId('travel-header').locator('select').selectOption('SAR');
  await expect(card).toContainText('4,165 ر.س');
});

test('package selection and date survive a refresh', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('[data-ready="true"]')).toBeVisible();
  await page.locator('#dateInput').fill(OFF_SEASON_DATE);
  await page.getByRole('button', { name: 'بحث' }).click();
  // Let the search commit the date to the URL before the package card adds
  // its own parameter; the draft write is debounced.
  await expect(page).toHaveURL(new RegExp('date=' + OFF_SEASON_DATE));
  await page.locator('[data-product-id="malaysia-2"] button').click();

  await expect(page).toHaveURL(/package=malaysia-2/);
  await expect(page).toHaveURL(new RegExp('date=' + OFF_SEASON_DATE));
  await page.reload();

  // The draft may have been saved before or after the card entry advanced the
  // wizard, so accept either restored step and jump back to step 1 if needed.
  await expect(page.locator('[data-ready="true"]')).toBeVisible();
  if ((await page.locator('#wizPackage').count()) === 0) {
    await page.getByTestId('booking-stepper').getByRole('button', { name: 'الباقة' }).click();
  }
  await expect(page.locator('#wizPackage')).toHaveValue('malaysia-2');
  await expect(page.locator('#dateInput')).toHaveValue(OFF_SEASON_DATE);
  await expect(page).toHaveURL(new RegExp('date=' + OFF_SEASON_DATE));
});

test.describe('quote form', () => {
  test('validates the guest email', async ({ page }) => {
    await page.goto('/');
    await page.locator('#qEmail').fill('not-an-email');
    await page.locator('#qSubmit').click();
    await expect(page.locator('#qError')).toContainText('بريد إلكتروني صحيح');
  });

  test('hands the lead to WhatsApp with a prefilled message', async ({ page }) => {
    await page.addInitScript(() => {
      window.__opened = [];
      window.open = (url) => {
        window.__opened.push(String(url));
        return null;
      };
    });
    // The static preview has no Worker: acknowledge the lead so the form
    // completes its success state and WhatsApp handoff.
    await page.route('**/api/lead', (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' })
    );
    await page.goto('/');
    await page.locator('#qEmail').fill('quote@example.com');
    await page.locator('#qNotes').fill('عائلة من 4');
    await page.locator('#qSubmit').click();

    await expect(page.locator('#qSuccess')).toBeVisible();
    const opened = await page.evaluate(() => window.__opened);
    // The tab is pre-opened synchronously, then pointed at WhatsApp.
    const waUrl = opened.find((u) => String(u).startsWith('https://wa.me/'));
    expect(waUrl).toMatch(/^https:\/\/wa\.me\/601157829925\?text=/);
    const message = decodeURIComponent(String(waUrl).split('text=')[1]);
    expect(message).toContain('quote@example.com');
    expect(message).toContain('عائلة من 4');
    // Fields are cleared after a successful handoff
    await expect(page.locator('#qEmail')).toHaveValue('');
  });
});
