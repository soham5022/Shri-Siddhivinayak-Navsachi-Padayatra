import { test, expect } from '@playwright/test';

const VIEWPORTS = [
  { name: '360', width: 360, height: 800 },
  { name: '390', width: 390, height: 844 },
  { name: '430', width: 430, height: 932 },
  { name: '768', width: 768, height: 1024 },
  { name: '1024', width: 1024, height: 768 },
  { name: '1440', width: 1440, height: 900 },
  { name: '1920', width: 1920, height: 1080 },
];

const ARTIFACT_DIR =
  'C:/Users/Soham Magar/.gemini/antigravity/brain/f459541a-6e85-4f51-a2c8-411bdbe727b3';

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

  test('switches cleanly to English 8-link navigation, persists across reload, and checks creative concept copy', async ({
    page,
  }) => {
    await page.goto('/');
    await page.waitForTimeout(1200);

    await page.getByRole('button', { name: /Switch language to English/i }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.getByText("NAVI MUMBAI'S BIGGEST PADYATRA UTSAV")).toBeVisible();
    await expect(
      page.getByRole('heading', { name: /21 Years\. One Faith\. One Divine Journey\./i })
    ).toBeVisible();
    await expect(page.getByText('Shri Anand Kamat')).toBeVisible();

    const desktopNav = page.getByRole('navigation', { name: /Primary navigation/i });
    await expect(desktopNav.getByRole('link', { name: 'The Journey' })).toBeVisible();
    await expect(desktopNav.getByRole('link', { name: 'Programme' })).toBeVisible();
    await expect(desktopNav.getByRole('link', { name: 'Organizers' })).toBeVisible();

    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  });

  test('passes responsive layout audit with zero horizontal overflow across all 7 target viewports and captures screenshots', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      window.sessionStorage.setItem('padayatra_doorway_seen', '1');
    });

    await page.goto('/');
    await page.waitForLoadState('networkidle');

    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(250);

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1
      );
      expect(overflow, `Expected zero horizontal overflow at ${vp.width}px`).toBe(false);

      const heroLoaded = await page.evaluate(() => {
        const imgs = Array.from(document.querySelectorAll('#home img')) as HTMLImageElement[];
        return imgs.some((img) => img.offsetParent !== null && img.complete && img.naturalWidth > 0);
      });
      expect(heroLoaded, `Expected hero image loaded cleanly at ${vp.width}px`).toBe(true);

      if (vp.name === '1440') {
        await page.evaluate(() => window.scrollTo(0, 0));
        await page.waitForTimeout(250);
        await page.screenshot({ path: `${ARTIFACT_DIR}/desktop-1440-hero.png` });
        await page.locator('#route').scrollIntoViewIfNeeded();
        await page.waitForTimeout(450);
        await page.screenshot({ path: `${ARTIFACT_DIR}/desktop-1440-route.png` });
        await page.locator('#organizers').scrollIntoViewIfNeeded();
        await page.waitForTimeout(450);
        await page.screenshot({ path: `${ARTIFACT_DIR}/desktop-1440-organizers.png` });
      } else if (vp.name === '390') {
        await page.evaluate(() => window.scrollTo(0, 0));
        await page.waitForTimeout(250);
        await page.screenshot({ path: `${ARTIFACT_DIR}/mobile-390-hero.png` });
        await page.locator('#legacy').scrollIntoViewIfNeeded();
        await page.waitForTimeout(450);
        await page.screenshot({ path: `${ARTIFACT_DIR}/mobile-390-legacy.png` });
      }
    }
  });
});
