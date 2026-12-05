import { test, expect } from '@playwright/test';

// Everything is a link, so the keyboard works without any script: Tab to a photo, Enter opens it,
// Tab to Next or Close and press Enter.
test.describe('Keyboard navigation', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/photos/');
  });

  test('should open a photo with Enter', async ({ page }) => {
    await page.locator('#card-1 a.card-link').focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#photo-1$/);
    await expect(page.locator('#photo-1')).toBeVisible();
  });

  test('should reach the panel links with Tab after opening', async ({ page }) => {
    await page.locator('#card-1 a.card-link').focus();
    await page.keyboard.press('Enter');
    // A fragment link moves the focus starting point to the panel, so Tab goes into it.
    const reached: string[] = [];
    for (let i = 0; i < 4; i++) {
      await page.keyboard.press('Tab');
      reached.push(await page.evaluate(() => document.activeElement?.className ?? ''));
    }
    expect(reached.some((c) => c.includes('nav-next'))).toBe(true);
  });

  test('should go to the next photo and close with Enter', async ({ page }) => {
    await page.locator('#card-2 a.card-link').focus();
    await page.keyboard.press('Enter');
    await page.locator('#photo-2 .nav-next').focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#photo-3$/);
    await page.locator('#photo-3 .lb-close').focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#card-3$/);
    await expect(page.locator('#photo-3')).toBeHidden();
  });
});
