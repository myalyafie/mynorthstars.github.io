// Phase 4.2 – Travel layout, navigation and shared shell.
// Runs at desktop, tablet and mobile viewports (projects).
import { expect, test } from '@playwright/test';

const TRAVEL_NAV = [
  ['الرئيسية', '/travel/'],
  ['وجهاتنا', '/destinations/'],
  ['العروض', '/offers/'],
  ['باقات السفر', '/travel/#packages'],
  ['المدونة', '/blog/'],
  ['معلومات المسافر', '/travel-info/']
] as const;

test.describe('Travel shell', () => {
  test('keeps the corporate header and the active Travel tab', async ({ page }) => {
    await page.goto('/');
    const parent = page.locator('header').first();
    await expect(parent.getByText('Alyafie Group')).toBeVisible();
    await expect(page.getByRole('link', { name: /Alyafie Travel/ }).first()).toHaveAttribute(
      'aria-current',
      'page'
    );
  });

  test('renders the Travel header navigation', async ({ page }) => {
    await page.goto('/');
    const travelHeader = page.getByTestId('travel-header');
    await expect(travelHeader.getByText('Alyafie Travel')).toBeVisible();
    // Below lg the navigation lives in the collapsible mobile menu.
    const width = page.viewportSize()?.width ?? 1280;
    if (width < 1024) await page.getByRole('button', { name: 'فتح القائمة' }).click();
    for (const [label, href] of TRAVEL_NAV) {
      await expect(
        travelHeader.locator(`a[href="${href}"]:visible`).filter({ hasText: label }).first()
      ).toBeVisible();
    }
    await expect(travelHeader.getByRole('link', { name: 'احجز الآن' }).first()).toHaveAttribute(
      'href',
      '/travel/#book'
    );
  });

  test('adapts the navigation to this viewport', async ({ page }) => {
    await page.goto('/');
    const width = page.viewportSize()?.width ?? 1280;
    const travelHeader = page.getByTestId('travel-header');

    if (width >= 1024) {
      await expect(travelHeader.locator('ul').first()).toBeVisible();
      await expect(page.getByRole('button', { name: 'فتح القائمة' })).toBeHidden();
    } else {
      await expect(page.getByRole('button', { name: 'فتح القائمة' })).toBeVisible();
    }

    const mobileCta = page.getByRole('navigation', { name: 'إجراءات سريعة' });
    if (width < 768) {
      await expect(mobileCta).toBeVisible();
    } else {
      await expect(mobileCta).toBeHidden();
    }
  });

  test('opens and closes the mobile menu', async ({ page }) => {
    await page.goto('/');
    const width = page.viewportSize()?.width ?? 1280;
    test.skip(width >= 1024, 'the mobile menu only exists below lg');

    await page.getByRole('button', { name: 'فتح القائمة' }).click();
    await expect(page.locator('#travel-mobile-menu')).toBeVisible();
    await expect(page.locator('#travel-mobile-menu a[href="/travel/#packages"]')).toBeVisible();

    await page.getByRole('button', { name: 'إغلاق القائمة' }).click();
    await expect(page.locator('#travel-mobile-menu')).toHaveCount(0);
  });

  test('renders the Travel footer with contacts and legal links', async ({ page }) => {
    await page.goto('/');
    const footer = page.locator('footer').last();
    await expect(footer.getByText('روابط سريعة')).toBeVisible();
    await expect(footer.getByText('وجهات شهيرة')).toBeVisible();
    await expect(footer.getByText('تواصلوا معنا')).toBeVisible();
    await expect(footer.locator('a[href="tel:+60182518164"]')).toBeVisible();
    await expect(footer.locator('a[href="mailto:info@alyafie.my"]').first()).toBeVisible();
    await expect(footer.locator('a[href="/privacy/"]')).toBeVisible();
    await expect(footer.locator('a[href="/terms/"]')).toBeVisible();
  });

  test('language switching keeps the current Travel page', async ({ page }) => {
    await page.goto('/');
    const select = page.locator('header select');
    await expect(select).toHaveValue('ar');

    await select.selectOption('en');
    await expect(page).toHaveURL(/\/en\/$/);
    // Reload between switches so each choice is made on a freshly hydrated page.
    await page.reload();
    await expect(select).toHaveValue('en');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(
      page.getByTestId('travel-header').locator('a[href="/en/travel/#packages"]').first()
    ).toHaveText('Travel packages');
    await expect(page.locator('footer').last().getByText('Quick links')).toBeVisible();

    await select.selectOption('ms');
    await expect(page).toHaveURL(/\/ms\/$/);
    await page.reload();
    await expect(select).toHaveValue('ms');
    await expect(page.locator('html')).toHaveAttribute('lang', 'ms');
    await expect(
      page.getByTestId('travel-header').locator('a[href="/ms/travel/#packages"]').first()
    ).toHaveText('Pakej perjalanan');

    await select.selectOption('ar');
    await expect(page).toHaveURL(/^https?:\/\/[^/]+\/$/);
    await page.reload();
    await expect(select).toHaveValue('ar');
    await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
    await expect(
      page.getByTestId('travel-header').locator('a[href="/travel/#packages"]').first()
    ).toHaveText('باقات السفر');
  });

  test('survives refresh and back/forward navigation', async ({ page }) => {
    await page.goto('/');
    await page.reload();
    await expect(page.getByRole('link', { name: /Alyafie Travel/ }).first()).toHaveAttribute(
      'aria-current',
      'page'
    );

    await page
      .getByRole('link', { name: /Alyafie eCommerce/ })
      .first()
      .click();
    await expect(page).toHaveURL(/\/ecommerce\/$/);
    await page.goBack();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole('link', { name: /Alyafie Travel/ }).first()).toHaveAttribute(
      'aria-current',
      'page'
    );
  });
});
