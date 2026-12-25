# Verification & Test Report — Shri Siddhivinayak Navsachi Padayatra (`v1.0.0-rc.1`)

All automated checks below were executed after final source, schema, PWA, privacy, and documentation updates (`v1.0.0-rc.1`).

## 1. Automated Type Checking & Production Build

- **`npm run lint` (`tsc -b --noEmit`) & `npx tsc --noEmit`:** **PASSED** (`0` errors, exit code `0`).
- **Translation Key Parity Check (`mr.json` vs `en.json`):** **PASSED** (`898` keys in Marathi, `898` keys in English, `0` missing keys in either locale).
- **`npm run build` (`tsc -b && vite build`):** **PASSED** (`2477` modules transformed, QR scanner/generator dependencies omitted):
  - `dist/index.html`: `5.37 kB` (`gzip: 1.61 kB`)
  - Main client bundle (`dist/assets/index-*.js`): `491.88 kB` (`gzip: 134.11 kB`)
  - Code-split lazy route & heavy vendor chunks (`passPdf`, `supabase-vendor`, `AdminDashboardPage`, `html2canvas`, `motion-vendor`, `AdminRegistrationControlPage`, `RegistrationFormBody`, `DigitalPassPage`, `GalleryPage`, `RegistrationPage`, `AdminTestRegistrationPage`, `StaffLoginPage`, `PrivacyPolicyPage`).

## 2. Vitest Unit & Component Integration Suite (`jsdom`)

- **Command:** `npm test` (`vitest run`) — **PASSED (`10` test files, `51` tests passed, `0` failed, `0` skipped)**:
  - `src/test/validation.test.ts` (**7 passed**): mobile/email normalization, field requiredness, recovery PIN checks, Aadhaar/PAN blocking, minor guardian checks, and radio Gender schema checks.
  - `src/test/qrAndSecurity.test.ts` (**3 passed**): RLS assertions on all 19 tables, disabled `volunteer-scan` (`410 QR_OPERATIONS_DISABLED`), zero QR dependencies (`qrcode`/`jsqr`) and zero `service_role` in `src/`.
  - `src/test/authSessionStability.test.tsx` (**1 passed**): `AuthProvider` -> `StaffLoginPage` -> `ProtectedRoute` transition with single initial session lookup and non-destructive `TOKEN_REFRESHED` refreshes.
  - `src/test/googleSheetsSync.test.tsx` (**7 passed**): formula-injection neutralization, text phone formatting, IST formatting, retry backoff, PII redaction, outbox UI, and zero exposed secrets.
  - `src/test/readiness.test.tsx` (**4 passed**): 9-check Event Readiness evaluation (excluding QR checks), UI gating, open-registration lock, and Super Admin enforcement.
  - `src/test/permissionsAndOperations.test.tsx` (**3 passed**): role boundaries (`volunteer`, `event_admin`, `super_admin`) and manual physical badge distribution checkbox toggling without QR.
  - `src/test/editionAndPdfExport.test.tsx` (**5 passed**): annual clone isolation, mobile drawer accessibility, Optional Pass Card (no QR, Marathi not-compulsory notice), alphabetical A4 Badge Distribution Register filtering (PII excluded), and paginated A4 canvas headers & page numbers.
  - `src/test/registrationSandbox.test.tsx` (**6 passed**): `TEST`/`CLOSED` public gating, Registration Success view (`name`, `ID`, optional PDF button, `Return to Homepage`), watermarked test PDF/card rendering without QR, `CLEAR TEST DATA` confirmation guard, and 9-check Testing Centre initial/blocked states.
  - `src/test/finalRefinementAndGallery.test.tsx` (**10 passed**): clean Marathi/English date formatting without `"Asia/Kolkata"`, unobstructed `siddhivinayak-hero.webp` hero check, neutral provisional eyebrow guard, QR-free Optional Pass card with Registration Date & not-compulsory notice, autofill + `INVALID_FULL_NAME` rejection, image optimizer scaling/validation, published/unpublished gallery filtering, `AdminGalleryTab`, `/privacy` retention notice + `SeoHead` unconfirmed `startDate` JSON-LD gating, and `isSectionVisible` + PWA/robots exclusion checks (`sw.js` omits `/admin`, `/volunteer`, `/register`, `/pass`).
  - `src/test/bilingualAndPolicy.test.tsx` (**5 passed**): Marathi default language, toggle persistence, Missing Information Policy gating, `28.1 km` reference route, founder portrait, and contact gating.

## 3. Playwright Browser End-to-End Tests (`Chromium` against `vite preview`)

- **Command:** `npx playwright test` (executed outside sandbox for `http://127.0.0.1:4173` server binding) — **PASSED (`9/9` tests)**:
  1. `e2e/divine-journey.spec.ts`: opening doorway, `siddhivinayak-hero.webp` decoding, `28.1 km` reference map expansion, `Shri Anand Kamat`, `+91 8433716465`, gallery checks, unpublished provisional gates, zero `"Asia/Kolkata"`.
  2. `e2e/divine-journey.spec.ts`: English 8-link nav toggle, persistence across reload, and zero horizontal overflow at `360px`, `390px`, `430px`, `768px`, `1024px`, `1440px`, and `1920px`.
  3. `e2e/divine-journey.spec.ts`: dedicated `/gallery` layout rendering cleanly on desktop & `390px` mobile without overflow.
  4. `e2e/padayatra.spec.ts`: Marathi default language and Missing Info Policy checks.
  5. `e2e/padayatra.spec.ts`: `mr <-> en` switching and persistence across reload.
  6. `e2e/padayatra.spec.ts`: mobile drawer navigation at `390x844`.
  7. `e2e/padayatra.spec.ts`: `/register` gated as Coming Soon + `/pass` recovery inputs.
  8. `e2e/padayatra.spec.ts`: unauthenticated redirects from `/admin` & sandbox routes to `/login`, blocked `/register?test=1`, and retired `/volunteer` safely redirecting to `/`.
  9. `e2e/padayatra.spec.ts`: `/privacy` route in Marathi/English at `390px` with zero horizontal overflow.

## 4. Live Supabase Edge Functions & Google Sheets Verification (`vrxxuncjzqnoeiknqwpf`)

- **Deployed Edge Functions Verified Live:**
  - `volunteer-scan` (`v6`): returns `410 {"errorCode":"QR_OPERATIONS_DISABLED",...}` (safely disabled without destructive DB deletions).
  - `register-participant` (`v8`): returns `403 {"errorCode":"REGISTRATION_CLOSED",...}` cleanly; public registration remains blocked.
  - `recover-pass` (`v6`): returns `401 {"errorCode":"VERIFICATION_FAILED"}` cleanly on unverified probe; returns registration timestamp (`issuedAt = participant.created_at`) without QR payload on verified match.
- **Google Sheets Sandbox Sync Observed in DB:** `sheet_sync_jobs` confirms `4` `test` jobs in `sync_status = 'synced'` (`last_error = null`) against configured `gsheet_test_spreadsheet_id` while leaving live `gsheet_last_sync_at` untouched.

## 5. Untested / Externally Blocked Scope

- **Vercel Production Env Vars:** Verify `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and `VITE_PUBLIC_SITE_URL` in Vercel Project Settings (`shri-siddhivinayak-navsachi-padayat.vercel.app`) so live site fetches the DB edition state and gallery dynamically.
- **Authenticated Admin Live Session Browser Run:** Client-side real-device print dialog inspection for the A4 Badge Distribution list and authenticated sandbox `LIVE` dry run upon organizer sign-off.
