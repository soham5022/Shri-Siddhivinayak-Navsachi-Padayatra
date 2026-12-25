import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import i18n from '../i18n';
import { formatEventDateDisplay } from '../lib/dateUtils';
import { computeScaledDimensions, validateGalleryUploadFile } from '../lib/imageOptimizer';
import { isValidParticipantFullName, validateRegistrationFormClient } from '../lib/validation';
import { buildFallbackBundle } from '../services/publicEventService';
import type {
  GalleryAlbumRecord,
  GalleryItemRecord,
  PublicEventBundle,
  RegistrationFieldConfig,
} from '../types/database';

let mockBundle: PublicEventBundle = buildFallbackBundle();

vi.mock('../context/EventContext', () => ({
  usePublicEvent: () => ({
    bundle: mockBundle,
    loading: false,
    refreshEvent: async () => {},
  }),
  EventProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

vi.mock('../lib/qrUtils', () => ({
  generateQrDataUrl: vi.fn(async () => 'data:image/png;base64,iVBORw0KGgo='),
  isValidQrPayload: (v: string) => /^SSNP1:[a-f0-9]{64}$/i.test(v),
}));

import { HeroSection } from '../components/HeroSection';
import { DigitalPassCard } from '../components/DigitalPassCard';
import { RegistrationFormBody } from '../components/RegistrationFormBody';
import { GallerySection } from '../components/GallerySection';
import { GalleryPage } from '../pages/GalleryPage';
import { PrivacyPolicyPage } from '../pages/PrivacyPolicyPage';
import { AdminGalleryTab } from '../components/admin/AdminGalleryTab';
import { SeoHead } from '../components/SeoHead';
import { isSectionVisible } from '../config/assets';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

const SAMPLE_FIELDS: RegistrationFieldConfig[] = [
  {
    id: 'f1',
    event_id: 'fallback-2027',
    field_key: 'full_name',
    field_type: 'text',
    label_mr: 'पूर्ण नाव',
    label_en: 'Full Name',
    placeholder_mr: null,
    placeholder_en: 'Full Name',
    help_text_mr: null,
    help_text_en: null,
    options: [],
    is_required: true,
    is_enabled: true,
    is_system: true,
    validation_rules: {},
    display_order: 1,
    created_at: '',
    updated_at: '',
  },
  {
    id: 'f2',
    event_id: 'fallback-2027',
    field_key: 'mobile_number',
    field_type: 'tel',
    label_mr: 'मोबाईल क्रमांक',
    label_en: 'Mobile Number',
    placeholder_mr: null,
    placeholder_en: 'Mobile Number',
    help_text_mr: null,
    help_text_en: null,
    options: [],
    is_required: true,
    is_enabled: true,
    is_system: true,
    validation_rules: {},
    display_order: 2,
    created_at: '',
    updated_at: '',
  },
];

const PUBLISHED_ALBUM: GalleryAlbumRecord = {
  id: 'alb-2026',
  event_id: 'fallback-2027',
  event_year: 2026,
  year_label: '2026',
  title_mr: '२०२६ भक्तिमय प्रवास',
  title_en: '2026 Devotional Journey',
  description_mr: null,
  description_en: null,
  cover_photo_id: 'gal-1',
  display_order: 1,
  is_published: true,
  created_by: null,
  created_at: '',
  updated_at: '',
};

const EMPTY_OR_DRAFT_ALBUM: GalleryAlbumRecord = {
  ...PUBLISHED_ALBUM,
  id: 'alb-draft',
  title_mr: 'अप्रकाशित मसुदा',
  title_en: 'Unpublished Draft Album',
  is_published: false,
};

const SAMPLE_PHOTOS: GalleryItemRecord[] = [1, 2, 3, 4].map((n) => ({
  id: `gal-${n}`,
  event_id: 'fallback-2027',
  album_id: PUBLISHED_ALBUM.id,
  event_year: 2026,
  storage_path: `gallery/2026/${PUBLISHED_ALBUM.id}/photo-${n}.webp`,
  thumbnail_storage_path: `gallery/2026/${PUBLISHED_ALBUM.id}/photo-${n}-thumb.webp`,
  storage_bucket: 'padayatra-media',
  image_url: `/images/sample-${n}.webp`,
  thumbnail_url: `/images/sample-${n}-thumb.webp`,
  alt_mr: `क्षण ${n}`,
  alt_en: `Moment ${n}`,
  caption_mr: `भक्ती क्षण ${n}`,
  caption_en: `Sacred Moment ${n}`,
  edition_year_label: '2026',
  is_featured: true,
  aspect_ratio: 1.5,
  is_published: true,
  display_order: n,
  created_at: '',
  updated_at: '',
}));

describe('Final Production Refinement, Date Formatting, Pass Redesign & Gallery', () => {
  beforeEach(async () => {
    mockBundle = buildFallbackBundle();
    await i18n.changeLanguage('en');
  });

  it('formats confirmed event date in clean bilingual text without exposing Asia/Kolkata', () => {
    const enFmt = formatEventDateDisplay('2027-11-13T18:00:00+05:30', 'en', 'Asia/Kolkata');
    expect(enFmt?.dateText).toBe('Saturday, 13 November 2027');
    expect(enFmt?.timeText).toBe('6:00 PM onwards');
    expect(enFmt?.combinedText).not.toContain('Asia/Kolkata');

    const mrFmt = formatEventDateDisplay('2027-11-13T18:00:00+05:30', 'mr', 'Asia/Kolkata');
    expect(mrFmt?.dateText).toContain('नोव्हेंबर २०२७');
    expect(mrFmt?.timeText).toBe('सायंकाळी ६ वाजल्यापासून');
    expect(mrFmt?.combinedText).not.toContain('Asia/Kolkata');
  });

  it('uses official siddhivinayak-hero.webp on HeroSection, shows 21st Edition / वर्ष २१ वे crest, and omits Asia/Kolkata publicly', async () => {
    mockBundle = {
      ...buildFallbackBundle(),
      event: {
        ...buildFallbackBundle().event,
        date_confirmed: true,
        event_date: '2027-11-13T18:00:00+05:30',
      },
    };

    const { rerender } = render(
      <MemoryRouter>
        <HeroSection />
      </MemoryRouter>
    );

    const heroImg = document.querySelector('img[src*="siddhivinayak-hero.webp"]') as HTMLImageElement;
    expect(heroImg).toBeTruthy();
    expect(screen.getByText('Saturday, 13 November 2027')).toBeInTheDocument();
    expect(screen.getByText('6:00 PM onwards')).toBeInTheDocument();
    expect(screen.getByText('21st Edition')).toBeInTheDocument();
    expect(screen.getByText('Apna Foundation, Airoli (Registered)')).toBeInTheDocument();
    expect(document.body.textContent).not.toContain('Asia/Kolkata');

    await i18n.changeLanguage('mr');
    rerender(
      <MemoryRouter>
        <HeroSection />
      </MemoryRouter>
    );
    expect(screen.getByText('वर्ष २१ वे')).toBeInTheDocument();
    expect(screen.getByText('अपना फाउंडेशन, ऐरोली आयोजित (रजि.)')).toBeInTheDocument();
  });

  it('never labels unconfirmed hero date as Confirmed Padayatra Date', () => {
    mockBundle = buildFallbackBundle();

    render(
      <MemoryRouter>
        <HeroSection />
      </MemoryRouter>
    );

    expect(screen.getByText('Padayatra Date')).toBeInTheDocument();
    expect(screen.queryByText(/Confirmed/i)).toBeNull();
  });

  it('renders redesigned DigitalPassCard with all 7 credential fields and volunteer instruction', async () => {
    render(
      <DigitalPassCard
        pass={{
          registrationCode: 'SSNP-2027-00001',
          qrPayload: 'SSNP1:' + 'a'.repeat(64),
          participantName: 'Ramesh Kulkarni',
          status: 'confirmed',
          passStatus: 'active',
          issuedAt: '2026-12-24T08:00:00Z',
          eventId: 'ev-2027',
          editionNumber: 21,
          eventTitleMr: 'श्री सिद्धिविनायक नवसाची पदयात्रा',
          eventTitleEn: 'Shri Siddhivinayak Navsachi Padayatra',
          editionLabelMr: '२०२७',
          editionLabelEn: '2027',
          eventDate: '2027-11-13T18:00:00+05:30',
          dateConfirmed: true,
          organizerNameMr: 'अपना फाउंडेशन, ऐरोली आयोजित (रजि.)',
          organizerNameEn: 'Apna Foundation, Airoli (Registered)',
          footerNoteMr: null,
          footerNoteEn: null,
          recordEnvironment: 'live',
        }}
      />
    );

    expect(screen.getByText('॥ श्री गणेशाय नमः ॥')).toBeInTheDocument();
    expect(screen.getByText('21st Edition — 2027')).toBeInTheDocument();
    expect(screen.getByText('Official Digital Padayatra Pass')).toBeInTheDocument();
    expect(screen.getByText('Ramesh Kulkarni')).toBeInTheDocument();
    expect(screen.getByText('SSNP-2027-00001')).toBeInTheDocument();
    expect(screen.getByText('Saturday, 13 November 2027')).toBeInTheDocument();
    expect(screen.getByText('6:00 PM onwards')).toBeInTheDocument();
    expect(screen.getByText(/Shri Siddhivinayak Mandir, Sector 5, Airoli/i)).toBeInTheDocument();
    expect(screen.getByText(/Shri Siddhivinayak Mandir, Prabhadevi, Dadar/i)).toBeInTheDocument();
    expect(
      screen.getByText('Show this QR code to an authorized volunteer for registration verification.')
    ).toBeInTheDocument();
    expect(screen.queryByText(/opaque/i)).toBeNull();
  });

  it('prevents Chrome/Edge password-manager autofill & rejects email address in Full Name', () => {
    expect(isValidParticipantFullName('TEST.USER@EXAMPLE.COM')).toBe(false);
    expect(isValidParticipantFullName('Ramesh Rajesh Kulkarni')).toBe(true);

    const errors = validateRegistrationFormClient(
      SAMPLE_FIELDS,
      { full_name: 'TEST.USER@EXAMPLE.COM', mobile_number: '9876543210' },
      '4825',
      true
    );
    expect(errors.full_name).toBe('INVALID_FULL_NAME');

    render(
      <MemoryRouter>
        <RegistrationFormBody
          event={buildFallbackBundle().event}
          fields={SAMPLE_FIELDS}
          onSuccess={() => {}}
        />
      </MemoryRouter>
    );

    const nameInput = screen.getByLabelText(/Full Name/i) as HTMLInputElement;
    const pinInput = screen.getByLabelText(/Pass Recovery PIN/i) as HTMLInputElement;
    expect(nameInput.getAttribute('autocomplete')).toBe('name');
    expect(nameInput.getAttribute('name')).toBe('full_name');
    expect(pinInput.getAttribute('type')).toBe('text');
    expect(pinInput.getAttribute('autocomplete')).toBe('one-time-code');

    fireEvent.change(nameInput, { target: { value: 'test.user@example.com' } });
    fireEvent.change(screen.getByLabelText(/Mobile Number/i), { target: { value: '9876543210' } });
    fireEvent.change(pinInput, { target: { value: '4825' } });
    fireEvent.click(screen.getByRole('button', { name: /Complete Registration/i }));

    expect(
      screen.getByText(/Please enter your actual full name rather than an email address/i)
    ).toBeInTheDocument();
  });

  it('validates gallery image file types, size limits, and preserves aspect ratios', () => {
    const validWebp = new File([new Uint8Array(1024)], 'photo.webp', { type: 'image/webp' });
    const badGif = new File([new Uint8Array(1024)], 'anim.gif', { type: 'image/gif' });
    const oversized = new File([new Uint8Array(6 * 1024 * 1024)], 'huge.jpg', {
      type: 'image/jpeg',
    });

    expect(validateGalleryUploadFile(validWebp, 10)).toEqual({ valid: true });
    expect(validateGalleryUploadFile(badGif, 10)).toEqual({
      valid: false,
      errorCode: 'UNSUPPORTED_FILE_TYPE',
    });
    expect(validateGalleryUploadFile(oversized, 5)).toEqual({
      valid: false,
      errorCode: 'FILE_TOO_LARGE',
    });

    const scaled = computeScaledDimensions(3000, 2000, 1500);
    expect(scaled).toEqual({ width: 1500, height: 1000 });
  });

  it('renders homepage GallerySection with featured highlights and dedicated /gallery with published albums only', () => {
    mockBundle = {
      ...buildFallbackBundle(),
      galleryAlbums: [PUBLISHED_ALBUM, EMPTY_OR_DRAFT_ALBUM],
      gallery: SAMPLE_PHOTOS,
    };

    const { unmount } = render(
      <MemoryRouter>
        <GallerySection />
      </MemoryRouter>
    );

    expect(screen.getByText('Moments of Faith, Memories of Devotion')).toBeInTheDocument();
    expect(screen.getByText('Years may pass, but the devotion continues.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /View Full Gallery/i })).toHaveAttribute(
      'href',
      '/gallery'
    );
    unmount();

    render(
      <MemoryRouter initialEntries={['/gallery']}>
        <Routes>
          <Route path="/gallery" element={<GalleryPage />} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Padayatra Memories & Photo Gallery')).toBeInTheDocument();
    expect(screen.getAllByText('2026 Devotional Journey').length).toBeGreaterThan(0);
    // Unpublished draft album must stay completely hidden on /gallery
    expect(screen.queryByText('Unpublished Draft Album')).toBeNull();
  });

  it('renders AdminGalleryTab with album manager, bulk upload zone, and delete confirmation', () => {
    render(
      <MemoryRouter>
        <AdminGalleryTab
          eventId="fallback-2027"
          editionYear={2027}
          albums={[PUBLISHED_ALBUM]}
          gallery={SAMPLE_PHOTOS}
          onRefresh={async () => {}}
        />
      </MemoryRouter>
    );

    expect(screen.getByText('Gallery & Albums Management')).toBeInTheDocument();
    expect(screen.getByText(/Drag & drop JPG, PNG, or WebP/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Preview Public Gallery/i })).toBeInTheDocument();
    expect(screen.getByText('Album Cover')).toBeInTheDocument();
  });

  it('renders PrivacyPolicyPage with retention period and gates unapproved dates in SeoHead JSON-LD', () => {
    mockBundle = {
      ...buildFallbackBundle(),
      settings: {
        ...buildFallbackBundle().settings,
        data_retention_days: 180,
      },
    };

    const { unmount } = render(
      <MemoryRouter initialEntries={['/privacy']}>
        <PrivacyPolicyPage />
      </MemoryRouter>
    );

    expect(screen.getByText('Privacy Policy & Data Governance')).toBeInTheDocument();
    expect(screen.getByText(/180 days after edition completion/i)).toBeInTheDocument();
    unmount();

    const { rerender } = render(
      <MemoryRouter initialEntries={['/']}>
        <SeoHead canonicalPath="/" includeEventStructuredData />
      </MemoryRouter>
    );

    const ldUnconfirmed = JSON.parse(
      document.getElementById('ssnp-event-ld')?.textContent || '{}'
    ) as Record<string, unknown>;
    expect(ldUnconfirmed.startDate).toBeUndefined();
    expect(ldUnconfirmed.isAccessibleForFree).toBe(true);

    mockBundle = {
      ...buildFallbackBundle(),
      event: {
        ...buildFallbackBundle().event,
        date_confirmed: true,
        event_date: '2027-11-13T18:00:00+05:30',
      },
    };
    rerender(
      <MemoryRouter initialEntries={['/']}>
        <SeoHead canonicalPath="/" includeEventStructuredData />
      </MemoryRouter>
    );
    const ldConfirmed = JSON.parse(
      document.getElementById('ssnp-event-ld')?.textContent || '{}'
    ) as Record<string, unknown>;
    expect(ldConfirmed.startDate).toBe('2027-11-13T18:00:00+05:30');
  });

  it('respects section visibility toggles and enforces safe PWA/crawler exclusions without caching PII', () => {
    const hiddenLegacy = {
      ...buildFallbackBundle().settings,
      section_visibility: { legacy: false, gallery: true },
    };
    expect(isSectionVisible(hiddenLegacy, 'legacy')).toBe(false);
    expect(isSectionVisible(hiddenLegacy, 'gallery')).toBe(true);
    expect(isSectionVisible(hiddenLegacy, 'route')).toBe(true);

    const rootDir = resolve(__dirname, '../..');
    for (const file of [
      'public/robots.txt',
      'public/sitemap.xml',
      'public/manifest.webmanifest',
      'public/offline.html',
      'public/sw.js',
    ]) {
      expect(existsSync(resolve(rootDir, file)), `Missing ${file}`).toBe(true);
    }

    const robots = readFileSync(resolve(rootDir, 'public/robots.txt'), 'utf8');
    expect(robots).toContain('Disallow: /admin');
    expect(robots).toContain('Disallow: /volunteer');
    expect(robots).toContain('Sitemap: https://shri-siddhivinayak-navsachi-padayat.vercel.app/sitemap.xml');

    const indexHtml = readFileSync(resolve(rootDir, 'index.html'), 'utf8');
    expect(indexHtml).toContain('https://shri-siddhivinayak-navsachi-padayat.vercel.app/images/og-siddhivinayak-share.jpg');
    expect(indexHtml).toContain('property="og:image:type" content="image/jpeg"');
    expect(existsSync(resolve(rootDir, 'public/images/og-siddhivinayak-share.jpg'))).toBe(true);

    const sw = readFileSync(resolve(rootDir, 'public/sw.js'), 'utf8');
    expect(sw).toContain("url.pathname.startsWith('/admin')");
    expect(sw).toContain("url.pathname.startsWith('/volunteer')");
    expect(sw).toContain("url.pathname.startsWith('/register')");
    expect(sw).toContain("url.pathname.startsWith('/pass')");
  });
});
