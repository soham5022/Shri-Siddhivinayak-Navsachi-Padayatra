# Verification & Test Report — Shri Siddhivinayak Navsachi Padayatra (`v1.0.0-rc.1`)

All automated checks below were executed after final source, schema, PWA, privacy, and documentation updates (`v1.0.0-rc.1`).

## 1. Automated Type Checking & Production Build

- **`npm run lint` (`tsc -b --noEmit`) & `npx tsc --noEmit`:** **PASSED** (`0` errors, exit code `0`).
- **Translation Key Parity Check (`mr.json` vs `en.json`):** **PASSED** (`880` keys in Marathi, `880` keys in English, `0` missing keys in either locale).
- **`npm run build` (`tsc -b && vite build`):** **PASSED** (`2532` modules transformed):
  - `dist/index.html`: `5.37 kB` (`gzip: 1.61 kB`)
  - Main client bundle (`dist/assets/index-*.js`): `487.87 kB` (`gzip: 133.42 kB`)
  - Code-split lazy route & heavy vendor chunks (`passPdf`, `supabase-vendor`, `AdminDashboardPage`, `html2canvas`, `QrCameraScanner`, `motion-vendor`, `AdminRegistrationControlPage`, `RegistrationFormBody`, `VolunteerPortalPage`, `DigitalPassPage`, `GalleryPage`, `RegistrationPage`, `AdminTestRegistrationPage`, `StaffLoginPage`, `PrivacyPolicyPage`).

## 2. Vitest Unit & Component Integration Suite (`jsdom`)

- **Command:** `npm test` (`vitest run`) — **PASSED (`10` test files, `51` tests passed, `0` failed, `0` skipped)**:
  - `src/test/validation.test.ts` (**7 passed**): mobile/email normalization, field requiredness, recovery PIN checks, Aadhaar/PAN blocking, minor guardian checks, and radio Gender schema checks.
  - `src/test/qrAndSecurity.test.ts` (**5 passed**): opaque `SSNP1:` payload formatting without PII, token parsing, malformed payload rejection, RLS assertions, and zero `service_role` in `src/`.
  - `src/test/authSessionStability.test.tsx` (**1 passed**): `AuthProvider` -> `StaffLoginPage` -> `ProtectedRoute` transition with single initial session lookup and non-destructive `TOKEN_REFRESHED` refreshes.
  - `src/test/googleSheetsSync.test.tsx` (**7 passed**): formula-injection neutralization, text phone formatting, IST formatting, retry backoff, PII redaction, outbox UI, and zero exposed secrets.
  - `src/test/readiness.test.tsx` (**4 passed**): Event Readiness evaluation, UI gating, open-registration lock, and Super Admin enforcement.
  - `src/test/permissionsAndOperations.test.tsx` (**3 passed**): role boundaries (`volunteer`, `event_admin`, `super_admin`) and QR check-in + duplicate rejection.
  - `src/test/editionAndPdfExport.test.tsx` (**4 passed**): annual clone isolation, mobile drawer accessibility, Digital Pass card checks, and Admin search filtering.
  - `src/test/registrationSandbox.test.tsx` (**5 passed**): `TEST`/`CLOSED` public gating, watermarked test PDF/card rendering, `CLEAR TEST DATA` confirmation guard, live pass rejection in test scanner, and 14-check Testing Centre initial states.
  - `src/test/finalRefinementAndGallery.test.tsx` (**10 passed**): clean Marathi/English date formatting without `"Asia/Kolkata"`, unobstructed `siddhivinayak-hero.webp` hero check, neutral provisional eyebrow guard, 7-field pass card, autofill + `INVALID_FULL_NAME` rejection, image optimizer scaling/validation, published/unpublished gallery filtering, `AdminGalleryTab`, `/privacy` retention notice + `SeoHead` unconfirmed `startDate` JSON-LD gating, and `isSectionVisible` + PWA/robots exclusion checks (`sw.js` omits `/admin`, `/volunteer`, `/register`, `/pass`).
  - `src/test/bilingualAndPolicy.test.tsx` (**5 passed**): Marathi default language, toggle persistence, Missing Information Policy gating, `28.1 km` reference route, founder portrait, and contact gating.

## 3. Playwright Browser End-to-End Tests (`Chromium` against `vite preview`)

- **Command:** `npx playwright test` (executed outside sandbox for `http://127.0.0.1:4173` server binding after standard sandbox attempt hit `ERR_CONNECTION_REFUSED`) — **PASSED (`9/9` tests in `33.1s`)**:
  1. `e2e/divine-journey.spec.ts` (`6.3s`): opening doorway, `siddhivinayak-hero.webp` decoding, `28.1 km` reference map expansion, `Shri Anand Kamat`, `+91 8433716465`, live uploaded `supabase.co/storage` gallery photos (`<= 6` tiles), unpublished provisional gates, zero `"Asia/Kolkata"`.
  2. `e2e/divine-journey.spec.ts` (`5.3s`): English 8-link nav toggle, persistence across reload, and zero horizontal overflow at `360px`, `390px`, `430px`, `768px`, `1024px`, `1440px`, and `1920px`.
  3. `e2e/divine-journey.spec.ts` (`4.2s`): dedicated `/gallery` layout rendering the `24` live uploaded photos on desktop & `390px` mobile without overflow.
  4. `e2e/padayatra.spec.ts` (`1.0s`): Marathi default language and Missing Info Policy checks.
  5. `e2e/padayatra.spec.ts` (`3.6s`): `mr <-> en` switching and persistence across reload.
  6. `e2e/padayatra.spec.ts` (`2.0s`): mobile drawer navigation at `390x844`.
  7. `e2e/padayatra.spec.ts` (`2.0s`): `/register` gated as Coming Soon + `/pass` recovery inputs.
  8. `e2e/padayatra.spec.ts` (`2.1s`): unauthenticated redirects from `/admin`, `/admin/settings/registration`, `/admin/testing/registration`, `/volunteer` to `/login`, plus blocked `/register?test=1`.
  9. `e2e/padayatra.spec.ts` (`1.2s`): `/privacy` route in Marathi/English at `390px` with zero horizontal overflow.

## 4. Live Vercel Deployment & Supabase Backend Audit (`https://shri-siddhivinayak-navsachi-padayat.vercel.app/`)

- **Frontend Hosting & Routes:** `HTTP 200` on `/`, `/robots.txt`, `/sitemap.xml`, `/manifest.webmanifest`, `/favicon.svg`, `/offline.html`, and `/images/siddhivinayak-hero.webp`; `0` console errors, `0` uncaught page errors, `0` failed requests; zero horizontal overflow across `360px`–`1920px`; mobile drawer navigation verified; Marathi default + English reload persistence verified; `/admin`, `/volunteer`, and `/admin/settings/registration` redirect unauthenticated visitors to `/login`.
- **Supabase RLS & Edge Functions (`vrxxuncjzqnoeiknqwpf`):** Anon REST queries on `participants`, `participant_responses`, `digital_passes`, `attendance`, `distributions`, `sheet_sync_jobs`, `audit_logs`, `user_roles`, and `profiles` return `[]` (`HTTP 200`, `0` leaked rows); public `register-participant` returns `403 REGISTRATION_CLOSED`; sandbox/admin/scanner/sync endpoints reject unauthenticated calls (`401 UNAUTHORIZED` / `401 VERIFICATION_FAILED`); private bucket `padayatra-gallery-private` denies direct public bucket reads (`400 Bucket not found`), while published gallery image URLs return `200`.
- **Blocking Finding on Live Vercel Instance:** `SUPABASE_REQUESTS_COUNT = 0` and `/login` renders `auth.notConfigured` because `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are not yet set in Vercel Project Settings (leaving Vercel in static fallback mode without live DB date `2027-02-13` or the `24` live gallery photos).

## 5. Untested / Externally Blocked Scope

- **Vercel Production Env Vars:** Live staff auth, DB event config (`2027-02-13`), and gallery fetch on `shri-siddhivinayak-navsachi-padayat.vercel.app` await adding `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and `VITE_PUBLIC_SITE_URL` in Vercel + redeploying.
- **Live Google Sheets API Writes:** Awaiting Google Service Account secrets + Spreadsheet ID ([GOOGLE_SHEETS_SETUP.md](GOOGLE_SHEETS_SETUP.md)).
- **Physical Mobile Camera & Authenticated Sandbox Dry Run:** Interactive rear-camera QR capture and authenticated Admin `/admin/testing/registration` dry-run await organizer device & credential verification.
