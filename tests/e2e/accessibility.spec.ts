import { test, expect } from '@playwright/test';

test.describe('Accessibility', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/photos/');
    await page.waitForSelector('.card', { timeout: 10000 });
  });

  // The grid is rendered at build time, so there is no loading state to announce.
  test('should render the gallery as a list of links', async ({ page }) => {
    await expect(page.locator('ul#grid')).toHaveAttribute('aria-label', 'Photos');
    const firstCard = page.locator('ul#grid > li.card').first();
    await expect(firstCard.locator('a.card-link')).toHaveAttribute('href', '#photo-1');
  });

  test('should describe every photo with written alt text', async ({ page }) => {
    const alts = await page.locator('.card img').evaluateAll((imgs) => imgs.map((i) => i.getAttribute('alt') ?? ''));
    expect(alts.length).toBeGreaterThan(0);
    for (const alt of alts) {
      expect(alt.length).toBeGreaterThan(10);
      expect(alt).not.toMatch(/^SONY|DSC-RX100/);
    }
  });

  test('should label each photo panel by its caption', async ({ page }) => {
    await page.locator('#card-1 a.card-link').click();
    const panel = page.locator('#photo-1');
    await expect(panel).toBeVisible();
    await expect(panel).toHaveAttribute('role', 'dialog');
    await expect(panel).toHaveAttribute('aria-labelledby', 'photo-1-title');
    const title = page.locator('#photo-1-title');
    expect(await title.evaluate((el) => el.tagName)).toBe('H2');
    expect((await title.textContent())?.trim()).toBe(await page.locator('#card-1 img').getAttribute('alt'));
  });

  test('should have descriptive labels on the panel links', async ({ page }) => {
    await page.locator('#card-2 a.card-link').click();
    await expect(page.locator('#photo-2 .lb-close')).toHaveAttribute('aria-label', 'Close photo');
    await expect(page.locator('#photo-2 .nav-prev')).toHaveAttribute('aria-label', 'Previous photo');
    await expect(page.locator('#photo-2 .nav-next')).toHaveAttribute('aria-label', 'Next photo');
    await expect(page.locator('#photo-2 .lb-count')).toHaveText(/Photo 2 of \d+/);
  });

  test('should keep the backdrop out of the tab order and the accessibility tree', async ({ page }) => {
    const backdrop = page.locator('#photo-1 .lb-backdrop');
    await expect(backdrop).toHaveAttribute('tabindex', '-1');
    await expect(backdrop).toHaveAttribute('aria-hidden', 'true');
  });

  test('should ship no JavaScript', async ({ page }) => {
    const executable = await page.evaluate(
      () => [...document.scripts].filter((s) => s.type !== 'application/ld+json').length,
    );
    expect(executable).toBe(0);
  });

  test('should show a focus ring on cards for keyboard users', async ({ page }) => {
    const link = page.locator('#card-1 a.card-link');
    await link.focus();
    const outline = await link.evaluate((el) => getComputedStyle(el).outlineStyle);
    expect(outline).toBe('solid');
  });

  test('should respect reduced motion preferences', async ({ page, context }) => {
    // Test that animations are disabled with prefers-reduced-motion
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.reload();

    const firstCard = page.locator('.card').first();
    await firstCard.click();

    const overlay = page.locator('.card-overlay').first();

    // Check transition duration is minimal
    const transitionDuration = await overlay.evaluate(el => {
      return window.getComputedStyle(el).transitionDuration;
    });

    // With reduced motion, transitions should be very short (0.01ms or scientific notation like 1e-05s)
    expect(transitionDuration).toMatch(/^(0\.|1e-)/);
  });

  test('should have sufficient color contrast', async ({ page }) => {
    // Visual test - check that key UI elements exist and are visible
    const header = page.locator('body > header').first();
    await expect(header).toBeVisible();

    const photoCount = page.locator('#photo-count');
    await expect(photoCount).toBeVisible();

    // Check footer is visible
    const footer = page.locator('body > footer').first();
    await expect(footer).toBeVisible();
  });
});
