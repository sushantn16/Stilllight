import { test, expect } from '@playwright/test';

test.describe('Photo Gallery Loading', () => {
  test('should load the page with correct title', async ({ page }) => {
    await page.goto('/photos/');
    await expect(page).toHaveTitle('Stilllight · Photos by Sushant Nandwani');
  });

  test('should display heading and lede', async ({ page }) => {
    await page.goto('/photos/');
    await expect(page.locator('h1')).toHaveText('Stilllight');
    await expect(page.locator('.intro .lede')).toContainText('The gallery publishes itself');
  });

  test('should render photos into the HTML, before any script runs', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto('/photos/');
    expect(await page.locator('.card').count()).toBeGreaterThan(0);
    await context.close();
  });

  test('should display photo count', async ({ page }) => {
    await page.goto('/photos/');
    const count = await page.locator('.card').count();
    await expect(page.locator('#photo-count')).toHaveText(`${count} photo${count === 1 ? '' : 's'}`);
  });

  test('should reserve each photo box and offer right-sized files', async ({ page }) => {
    await page.goto('/photos/');
    const first = page.locator('.card img').first();
    await expect(first).toHaveAttribute('loading', 'eager');
    await expect(first).toHaveAttribute('fetchpriority', 'high');
    await expect(first).toHaveAttribute('width', /^\d+$/);
    await expect(first).toHaveAttribute('height', /^\d+$/);
    await expect(first).toHaveAttribute('srcset', /400w.*600w.*800w/);
    await expect(page.locator('.card picture source[type="image/avif"]').first()).toHaveAttribute('srcset', /800w/);
    await expect(page.locator('.card img').nth(1)).toHaveAttribute('loading', 'lazy');
  });

  test('should not shift the layout while loading', async ({ page }) => {
    await page.goto('/photos/');
    await page.waitForLoadState('load');
    const cls = await page.evaluate(
      () =>
        new Promise<number>((resolve) => {
          let total = 0;
          new PerformanceObserver((list) => {
            for (const e of list.getEntries() as any[]) if (!e.hadRecentInput) total += e.value;
          }).observe({ type: 'layout-shift', buffered: true });
          setTimeout(() => resolve(total), 500);
        }),
    );
    expect(cls).toBe(0);
  });
});
