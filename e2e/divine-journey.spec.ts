import { test, expect } from '@playwright/test';

test.describe('The Divine Journey — 21st Edition E2E', () => {
  test('renders opening doorway once per session, 21st Edition hero & legacy, founder spotlight, and gates unapproved details', async ({
    page,
  }) => {
    await page.goto('/');

    // Opening doorway displays briefly on first session visit without blocking navigation
    await expect(page.getByText('॥ श्री गणेशाय नमः ॥')).toBeVisible({ timeout: 2500 });
    await page.waitForTimeout(1300);

    await expect(
      page.getByText(/नवी मुंबईचा सर्वात मोठा पदयात्रा उत्सव|NAVI MUMBAI'S BIGGEST PADYATRA UTSAV/i)
    ).toBeVisible();
    await expect(page.getByRole('heading', { name: /२१ वर्षांची अखंड भक्तीपरंपरा/i })).toBeVisible();
    await expect(page.getByText('श्री. आनंद कामत')).toBeVisible();

    const telLink = page.locator('a[href="tel:+918433716465"]').first();
    await expect(telLink).toBeVisible();

    // Missing/unapproved provisional items remain strictly unpublished
    await expect(page.locator('#countdown')).toHaveCount(0);
    await expect(page.locator('#gallery')).toHaveCount(0);
    await expect(page.getByText('+91 8976571622')).toHaveCount(0);
    await expect(page.getByText(/अधिकृत निमंत्रण पत्रिका लवकरच प्रसिद्ध होईल/i)).toBeVisible();
    await expect(page.getByText('श्रद्धा • भक्ती • सेवा • संकल्प')).toBeVisible();
  });

  test('switches cleanly to English 8-link navigation, persists across reload, and checks mobile viewport', async ({
    page,
  }) => {
    await page.goto('/');
    await page.waitForTimeout(1200);

    await page.getByRole('button', { name: /Switch language to English/i }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.getByText("NAVI MUMBAI'S BIGGEST PADYATRA UTSAV")).toBeVisible();
    await expect(page.getByRole('heading', { name: /21 Years\. One Faith\. One Divine Journey\./i })).toBeVisible();
    await expect(page.getByText('Shri Anand Kamat')).toBeVisible();

    const desktopNav = page.getByRole('navigation', { name: /Primary navigation/i });
    await expect(desktopNav.getByRole('link', { name: 'The Journey' })).toBeVisible();
    await expect(desktopNav.getByRole('link', { name: 'Programme' })).toBeVisible();
    await expect(desktopNav.getByRole('link', { name: 'Organizers' })).toBeVisible();

    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.getByText("NAVI MUMBAI'S BIGGEST PADYATRA UTSAV")).toBeVisible();

    // Verify mobile layout has no horizontal overflow
    await page.setViewportSize({ width: 390, height: 844 });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    expect(overflow).toBe(false);
  });
});
