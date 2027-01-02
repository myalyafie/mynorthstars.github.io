// Phase 4.6.4 – the complete booking journey on the React wizard (5-step flow).
import { expect, test, type Page } from '@playwright/test';

const OFF_SEASON = '2027-02-10';

async function openWizard(page: Page, path = '/') {
  // The self-serve wizard is collapsed behind a custom-quote card; #book opens it.
  const target = path.includes('#') ? path : path + '#book';
  await page.goto(target);
  // The wizard sets data-ready after restoring the URL/draft state on the client.
  await expect(page.locator('[data-ready="true"]')).toBeVisible();
}

async function fillToReview(page: Page, date = OFF_SEASON) {
  await openWizard(page);
  // Step 1 → 2: Package (preselected)
  await page.getByRole('button', { name: 'التالي' }).click();
  // Step 2 → 3: Extra Services (optional, skip by clicking next)
  await page.getByRole('button', { name: 'التالي' }).click();
  // Step 3 → 4: Travel Details
  await page.locator('#wizDate').fill(date);
  await page.getByRole('button', { name: 'التالي' }).click();
  // Step 4 → 5: Contact Details
  await page.locator('#wizName').fill('React Tester');
  await page.locator('#wizPhone').fill('+60123456789');
  await page.locator('#wizEmail').fill('react@example.com');
  await page.getByRole('button', { name: 'التالي' }).click();
  // Now on Step 5 (Review)
}

test('starts on step 1 with a preselected package and 12 package cards', async ({ page }) => {
  await openWizard(page);
  await expect(page.getByRole('button', { name: /^1/ })).toHaveAttribute('aria-current', 'step');
  await expect(page.locator('#wizPackage')).not.toHaveValue('');
  // Only packages shown in step 1 (services moved to step 2) - 12 travel packages
  await expect(page.getByTestId('wizard-package-cards').getByRole('button')).toHaveCount(12);
  await expect(page.getByTestId('wizard-package-info')).toContainText('4,900');
});

test('preselects package and date from the URL', async ({ page }) => {
  await openWizard(page, '/?package=malaysia-2&date=' + OFF_SEASON);
  await expect(page.locator('#wizPackage')).toHaveValue('malaysia-2');
  await page.getByRole('button', { name: 'التالي' }).click(); // Step 1 → 2 (Services)
  await page.getByRole('button', { name: 'التالي' }).click(); // Step 2 → 3 (Details)
  await expect(page.locator('#wizDate')).toHaveValue(OFF_SEASON);
});

test('validates the date step (step 3)', async ({ page }) => {
  await openWizard(page);
  await page.getByRole('button', { name: 'التالي' }).click(); // Step 1 → 2 (Services)
  await page.getByRole('button', { name: 'التالي' }).click(); // Step 2 → 3 (Details)
  await page.getByRole('button', { name: 'التالي' }).click(); // Try to proceed without date
  await expect(page.locator('p[role="alert"]')).toContainText('الرجاء تحديد تاريخ السفر');

  await page.locator('#wizDate').fill('2020-01-01');
  await page.getByRole('button', { name: 'التالي' }).click();
  await expect(page.locator('p[role="alert"]')).toContainText('لا يمكن اختيار تاريخ في الماضي');
});

test('validates contact details (step 4)', async ({ page }) => {
  await openWizard(page);
  await page.getByRole('button', { name: 'التالي' }).click(); // Step 1 → 2
  await page.getByRole('button', { name: 'التالي' }).click(); // Step 2 → 3
  await page.locator('#wizDate').fill(OFF_SEASON);
  await page.getByRole('button', { name: 'التالي' }).click(); // Step 3 → 4

  await page.getByRole('button', { name: 'التالي' }).click(); // Try to submit from step 4
  await expect(page.locator('p[role="alert"]')).toContainText('اسم صحيح');

  await page.locator('#wizName').fill('React Tester');
  await page.locator('#wizPhone').fill('abc');
  await page.getByRole('button', { name: 'التالي' }).click();
  await expect(page.locator('p[role="alert"]')).toContainText('رقم جوال');

  await page.locator('#wizPhone').fill('+60123456789');
  await page.locator('#wizEmail').fill('nope');
  await page.getByRole('button', { name: 'التالي' }).click();
  await expect(page.locator('p[role="alert"]')).toContainText('بريد إلكتروني');
});

test('reaches the review with the summary rows', async ({ page }) => {
  await fillToReview(page);
  const summary = page.getByTestId('wizard-summary');
  await expect(summary).toContainText('React Tester');
  await expect(summary).toContainText('react@example.com');
  await expect(summary).toContainText('السعر التقديري');
  await expect(summary).toContainText('4,900');
  await expect(page.locator('#wizConsent')).toBeVisible();
  await expect(page.locator('#wizMarketing')).toBeVisible();
});

test('deposit plan and add-ons update the totals', async ({ page }) => {
  await fillToReview(page);
  await page.locator('input[name="payMode"][value="deposit"]').check();
  await expect(page.getByTestId('wizard-summary')).toContainText('دفعة حجز');
  await page.locator('input[name="addon-insurance"]').check();
  await expect(page.getByTestId('wizard-summary')).toContainText('الإضافات');
  await expect(page.getByTestId('wizard-summary')).toContainText('120');
});

test('transfer shows bank details and call updates the hint', async ({ page }) => {
  await fillToReview(page);
  await page.locator('input[name="payChannel"][value="transfer"]').check();
  await expect(page.getByTestId('wizard-summary')).toContainText('Maybank');
  await page.locator('input[name="payChannel"][value="call"]').check();
  await expect(page.getByTestId('wizard-summary')).toContainText('اتصلوا بنا');
});

test('back preserves the entered values and the stepper only allows completed steps', async ({
  page
}) => {
  await fillToReview(page);
  await page.getByRole('button', { name: 'السابق' }).click(); // Step 5 → 4
  await expect(page.locator('#wizName')).toHaveValue('React Tester');
  await page.getByRole('button', { name: 'السابق' }).click(); // Step 4 → 3
  await expect(page.locator('#wizDate')).toHaveValue(OFF_SEASON);
  await page.getByRole('button', { name: 'السابق' }).click(); // Step 3 → 2 (Services)
  await page.getByRole('button', { name: 'السابق' }).click(); // Step 2 → 1 (Package)

  const stepper = page.getByTestId('booking-stepper').getByRole('button');
  // Stepper buttons for incomplete steps should be disabled
  await expect(stepper.nth(1)).toBeDisabled(); // Step 2 (Services) not completed
  await expect(stepper.nth(2)).toBeDisabled(); // Step 3 (Details) not completed
  await expect(stepper.nth(3)).toBeDisabled(); // Step 4 (Contact) not completed
  await expect(stepper.nth(4)).toBeDisabled(); // Step 5 (Review) not completed
  await expect(page.locator('#wizName')).toBeHidden();
});

test('the draft survives a reload', async ({ page }) => {
  await fillToReview(page);
  await page.reload();
  await expect(page.locator('[data-ready="true"]')).toBeVisible();
  await expect(page.getByTestId('booking-stepper').getByRole('button').nth(4)).toHaveAttribute(
    'aria-current',
    'step'
  );
  await expect(page.getByTestId('wizard-summary')).toContainText('React Tester');
});

test('language switching keeps the booking data', async ({ page }) => {
  await fillToReview(page);
  await page.locator('header select').selectOption('en');
  await expect(page).toHaveURL(/\/en\/(\?.*)?$/);
  await expect(page.getByTestId('wizard-summary')).toContainText('React Tester');
  await expect(page.getByRole('button', { name: 'Back', exact: true })).toBeVisible();
});

test('consent is required before submitting', async ({ page }) => {
  await fillToReview(page);
  await page.locator('form').getByRole('button', { name: 'ادفع الآن' }).click();
  await expect(page.locator('p[role="alert"]')).toContainText('الشروط والأحكام');
  await expect(page.getByTestId('booking-reference')).toHaveCount(0);
});

test('submits: fixed Stripe link, reference format and an explicit unpaid status', async ({
  page
}) => {
  await page.addInitScript(() => {
    window.__opened = [];
    window.open = (url) => {
      window.__opened.push(String(url));
      return null;
    };
  });
  await fillToReview(page);
  await page.locator('#wizConsent').check();
  await page.locator('form').getByRole('button', { name: 'ادفع الآن' }).click();

  const reference = await page.getByTestId('booking-reference').innerText();
  expect(reference).toMatch(/^NS-\d{6}-[A-Z0-9]{8}$/);
  await expect(page.getByTestId('booking-status')).toContainText('بانتظار الدفع');

  const opened = await page.evaluate(() => window.__opened);
  expect(opened[0]).toContain('buy.stripe.com');
  expect(decodeURIComponent(opened[0])).toContain(reference);

  const orders = await page.evaluate(() =>
    JSON.parse(localStorage.getItem('northstar-orders') || '[]')
  );
  expect(orders[0].ref).toBe(reference);
});

test('the whole journey preserves data between every step', async ({ page }) => {
  await page.addInitScript(() => {
    window.__opened = [];
    window.open = (url) => {
      window.__opened.push(String(url));
      return null;
    };
  });
  await openWizard(page);

  // Package (Step 1)
  await page.locator('#wizPackage').selectOption('malaysia-1');
  await page.getByRole('button', { name: 'التالي' }).click(); // → Step 2 (Services)

  // Services (Step 2) - skip by clicking next
  await page.getByRole('button', { name: 'التالي' }).click(); // → Step 3 (Details)

  // Date + guests + notes (Step 3)
  await page.locator('#wizDate').fill(OFF_SEASON);
  await page.locator('#wizGuests').selectOption({ index: 1 });
  await page.locator('#wizNotes').fill('early check-in please');
  await page.getByRole('button', { name: 'التالي' }).click(); // → Step 4 (Contact)

  // Contact (Step 4)
  await page.locator('#wizName').fill('Journey Tester');
  await page.locator('#wizPhone').fill('+60123456789');
  await page.locator('#wizEmail').fill('journey@example.com');
  await page.getByRole('button', { name: 'التالي' }).click(); // → Step 5 (Review)

  // Review keeps everything (Step 5)
  const summary = page.getByTestId('wizard-summary');
  await expect(summary).toContainText('8 أيام / 7 ليالٍ');
  await expect(summary).toContainText(OFF_SEASON);
  await expect(summary).toContainText('Journey Tester');
  await expect(summary).toContainText('+60123456789');
  await expect(summary).toContainText('journey@example.com');
  await expect(summary).toContainText('early check-in please');

  // Submit
  await page.locator('#wizConsent').check();
  await page.locator('#wizMarketing').check();
  await page.locator('form').getByRole('button', { name: 'ادفع الآن' }).click();

  const reference = await page.getByTestId('booking-reference').innerText();
  expect(reference).toMatch(/^NS-\d{6}-[A-Z0-9]{8}$/);

  // WhatsApp follow-up carries the same reference
  const whatsapp = decodeURIComponent(
    (await page.getByRole('link', { name: 'متابعة عبر واتساب' }).getAttribute('href')) ?? ''
  );
  expect(whatsapp).toContain(reference);
  expect(whatsapp).toContain('Journey Tester');
});

test('a second submit cannot create a duplicate booking', async ({ page }) => {
  await fillToReview(page);
  await page.locator('#wizConsent').check();
  await page.locator('form').getByRole('button', { name: 'ادفع الآن' }).click();

  const reference = await page.getByTestId('booking-reference').innerText();
  const orders = await page.evaluate(() =>
    JSON.parse(localStorage.getItem('northstar-orders') || '[]')
  );
  expect(orders).toHaveLength(1);
  expect(orders[0].ref).toBe(reference);
  // The form is replaced by the success panel – no second submit is possible
  await expect(page.locator('form').getByRole('button', { name: 'ادفع الآن' })).toHaveCount(0);
});

test('the MYR charge note appears when displaying another currency', async ({ page }) => {
  await fillToReview(page);
  await page.getByTestId('travel-header').locator('select').selectOption('USD');
  await expect(page.getByTestId('wizard-summary')).toContainText('الدفع النهائي عبر Stripe');
});

test('restart clears the booking', async ({ page }) => {
  await fillToReview(page);
  await page.locator('#wizConsent').check();
  await page.locator('form').getByRole('button', { name: 'ادفع الآن' }).click();
  await page.getByRole('button', { name: 'حجز جديد' }).click();
  await expect(page.locator('#wizPackage')).toBeVisible();
  await expect(page.locator('#wizName')).toHaveCount(0);
});
