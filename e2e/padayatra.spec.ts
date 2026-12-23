import { test, expect } from '@playwright/test';

test.describe('Shri Siddhivinayak Navsachi Padayatra E2E', () => {
  test('renders Marathi by default with Missing Info Policy safeguards', async ({ page }) => {
    await page.goto('/');

    // Default language is Marathi
    await expect(page.locator('html')).toHaveAttribute('lang', 'mr');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      'सिद्धिविनायक नवसाची पदयात्रा'
    );

    // No countdown timer shown because official date is not yet confirmed
    await expect(page.locator('#countdown')).toHaveCount(0);

    // Registration remains disabled/coming soon on homepage CTA
    await expect(page.locator('body')).toContainText('नोंदणी लवकरच सुरू');

    // No empty fake gallery showcase rendered
    await expect(page.locator('#gallery')).toHaveCount(0);
  });

  test('switches between Marathi and English and persists across reload', async ({ page }) => {
    await page.goto('/');

    await page
      .getByRole('button', { name: /Switch language to English|इंग्रजी भाषा निवडा/i })
      .first()
      .click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      'Siddhivinayak Navsachi Padayatra'
    );

    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('body')).toContainText('Registration Opening Soon');

    await page
      .getByRole('button', { name: /Switch language to Marathi|मराठी भाषा निवडा/i })
      .first()
      .click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'mr');
  });

  test('supports mobile responsive layout and navigation drawer without horizontal overflow', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');

    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1
    );
    expect(hasOverflow).toBe(false);

    const openBtn = page.getByRole('button', { name: /मेनू उघडा|Open navigation menu/i });
    await expect(openBtn).toBeVisible();
    await openBtn.click();

    await expect(page.locator('#mobile-navigation-drawer')).toBeVisible();
  });

  test('keeps /register gated when registration is coming_soon and renders /pass recovery form', async ({
    page,
  }) => {
    await page.goto('/register');
    await expect(page.locator('main')).toContainText(/लवकरच सुरू|Opening Soon/i, {
      timeout: 10000,
    });
    await expect(page.locator('input#reg-recovery-pin')).toHaveCount(0);

    await page.goto('/pass');
    await expect(page.getByRole('tab').first()).toBeVisible();
    await expect(page.locator('#rec-mobile')).toBeVisible();
  });

  test('redirects unauthenticated visitors away from /admin and /volunteer to /login', async ({
    page,
  }) => {
    await page.goto('/admin');
    await page.waitForURL('**/login');
    await expect(page.locator('#staff-email')).toBeVisible();

    await page.goto('/volunteer');
    await page.waitForURL('**/login');
    await expect(page.locator('#staff-password')).toBeVisible();
  });
});
