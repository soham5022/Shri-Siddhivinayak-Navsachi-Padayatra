# Verification & Test Report — 21st Edition Transformation

## 1. Automated Type Checking & Production Build

- **Command:** `npm run lint` (`tsc -b --noEmit`) — **PASSED** (`0` TypeScript errors)
- **Command:** `npm run build` (`tsc -b && vite build`) — **PASSED** (`11.28s`, `2519 modules transformed`):
  - Main initial entry chunk (`dist/assets/index-*.js`): `429.63 kB` (`118.12 kB` gzip)
  - CSS bundle: `54.68 kB` (`10.49 kB` gzip)
  - Lazy-loaded route chunks:
    - `DigitalPassPage`: `429.86 kB` (`141.51 kB` gzip)
    - `RegistrationPage`: `14.93 kB` (`4.17 kB` gzip)
    - `StaffLoginPage`: `4.93 kB` (`1.90 kB` gzip)
    - `AdminDashboardPage`: `197.75 kB` (`41.97 kB` gzip)
    - `VolunteerPortalPage`: `150.11 kB` (`52.84 kB` gzip)

## 2. Vitest Unit & Component Integration Tests (`jsdom`)

- **Command:** `npm test` (`vitest run`) — **PASSED (`6` test files, `27` tests passed, `0` failed, `0` skipped, `12.73s`)**:
  - `src/test/validation.test.ts` (**6 passed**): mobile/email normalization, required/optional validation, recovery PIN rules, Aadhaar/PAN sensitive-field rejection, and minor participant (`age < 18`) guardian validation (`GUARDIAN_NAME_REQUIRED`, `GUARDIAN_MOBILE_INVALID`, `GUARDIAN_CONSENT_REQUIRED`).
  - `src/test/qrAndSecurity.test.ts` (**5 passed**): opaque `SSNP1:` QR payload generation with zero PII, URL/raw token extraction, malformed payload rejection, RLS enabled across all 19 tables, composite `(participant_id, event_id)` keys, absence of `service_role` in `src/`, and `005_roles_and_readiness.sql` invariants.
  - `src/test/readiness.test.tsx` (**4 passed**): Event Readiness evaluation, `AdminReadinessTab` checklist UI, `AdminEditionsTab` open-registration lock and Super Admin restriction.
  - `src/test/permissionsAndOperations.test.tsx` (**3 passed**): `volunteer` denied `/admin` & allowed `/volunteer`, `event_admin` vs `super_admin` route boundaries, volunteer QR check-in and duplicate check-in rejection.
  - `src/test/editionAndPdfExport.test.tsx` (**4 passed**): annual clone SQL excludes participant PII & resets status, mobile navigation drawer accessibility, ceremonial Digital Pass Card rendering (`Test Devotee`, `SSNP-2027-X9K2M4`), Admin Participants search filtering.
  - `src/test/bilingualAndPolicy.test.tsx` (**5 passed**): Marathi (`mr`) default language, smooth `mr <-> en` switching, Missing Information Policy gating, and 21st Edition Hero/Legacy/Founder/`+91 8433716465`/Poster/`+91 8976571622` policy checks.

## 3. Playwright Browser End-to-End Tests (`Chromium` against `vite preview`)

- **Command:** `npx playwright test` (against `http://127.0.0.1:4173` serving built `dist/`) — **PASSED (`7/7` tests in `30.8s`)**:
  1. `e2e/divine-journey.spec.ts`: `renders opening doorway once per session, 21st Edition hero & legacy, founder spotlight, and gates unapproved details` — verified `॥ श्री गणेशाय नमः ॥` doorway appearance & auto-dismiss, promo tagline, `२१ वर्षांची अखंड भक्तीपरंपरा`, `श्री. आनंद कामत`, `tel:+918433716465`, hidden `#countdown`, `#gallery`, and `+91 8976571622`, unpublished Poster notice, and footer values.
  2. `e2e/divine-journey.spec.ts`: `switches cleanly to English 8-link navigation, persists across reload, and checks mobile viewport` — verified `en` switch, `NAVI MUMBAI'S BIGGEST PADYATRA UTSAV`, `21 Years. One Faith. One Divine Journey.`, 8-item nav links, reload persistence, and `390x844` zero horizontal overflow.
  3. `e2e/padayatra.spec.ts`: `renders Marathi by default with Missing Info Policy safeguards`.
  4. `e2e/padayatra.spec.ts`: `switches between Marathi and English and persists across reload`.
  5. `e2e/padayatra.spec.ts`: `supports mobile responsive layout and navigation drawer without horizontal overflow`.
  6. `e2e/padayatra.spec.ts`: `keeps /register gated when registration is coming_soon and renders /pass recovery form`.
  7. `e2e/padayatra.spec.ts`: `redirects unauthenticated visitors away from /admin and /volunteer to /login`.

## 4. Live Supabase Backend State & Security Checks (`vrxxuncjzqnoeiknqwpf`)

1. **Migrations Applied:** `001` through `006_divine_journey_21st_edition.sql` applied cleanly.
2. **Supabase Security Advisors (`get_advisors`):** `0` security lints (`lints: []`).
3. **Edge Functions Status (`list_edge_functions`):** `register-participant` (v2), `recover-pass` (v2), `volunteer-scan` (v2), and `admin-manage-users` (v2) all `ACTIVE`.
4. **Live `padayatra-2027` Configuration & Gating Probe:**
   - Verified DB row: `edition_number = 21`, `timezone = 'Asia/Kolkata'`, `date_confirmed = false`, `event_date = '2027-11-13 12:30:00+00'`, `registration_status = 'coming_soon'`, `participant_count = 0`, `field_count = 5` (Google Form fields), `schedule_count = 3` (without per-activity times), `route_stop_count = 2`.
   - Direct HTTP POST to `/functions/v1/register-participant` returned `403 {"errorCode":"REGISTRATION_CLOSED","status":"coming_soon"}`.
   - Anonymous REST query `/rest/v1/participants?select=id` returned `0` rows (`RLS enforced`).

## 5. Untested Paths & Manual Organizer Verifications Needed

- **Live `register-participant` v2 Minor Guardian Submission & `recover-pass` v2:** Prior end-to-end live test completed before migration `006` (on v1 Edge Functions); post-`006` validation/persistence changes are covered by unit tests, TypeScript checks, and live deployment (`ACTIVE` v2), and should be exercised once by an Administrator during an internal dry-run edition before opening public registration.
- **Physical Mobile Rear Camera Stream & Authenticated `/admin` Upload Flow:** Live smartphone camera scanning and Storage media uploads require an interactive manual dry-run after creating the initial `super_admin` user.
