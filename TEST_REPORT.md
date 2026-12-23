# Verification & Test Report

## 1. Automated Type Checking & Production Build

- **Command:** `npm run lint` (`tsc -b --noEmit`) — **PASSED** (`0` TypeScript errors)
- **Command:** `npm run build` (`tsc -b && vite build`) — **PASSED** (`11.69s`, `2513 modules transformed`, zero chunk warnings):
  - Main initial entry chunk (`dist/assets/index-*.js`): `387.36 kB` (`108.49 kB` gzip)
  - CSS bundle: `50.45 kB` (`9.73 kB` gzip)
  - Lazy-loaded route chunks:
    - `DigitalPassPage`: `44.91 kB` (`15.85 kB` gzip; `jspdf.es.min` `384.44 kB` split dynamically on PDF click)
    - `RegistrationPage`: `11.22 kB` (`3.34 kB` gzip)
    - `StaffLoginPage`: `4.93 kB` (`1.89 kB` gzip)
    - `AdminDashboardPage`: `120.59 kB` (`23.37 kB` gzip; `browser` XLSX writer `63.61 kB` split dynamically on Excel export)
    - `VolunteerPortalPage`: `150.08 kB` (`52.83 kB` gzip)
  - Split vendor chunks: `react-vendor` (`43.55 kB`), `supabase-vendor` (`232.82 kB`), `motion-vendor` (`130.03 kB`), `i18n-vendor` (`57.86 kB`).

## 2. Vitest Unit & Component Integration Tests (`jsdom`)

- **Command:** `npm test` (`vitest run`) — **PASSED (`6` test files, `25` tests passed, `0` failed, `0` skipped, `12.91s`)**:
  - `src/test/validation.test.ts` (**5 passed**): mobile/email normalization, required/optional validation, recovery PIN rules, Aadhaar/PAN sensitive-field rejection.
  - `src/test/qrAndSecurity.test.ts` (**5 passed**): opaque `SSNP1:` QR payload generation with zero PII, URL/raw token extraction, malformed payload rejection, RLS enabled across all 19 tables, composite `(participant_id, event_id)` keys, absence of `service_role` in `src/`, and `005_roles_and_readiness.sql` invariants (`super_admin`, `event_admin`, `volunteer`, `trg_enforce_event_readiness`).
  - `src/test/readiness.test.tsx` (**4 passed**): Event Readiness evaluation (incomplete vs complete essential gates), `AdminReadinessTab` checklist UI, `AdminEditionsTab` open-registration lock and Super Admin restriction.
  - `src/test/permissionsAndOperations.test.tsx` (**3 passed**): `volunteer` denied `/admin` & allowed `/volunteer`, `event_admin` allowed `/admin` & denied `super_admin`-only route, unauthenticated/inactive staff blocks, volunteer QR verification, single check-in, and duplicate check-in rejection.
  - `src/test/editionAndPdfExport.test.tsx` (**4 passed**): annual clone SQL excludes participant PII & resets status, mobile navigation drawer accessibility, Digital Pass Card rendering (`Test Devotee`, `SSNP-2027-X9K2M4`), Admin Participants search filtering.
  - `src/test/bilingualAndPolicy.test.tsx` (**4 passed**): Marathi (`mr`) default language, smooth `mr <-> en` switching, Missing Information Policy (no countdown/fake gallery when unconfirmed).

## 3. Playwright Browser End-to-End Tests (`Chrome` against `vite preview`)

- **Command:** `npx playwright test` (against `http://127.0.0.1:4173` serving built `dist/`) — **PASSED (`5/5` tests in `11.9s`)**:
  1. `renders Marathi by default with Missing Info Policy safeguards` — verified `<html lang="mr">`, hero heading in Devanagari, hidden countdown (`#countdown` count `0`), coming-soon registration CTA, hidden `#gallery`.
  2. `switches between Marathi and English and persists across reload` — toggled `EN`, confirmed heading and `Registration Opening Soon`, reloaded page confirming `localStorage` persistence of `en`, toggled back to `मराठी`.
  3. `supports mobile responsive layout and navigation drawer without horizontal overflow` — `390x844` viewport (`scrollWidth <= innerWidth`), opened `#mobile-navigation-drawer`.
  4. `keeps /register gated when registration is coming_soon and renders /pass recovery form` — confirmed `/register` blocks form inputs and shows coming-soon message; verified `/pass` recovery tabs and mobile input.
  5. `redirects unauthenticated visitors away from /admin and /volunteer to /login` — verified direct `/admin` and `/volunteer` visits redirect to `/login`.

## 4. Live Supabase Backend Verification (`vrxxuncjzqnoeiknqwpf`)

Executed against the live deployed PostgreSQL instance, Auth, RLS, and Edge Functions using an **isolated temporary fixture edition (`padayatra-test-2099`)** and temporary test users (subsequently 100% deleted):

1. **Supabase Security Advisors (`get_advisors`):** `0` security lints (`lints: []`) verified after migration `005`.
2. **PostgreSQL Readiness Trigger (`trg_enforce_event_readiness`):** Attempted opening `padayatra-test-2099` before prerequisites completed -> rejected with `READINESS_INCOMPLETE`; succeeded only after completion.
3. **Production Safeguard:** Verified live `padayatra-2027` returned `403 REGISTRATION_CLOSED` on `register-participant`.
4. **Live Registration & Duplicate Prevention:** Registered test devotee (`201 Created`, code `SSNP-TEST-U8R7RP`, opaque `SSNP1:<64 hex>` payload); duplicate registration blocked with `409 DUPLICATE_REGISTRATION`.
5. **Pass Recovery & Token Rotation:** Verified `recover-pass` accepted valid PIN (`200`), rotated the active QR token, rejected wrong PIN (`401`), and caused `volunteer-scan` to reject the stale pre-recovery QR token (`404 PASS_NOT_FOUND`).
6. **Volunteer QR Check-In, Duplicate Prevention & Data Minimization:** Verified fresh QR pass with Volunteer JWT (`200`, zero phone/email/emergency contact in response), blocked cross-edition check against `padayatra-2027` (`409 WRONG_EDITION_PASS`), recorded atomic check-in (`200`), blocked duplicate check-in (`409 ALREADY_CHECKED_IN`), recorded badge distribution (`200`), and blocked duplicate badge (`409 ALREADY_DISTRIBUTED`).
7. **Live RBAC & RLS Enforcement:** Verified Volunteer JWT denied `admin-manage-users` (`403`) and received `[]` from direct `/rest/v1/participants`; verified `super_admin` created `event_admin`; verified `event_admin` blocked from creating another `event_admin` (`403`) while permitted to create `volunteer`.
8. **Post-Test Cleanup Verification:** Deleted `padayatra-test-2099`, test participants, audit logs, rate limits, and temporary auth users. Confirmed live database state: `events: ["padayatra-2027:coming_soon:false"]`, `participants: 0`, `digital_passes: 0`, `attendance: 0`, `distributions: 0`, `users: 0`.

## 5. Untested Items & External Blockers

- **Physical Mobile Rear Camera Stream:** Live camera capture (`facingMode: { ideal: 'environment' }`, `BarcodeDetector` / `jsQR`) was code-reviewed and compiled, not exercised on physical smartphone camera hardware inside headless CI.
- **Interactive Browser Session Inside Authenticated `/admin` & PDF Save Dialog:** While backend APIs, RLS, route redirects, and React Admin tab components were verified individually, end-to-end authenticated Playwright browser driving of `/admin` waits on provisioning an initial production `super_admin` account.
- **SMTP Email Delivery / Password Reset Flows:** No external SMTP provider is configured beyond default Supabase Auth; staff accounts are provisioned by administrators without email verification dependency.
