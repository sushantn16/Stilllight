import { test, expect } from '@playwright/test';

// The lightbox is one panel per photo, shown with CSS :target. No JavaScript is involved.
test.describe('Lightbox', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/photos/');
  });

  const shown = (page) =>
    page.locator('.lightbox').evaluateAll((els) =>
      els.filter((e) => getComputedStyle(e).display !== 'none').map((e) => e.id),
    );

  test('should open a photo when clicking its card, without moving the page', async ({ page }) => {
    await page.locator('#card-5').scrollIntoViewIfNeeded();
    const y = await page.evaluate(() => scrollY);
    // Playwright's click() scrolls first; click in place to see whether opening the panel moves the page.
    await page.locator('#card-5 a.card-link').evaluate((a: HTMLAnchorElement) => a.click());
    await expect(page).toHaveURL(/#photo-5$/);
    expect(await shown(page)).toEqual(['photo-5']);
    expect(await page.evaluate(() => scrollY)).toBe(y);
    expect(await page.evaluate(() => getComputedStyle(document.body).overflow)).toBe('hidden');
  });

  test('should load the large image only when its panel opens', async ({ page }) => {
    const big = page.locator('#photo-3 .lb img');
    await expect(big).toHaveAttribute('loading', 'lazy');
    expect(await big.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(false);
    await page.locator('#card-3 a.card-link').click();
    await expect.poll(() => big.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  });

  test('should show the caption and EXIF metadata', async ({ page }) => {
    await page.locator('#card-1 a.card-link').click();
    await expect(page.locator('#photo-1 .lb-title')).not.toBeEmpty();
    await expect(page.locator('#photo-1 .meta-section').first()).toBeVisible();
    await expect(page.locator('#photo-1 .lb-full')).toHaveAttribute('href', /\.webp$/);
  });

  test('should close with the close link and return to the card', async ({ page }) => {
    await page.locator('#card-4 a.card-link').click();
    await page.locator('#photo-4 .lb-close').click();
    await expect(page).toHaveURL(/#card-4$/);
    expect(await shown(page)).toEqual([]);
    await expect(page.locator('#card-4')).toBeInViewport();
  });

  test('should close when clicking outside the panel', async ({ page }) => {
    await page.locator('#card-1 a.card-link').click();
    await page.mouse.click(5, 5);
    expect(await shown(page)).toEqual([]);
  });

  test('should step through photos with next and previous', async ({ page }) => {
    await page.locator('#card-1 a.card-link').click();
    await page.locator('#photo-1 .nav-next').click();
    expect(await shown(page)).toEqual(['photo-2']);
    await page.locator('#photo-2 .nav-prev').click();
    expect(await shown(page)).toEqual(['photo-1']);
  });

  test('should have no previous link on the first photo and no next link on the last', async ({ page }) => {
    await expect(page.locator('#photo-1 .nav-prev')).toHaveCount(0);
    const last = await page.locator('.lightbox').count();
    await expect(page.locator(`#photo-${last} .nav-next`)).toHaveCount(0);
  });

  test('should open straight from a shared link', async ({ page }) => {
    await page.goto('/photos/#photo-7');
    expect(await shown(page)).toEqual(['photo-7']);
  });

  test('should step back through opened photos with the Back button', async ({ page }) => {
    await page.locator('#card-1 a.card-link').click();
    await page.locator('#photo-1 .nav-next').click();
    await page.goBack();
    expect(await shown(page)).toEqual(['photo-1']);
    await page.goBack();
    expect(await shown(page)).toEqual([]);
  });
});
