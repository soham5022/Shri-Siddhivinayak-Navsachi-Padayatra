import { test, expect } from '@playwright/test';

test.describe('Shri Siddhivinayak Navsachi Padayatra E2E', () => {
  test('renders Marathi by default with Missing Info Policy safeguards', async ({ page }) => {
    await page.goto('/');

    // Default language is Marathi
    await expect(page.locator('html')).toHaveAttribute('lang', 'mr');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      'सिद्धिविनायक नवसाची पदयात्रा'
    );

    // Registration remains disabled/coming soon on homepage CTA until organizer opens LIVE
    await expect(page.locator('body')).toContainText('नोंदणी लवकरच सुरू');

    // Never render unauthenticated stock placeholder photos in gallery
    const galleryImgs = page.locator('#gallery img');
    if ((await galleryImgs.count()) > 0) {
      expect(await galleryImgs.first().getAttribute('src')).toContain('supabase.co/storage');
    }
    expect(await page.locator('body').innerText()).not.toContain('Asia/Kolkata');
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

  test('keeps /register gated when registration is coming_soon and redirects removed /pass and /volunteer routes', async ({
    page,
  }) => {
    await page.goto('/register');
    await expect(page.locator('main')).toContainText(/लवकरच सुरू|Opening Soon/i, {
      timeout: 10000,
    });
    await expect(page.locator('input#reg-recovery-pin')).toHaveCount(0);

    await page.goto('/pass');
    await page.waitForURL('**/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      /सिद्धिविनायक नवसाची पदयात्रा|Siddhivinayak Navsachi Padayatra/i
    );
  });

  test('redirects unauthenticated visitors away from /admin, sandbox routes, and /volunteer to /login', async ({
    page,
  }) => {
    await page.goto('/admin');
    await page.waitForURL('**/login');
    await expect(page.locator('#staff-email')).toBeVisible();

    await page.goto('/admin/settings/registration');
    await page.waitForURL('**/login');
    await expect(page.locator('#staff-email')).toBeVisible();

    await page.goto('/admin/testing/registration');
    await page.waitForURL('**/login');
    await expect(page.locator('#staff-email')).toBeVisible();

    await page.goto('/register?test=1');
    await expect(page.locator('main')).toContainText(/लवकरच सुरू|Opening Soon/i, {
      timeout: 10000,
    });
    await expect(page.locator('input#reg-recovery-pin')).toHaveCount(0);

    await page.goto('/volunteer');
    await page.waitForURL('**/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      /सिद्धिविनायक नवसाची पदयात्रा|Siddhivinayak Navsachi Padayatra/i
    );
  });

  test('renders dedicated /privacy route in Marathi and English without horizontal overflow', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/privacy');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/गोपनीयता धोरण|Privacy Policy/i);
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1
    );
    expect(hasOverflow).toBe(false);
  });

  test('completes simplified registration without PIN or QR and downloads optional PDF receipt', async ({
    page,
  }) => {
    const mockEvent = {
      id: 'e2e-mock-2027',
      slug: 'padayatra-2027',
      edition_year: 2027,
      edition_number: 21,
      edition_label_mr: '२०२७',
      edition_label_en: '2027',
      title_mr: '॥ श्री सिद्धिविनायक नवसाची पदयात्रा ॥',
      title_en: 'Shri Siddhivinayak Navsachi Padayatra',
      tagline_mr: 'श्रद्धेची वाट, भक्तीचा प्रवास, बाप्पाच्या चरणी संकल्प.',
      tagline_en: 'Every Step a Prayer. Every Journey a Blessing.',
      promo_tagline_mr: 'नवी मुंबईचा सर्वात मोठा पदयात्रा उत्सव',
      promo_tagline_en: "NAVI MUMBAI'S BIGGEST PADYATRA UTSAV",
      event_date: '2027-02-13T18:00:00+05:30',
      timezone: 'Asia/Kolkata',
      date_confirmed: true,
      registration_mode: 'LIVE',
      registration_status: 'open',
      is_published: true,
      is_current: true,
      is_archived: false,
      pass_code_prefix: 'SSNP-2027',
    };

    const mockFields = [
      {
        id: 'f-name',
        event_id: mockEvent.id,
        field_key: 'full_name',
        field_type: 'text',
        label_mr: 'पूर्ण नाव',
        label_en: 'Full Name',
        placeholder_mr: 'पूर्ण नाव',
        placeholder_en: 'Full Name',
        options: [],
        is_required: true,
        is_enabled: true,
        is_system: true,
        validation_rules: {},
        display_order: 1,
      },
      {
        id: 'f-gender',
        event_id: mockEvent.id,
        field_key: 'gender',
        field_type: 'radio',
        label_mr: 'लिंग',
        label_en: 'Gender',
        options: [
          { value: 'male', label_mr: 'पुरुष', label_en: 'Male' },
          { value: 'female', label_mr: 'स्त्री', label_en: 'Female' },
        ],
        is_required: true,
        is_enabled: true,
        is_system: true,
        validation_rules: {},
        display_order: 2,
      },
      {
        id: 'f-age',
        event_id: mockEvent.id,
        field_key: 'age',
        field_type: 'number',
        label_mr: 'वय',
        label_en: 'Age',
        options: [],
        is_required: true,
        is_enabled: true,
        is_system: true,
        validation_rules: { min: 1, max: 110 },
        display_order: 3,
      },
      {
        id: 'f-mobile',
        event_id: mockEvent.id,
        field_key: 'mobile_number',
        field_type: 'tel',
        label_mr: 'मोबाईल क्रमांक',
        label_en: 'Mobile Number',
        options: [],
        is_required: true,
        is_enabled: true,
        is_system: true,
        validation_rules: {},
        display_order: 4,
      },
      {
        id: 'f-addr',
        event_id: mockEvent.id,
        field_key: 'address',
        field_type: 'textarea',
        label_mr: 'पत्ता',
        label_en: 'Address',
        options: [],
        is_required: true,
        is_enabled: true,
        is_system: true,
        validation_rules: {},
        display_order: 5,
      },
    ];

    await page.route('**/rest/v1/events*', async (route) => {
      const accept = route.request().headers()['accept'] ?? '';
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(accept.includes('object+json') ? mockEvent : [mockEvent]),
      });
    });

    await page.route('**/rest/v1/registration_fields*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockFields),
      });
    });

    let submittedBody: Record<string, unknown> | null = null;
    await page.route('**/functions/v1/register-participant', async (route) => {
      submittedBody = JSON.parse(route.request().postData() || '{}') as Record<string, unknown>;
      await route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify({
          pass: {
            registrationCode: 'SSNP-2027-00108',
            recordEnvironment: 'live',
            participantName: 'अथर्व रमेश कुलकर्णी',
            status: 'confirmed',
            issuedAt: '2026-12-25T13:30:00.000Z',
            eventId: mockEvent.id,
            editionNumber: 21,
            eventTitleMr: mockEvent.title_mr,
            eventTitleEn: mockEvent.title_en,
            editionLabelMr: mockEvent.edition_label_mr,
            editionLabelEn: mockEvent.edition_label_en,
            eventDate: mockEvent.event_date,
            dateConfirmed: true,
            organizerNameMr: 'अपना फाउंडेशन, ऐरोली आयोजित (रजि.)',
            organizerNameEn: 'Apna Foundation, Airoli (Registered)',
            footerNoteMr: null,
            footerNoteEn: null,
          },
        }),
      });
    });

    await page.goto('/register');
    await expect(page.locator('#reg-field-full_name')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('input#reg-recovery-pin')).toHaveCount(0);
    await expect(page.locator('a[href*="/pass"]')).toHaveCount(0);

    await page.fill('#reg-field-full_name', 'अथर्व रमेश कुलकर्णी');
    await page.getByLabel(/^पुरुष$/).check();
    await page.fill('#reg-field-age', '27');
    await page.fill('#reg-field-mobile_number', '9876543210');
    await page.fill('#reg-field-address', 'सेक्टर ५, ऐरोली, नवी मुंबई');
    await page.check('#reg-privacy-consent');
    await page.getByRole('button', { name: 'नोंदणी पूर्ण करा' }).click();

    const successSection = page.locator('section[role="status"]');
    await expect(successSection.getByText('आपली नोंदणी यशस्वी झाली आहे!')).toBeVisible();
    await expect(
      successSection.getByText(
        'पदयात्रेच्या दिवशी नोंदणी यादीमध्ये आपले नाव तपासून स्वयंसेवकांकडून बॅज प्राप्त करावा.'
      )
    ).toBeVisible();
    await expect(successSection.getByText('नोंदणी पावती सोबत आणणे बंधनकारक नाही.')).toBeVisible();
    await expect(successSection.getByText('गणपती बाप्पा मोरया!')).toBeVisible();
    await expect(successSection.getByText('अथर्व रमेश कुलकर्णी')).toBeVisible();
    await expect(successSection.getByText('SSNP-2027-00108')).toBeVisible();

    expect(submittedBody).not.toBeNull();
    expect(submittedBody).not.toHaveProperty('recoveryPin');
    expect(submittedBody).not.toHaveProperty('pin');

    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'नोंदणी पावती डाउनलोड करा (PDF)' }).first().click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe('Padayatra-Registration-Receipt-SSNP-2027-00108-mr.pdf');

    await page.getByRole('link', { name: 'मुख्यपृष्ठावर परत जा' }).click();
    await page.waitForURL('**/');
  });
});
