# Verification & Test Report — The Divine Experience (21st Edition)

## 1. Automated Type Checking & Production Build

- **Command:** `npm run lint` (`tsc -b --noEmit`) — **PASSED** (`0` TypeScript errors)
- **Command:** `npm run build` (`tsc -b && vite build`) — **PASSED** (`11.65s`, `2521 modules transformed`):
  - Main initial entry chunk (`dist/assets/index-*.js`): `442.99 kB` (`121.39 kB` gzip)
  - CSS bundle: `60.38 kB` (`11.39 kB` gzip)
  - Lazy-loaded route chunks:
    - `DigitalPassPage`: `433.10 kB` (`142.18 kB` gzip)
    - `RegistrationPage`: `15.65 kB` (`4.29 kB` gzip)
    - `StaffLoginPage`: `4.93 kB` (`1.90 kB` gzip)
    - `AdminDashboardPage`: `211.99 kB` (`44.14 kB` gzip)
    - `VolunteerPortalPage`: `150.11 kB` (`52.85 kB` gzip)

## 2. Vitest Unit & Component Integration Tests (`jsdom`)

- **Command:** `npm test` (`vitest run`) — **PASSED (`6` test files, `29` tests passed, `0` failed, `0` skipped, `13.96s`)**:
  - `src/test/validation.test.ts` (**6 passed**): normalization, required/optional validation, recovery PIN rules, Aadhaar/PAN rejection, and minor participant (`age < 18`) guardian validation.
  - `src/test/qrAndSecurity.test.ts` (**5 passed**): opaque `SSNP1:` QR payload generation with zero PII, malformed payload rejection, RLS across 19 tables, composite keys, zero `service_role` in `src/`, and `005` readiness SQL invariants.
  - `src/test/readiness.test.tsx` (**4 passed**): Event Readiness evaluation, `AdminReadinessTab` checklist UI, `AdminEditionsTab` open-registration lock and Super Admin restriction.
  - `src/test/permissionsAndOperations.test.tsx` (**3 passed**): RBAC routing boundaries (`volunteer`, `event_admin`, `super_admin`), volunteer QR verification, single check-in, and duplicate check-in rejection.
  - `src/test/editionAndPdfExport.test.tsx` (**4 passed**): annual clone SQL excludes PII, accessible mobile navigation drawer toggle, Digital Pass Card rendering (`Test Devotee`, `SSNP-2027-X9K2M4`), Admin Participants search filter.
  - `src/test/bilingualAndPolicy.test.tsx` (**7 passed**): Marathi (`mr`) default, `mr <-> en` switching, Missing Information Policy gating, 21st Edition hero/legacy/founder/`+91 8433716465`/poster/secondary-phone gating, bilingual **Registration Success reveal screen** (`आपली नोंदणी यशस्वी झाली आहे!` / `Your Divine Journey Begins Here.` with public-only event invitation sharing), and **`AdminAppearanceTab` Website Appearance** controls.

## 3. Playwright Multi-Viewport Audit & Browser E2E Tests (`Chromium` against `vite preview`)

- **Command:** `npx playwright test` (against `http://127.0.0.1:4173` serving built `dist/`) — **PASSED (`8/8` tests in `29.9s`)**:
  1. `e2e/divine-journey.spec.ts`: `renders opening doorway once per session, 21st Edition hero & legacy, founder spotlight, and gates unapproved details`
  2. `e2e/divine-journey.spec.ts`: `switches cleanly to English 8-link navigation, persists across reload, and checks creative concept copy`
  3. `e2e/divine-journey.spec.ts`: `passes responsive layout audit with zero horizontal overflow across all 7 target viewports and captures screenshots` — verified zero horizontal overflow (`scrollWidth <= innerWidth + 1`) and clean hero image decode at **`360px`, `390px`, `430px`, `768px`, `1024px`, `1440px`, and `1920px`**!
  4. `e2e/padayatra.spec.ts`: `renders Marathi by default with Missing Info Policy safeguards`
  5. `e2e/padayatra.spec.ts`: `switches between Marathi and English and persists across reload`
  6. `e2e/padayatra.spec.ts`: `supports mobile responsive layout and navigation drawer without horizontal overflow`
  7. `e2e/padayatra.spec.ts`: `keeps /register gated when registration is coming_soon and renders /pass recovery form`
  8. `e2e/padayatra.spec.ts`: `redirects unauthenticated visitors away from /admin and /volunteer to /login`

## 4. Live Supabase Backend State (`vrxxuncjzqnoeiknqwpf`)

1. **Migrations Applied:** `001` through `007_website_appearance_controls.sql` applied cleanly (`hero_focal_point` updated to `'right'` on `padayatra-2027`).
2. **Supabase Security Advisors (`get_advisors`):** `0` security lints (`lints: []`).
3. **Edge Functions Status:** `register-participant` (v2), `recover-pass` (v2), `volunteer-scan` (v2), and `admin-manage-users` (v2) all `ACTIVE`.
4. **Production Safeguards:** Direct HTTP POST to `register-participant` on `padayatra-2027` returned `403 {"errorCode":"REGISTRATION_CLOSED","status":"coming_soon"}` and anonymous REST read on `/rest/v1/participants?select=id` returned `0` rows.

## 5. Unmeasured Metrics & Manual Verification Notes

- **Lighthouse Audit Score:** Bundle optimization (manual vendor chunks, lazy route splitting, image preloading, lazy loading on secondary imagery) was implemented and measured via Vite build output; formal Chrome Lighthouse CLI scoring (`Performance/Accessibility/SEO > 90`) was not separately executed and therefore no numeric Lighthouse score is claimed here.
- **Physical Device Camera & Live Minor Submission Dry-Run:** Smartphone camera capture and end-to-end live submission/recovery against v2 Edge Functions remain to be exercised during the organizer's internal dry-run once `super_admin` is provisioned.
