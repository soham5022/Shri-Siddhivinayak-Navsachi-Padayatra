# Verification & Test Report — Shri Siddhivinayak Navsachi Padayatra (`v1.0.0-rc.1`)

All automated checks below were executed after final source, schema, PWA, privacy, and documentation updates (`v1.0.0-rc.1`).

## 1. Automated Type Checking & Production Build

- **`npm run lint` (`tsc -b --noEmit`) & `npx tsc --noEmit`:** **PASSED** (`0` errors, exit code `0`).
- **Translation Key Parity Check (`mr.json` vs `en.json`):** **PASSED** (`880` keys in Marathi, `880` keys in English, `0` missing keys in either locale).
- **`npm run build` (`tsc -b && vite build`):** **PASSED** (`12.30s`, `2532` modules transformed):
  - `dist/index.html`: `4.81 kB` (`gzip: 1.52 kB`)
  - `dist/assets/index-DUanTJby.css`: `62.27 kB` (`gzip: 11.87 kB`)
  - `dist/assets/index-DUm3rYId.js`: `487.99 kB` (`gzip: 133.44 kB`)
  - Lazy/vendor chunks:
    - `passPdf-BimCkJMZ.js`: `429.40 kB` (`144.00 kB` gzip)
    - `supabase-vendor-B06Vc3z3.js`: `232.82 kB` (`60.87 kB` gzip)
    - `AdminDashboardPage-BMzz1pjf.js`: `229.07 kB` (`47.49 kB` gzip)
    - `html2canvas.esm-QH1iLAAe.js`: `202.38 kB` (`48.04 kB` gzip)
    - `QrCameraScanner-iOpYJlDP.js`: `136.03 kB` (`49.56 kB` gzip)
    - `motion-vendor-PAFC-CIZ.js`: `125.91 kB` (`41.31 kB` gzip)
    - `AdminRegistrationControlPage-knTTr0Qq.js`: `25.06 kB` (`6.28 kB` gzip)
    - `readiness-BhsJTwLN.js`: `17.83 kB` (`6.23 kB` gzip)
    - `RegistrationFormBody-DgYSyC6I.js`: `15.02 kB` (`4.28 kB` gzip)
    - `VolunteerPortalPage-Bt21RrYt.js`: `13.21 kB` (`3.56 kB` gzip)
    - `DigitalPassCard-kTzEg_1L.js`: `9.49 kB` (`2.87 kB` gzip)
    - `DigitalPassPage-F9pIoXv1.js`: `7.95 kB` (`2.61 kB` gzip)
    - `GalleryPage-Byck_8aI.js`: `7.42 kB` (`2.54 kB` gzip)
    - `RegistrationPage-CLr9Bedz.js`: `6.72 kB` (`2.46 kB` gzip)
    - `AdminTestRegistrationPage-DZQLTN5x.js`: `6.26 kB` (`2.34 kB` gzip)
    - `StaffLoginPage-NfTYNO6a.js`: `4.75 kB` (`1.76 kB` gzip)
    - `PrivacyPolicyPage-4PrncQ1N.js`: `3.99 kB` (`1.39 kB` gzip)

## 2. Vitest Unit & Component Integration Suite (`jsdom`)

- **Command:** `npm test` (`vitest run`) — **PASSED (`10` test files, `51` tests passed, `0` failed, `0` skipped, `20.44s`)**:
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

- **Command:** `npx playwright test` (executed outside sandbox for `http://127.0.0.1:4173` server binding after standard sandbox attempt hit `ERR_CONNECTION_REFUSED`) — **PASSED (`9/9` tests in `33.4s`)**:
  1. `e2e/divine-journey.spec.ts` (`5.1s`): opening doorway, `siddhivinayak-hero.webp` decoding, `28.1 km` reference map expansion, `Shri Anand Kamat`, `+91 8433716465`, live uploaded `supabase.co/storage` gallery photos (`<= 6` tiles), unpublished provisional gates, zero `"Asia/Kolkata"`.
  2. `e2e/divine-journey.spec.ts` (`4.0s`): English 8-link nav toggle, persistence across reload, and zero horizontal overflow at `360px`, `390px`, `430px`, `768px`, `1024px`, `1440px`, and `1920px`.
  3. `e2e/divine-journey.spec.ts` (`4.8s`): dedicated `/gallery` layout rendering the `24` live uploaded photos on desktop & `390px` mobile without overflow.
  4. `e2e/padayatra.spec.ts` (`1.1s`): Marathi default language and Missing Info Policy checks.
  5. `e2e/padayatra.spec.ts` (`3.2s`): `mr <-> en` switching and persistence across reload.
  6. `e2e/padayatra.spec.ts` (`2.7s`): mobile drawer navigation at `390x844`.
  7. `e2e/padayatra.spec.ts` (`3.6s`): `/register` gated as Coming Soon + `/pass` recovery inputs.
  8. `e2e/padayatra.spec.ts` (`3.0s`): unauthenticated redirects from `/admin`, `/admin/settings/registration`, `/admin/testing/registration`, `/volunteer` to `/login`, plus blocked `/register?test=1`.
  9. `e2e/padayatra.spec.ts` (`898ms`): `/privacy` route in Marathi/English at `390px` with zero horizontal overflow.

## 4. Untested / Externally Blocked Scope

- **Live Google Sheets API Writes:** Awaiting Google Service Account secrets + Spreadsheet ID ([GOOGLE_SHEETS_SETUP.md](GOOGLE_SHEETS_SETUP.md)).
- **Physical Mobile Camera & Authenticated Sandbox Dry Run:** Interactive rear-camera QR capture and authenticated Admin `/admin/testing/registration` dry-run await organizer device & credential verification.
