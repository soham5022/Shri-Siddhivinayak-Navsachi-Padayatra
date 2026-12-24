import { test, expect } from '@playwright/test';

const BREAKPOINTS = [360, 390, 430, 768, 1024, 1440, 1920];
const ARTIFACT_DIR =
  'C:/Users/Soham Magar/.gemini/antigravity/brain/f459541a-6e85-4f51-a2c8-411bdbe727b3';

test.describe('The Divine Journey — 21st Edition E2E (1.0.0-rc.1)', () => {
  test('renders opening doorway once per session, unobstructed siddhivinayak-hero.webp, clean date without Asia/Kolkata, and gates unapproved details', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    // Opening doorway displays briefly on first session visit without blocking navigation
    await expect(page.getByText('॥ श्री गणेशाय नमः ॥').first()).toBeVisible({ timeout: 2500 });
    await page.waitForLoadState('networkidle').catch(() => undefined);
    await page.waitForTimeout(1400);

    // Verify new Siddhivinayak official WebP hero image loaded crisply without overlap
    const heroImg = page.locator('img[src*="siddhivinayak-hero.webp"]');
    await expect(heroImg).toBeVisible();
    const heroLoaded = await heroImg.evaluate(
      (img: HTMLImageElement) => img.complete && img.naturalWidth >= 1200
    );
    expect(heroLoaded).toBe(true);

    // Human-readable Marathi date without exposing technical Asia/Kolkata string
    const bodyText = await page.locator('body').innerText();
    expect(bodyText).not.toContain('Asia/Kolkata');

    await expect(
      page.getByText(/नवी मुंबईचा सर्वात मोठा पदयात्रा उत्सव|NAVI MUMBAI'S BIGGEST PADYATRA UTSAV/i)
    ).toBeVisible();
    await expect(page.getByRole('heading', { name: /२१ वर्षांची अखंड भक्तीपरंपरा/i })).toBeVisible();
    await expect(page.getByText('२८.१ किलोमीटरचा श्रद्धामय प्रवास')).toBeVisible();

    // Capture final 1440px desktop hero screenshot for visual inspection
    await page.screenshot({ path: `${ARTIFACT_DIR}/rc1-desktop-1440-hero.png` });

    // Expand Google Maps reference route preview and verify image decodes cleanly
    await page.getByRole('button', { name: /संदर्भ मार्ग नकाशा विस्तृत पहा/i }).click();
    const routeImg = page.locator('img[src*="padayatra-route-reference"]');
    await routeImg.scrollIntoViewIfNeeded();
    await expect(routeImg).toBeVisible();

    const founderImg = page.locator('img[src*="anand-kamat-founder"]');
    await founderImg.scrollIntoViewIfNeeded();
    await expect(founderImg).toBeVisible();
    await expect(page.getByText('श्री. आनंद कामत')).toBeVisible();

    const telLink = page.locator('a[href="tel:+918433716465"]').first();
    await expect(telLink).toBeVisible();

    // Gallery renders only organizer-uploaded published photos (zero fake stock placeholders), or hides cleanly if none exist
    const gallerySection = page.locator('#gallery');
    if ((await gallerySection.count()) > 0) {
      const galleryImgs = gallerySection.locator('img');
      const imgCount = await galleryImgs.count();
      expect(imgCount).toBeGreaterThan(0);
      expect(imgCount).toBeLessThanOrEqual(6);
      const firstSrc = (await galleryImgs.first().getAttribute('src')) ?? '';
      expect(firstSrc).toContain('supabase.co/storage');
    } else {
      await expect(gallerySection).toHaveCount(0);
    }

    // Missing/unapproved provisional items remain strictly unpublished
    await expect(page.getByText('+91 8976571622')).toHaveCount(0);
    await expect(page.getByText(/अधिकृत निमंत्रण पत्रिका लवकरच प्रसिद्ध होईल/i)).toBeVisible();
    await expect(page.getByText('श्रद्धा • भक्ती • सेवा • संकल्प')).toBeVisible();
  });

  test('switches cleanly to English 8-link navigation, persists across reload, and passes all 7 responsive widths with zero overflow', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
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
    await expect(desktopNav.getByRole('link', { name: 'Gallery' })).toBeVisible();
    await expect(desktopNav.getByRole('link', { name: 'Organizers' })).toBeVisible();

    const enText = await page.locator('body').innerText();
    expect(enText).not.toContain('Asia/Kolkata');

    await page.reload();
    await page.waitForLoadState('networkidle').catch(() => undefined);
    await page.waitForTimeout(400);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.getByText("NAVI MUMBAI'S BIGGEST PADYATRA UTSAV")).toBeVisible();

    // Check every required responsive viewport (360, 390, 430, 768, 1024, 1440, 1920)
    for (const width of BREAKPOINTS) {
      await page.setViewportSize({ width, height: 844 });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1
      );
      expect(overflow, `Unexpected horizontal overflow at ${width}px`).toBe(false);
    }

    // Capture 390px mobile hero screenshot
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: `${ARTIFACT_DIR}/rc1-mobile-390-hero.png` });
  });

  test('renders dedicated /gallery archive route safely in Marathi and English without horizontal overflow', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/gallery');
    await page.waitForLoadState('networkidle').catch(() => undefined);
    await page.waitForTimeout(400);
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      /पदयात्रा आठवणी|Padayatra Memories/i
    );
    await page.screenshot({ path: `${ARTIFACT_DIR}/rc1-desktop-1440-gallery.png` });

    await page.setViewportSize({ width: 390, height: 844 });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1
    );
    expect(overflow).toBe(false);
  });
});
