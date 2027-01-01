import { expect, test } from '@playwright/test';

test('language switching navigates to the locale routes and persists', async ({ page }) => {
  await page.goto('/');
  const select = page.locator('header select');
  await expect(select).toHaveValue('ar');

  await select.selectOption('en');
  await expect(page).toHaveURL(/\/en\/$/);
  await page.reload();
  await expect(select).toHaveValue('en');
  await expect(page.getByRole('link', { name: /Alyafie Travel/ }).first()).toHaveAttribute(
    'href',
    '/en/travel/'
  );
  expect(await page.evaluate(() => localStorage.getItem('northstar-locale'))).toBe('en');

  await select.selectOption('ms');
  await expect(page).toHaveURL(/\/ms\/$/);
  await page.reload();
  await expect(select).toHaveValue('ms');
  await expect(page.getByRole('link', { name: /Alyafie Travel/ }).first()).toHaveAttribute(
    'href',
    '/ms/travel/'
  );

  await select.selectOption('ar');
  await expect(page).toHaveURL(/^https?:\/\/[^/]+\/$/);
  await page.reload();
  await expect(select).toHaveValue('ar');
  await expect(page.getByRole('link', { name: /Alyafie Travel/ }).first()).toHaveAttribute(
    'href',
    '/travel/'
  );
});

test('locale pages are directly reachable with hreflang alternates', async ({ page }) => {
  await page.goto('/en/ecommerce/');
  await expect(page.getByRole('link', { name: /Alyafie eCommerce/ }).first()).toHaveAttribute(
    'aria-current',
    'page'
  );
  await expect(page.locator('link[rel="alternate"][hreflang="ms"]')).toHaveAttribute(
    'href',
    /\/ms\/ecommerce\//
  );
  await expect(page.locator('link[rel="alternate"][hreflang="ar"]')).toHaveAttribute(
    'href',
    /\/ecommerce\//
  );
});
