# Implementation Status & Audit Matrix

Classification legend:
- **Fully implemented and tested**: Implemented end-to-end and verified with automated tests and/or live Supabase integration checks.
- **Implemented but untested**: Implemented cleanly in code/DB; awaiting specific real hardware or manual interactive session verification.
- **Blocked by external configuration**: Implemented cleanly, waiting for the organizer to create initial production staff accounts or supply secrets/DNS.
- **Awaiting official event information**: Intentionally hidden or set to coming-soon under the Missing Information Policy until the organizer confirms official details.

| Area / Feature | Classification | Evidence / Notes |
| --- | --- | --- |
| Bilingual Public Website (`/`), Marathi default (`mr`) + `en` switch & persistence | **Fully implemented and tested** | Vitest `bilingualAndPolicy.test.tsx`, Playwright E2E (`mr` default, `en` switch + reload persistence) |
| Missing Information Policy (hidden gallery, gated registration, no countdown without confirmed date) | **Fully implemented and tested** | Verified via fallback + live DB `padayatra-2027` (`date_confirmed=false`, `registration_status='coming_soon'`), Playwright E2E |
| Mobile-first Navigation & Responsive Layout | **Fully implemented and tested** | Vitest `Navbar` drawer test + Playwright `390x844` zero horizontal overflow check |
| Database Schema (19 tables), Composite FKs & Indexes (`001`–`005`) | **Fully implemented and tested** | Applied cleanly to live Supabase `vrxxuncjzqnoeiknqwpf`, checked by Supabase Security Advisors (`0` lints) |
| Individual Registration (`register-participant`), Validation & Duplicate Prevention | **Fully implemented and tested** | Server + client validation tests + live Edge Function test (`201 Created`, `409 DUPLICATE_REGISTRATION`, Aadhaar block) |
| Cryptographic QR Pass (`SSNP1:<64 hex>` zero PII) & PIN Recovery with Token Rotation | **Fully implemented and tested** | `qrAndSecurity.test.ts` + live `recover-pass` & `volunteer-scan` verification proving pre-recovery QR invalidation |
| Downloadable A5 Bilingual PDF Pass (`jspdf` dynamic import) & Print Layout | **Implemented and unit-tested** | `DigitalPassCard` + Canvas renderer + Vitest control render + dynamic Vite chunk verified (`DigitalPassPage` `44.91 kB`); real browser download save dialog manual-verify only |
| Volunteer Portal QR Manual Lookup, Verify, Attendance Check-In & Badge/Coupon Distribution | **Fully implemented and tested** | Vitest `permissionsAndOperations.test.tsx` + live `volunteer-scan` (`checkin`, `409 ALREADY_CHECKED_IN`, `distribute_badge`, `409 ALREADY_DISTRIBUTED`, `WRONG_EDITION_PASS`) |
| Volunteer Live Rear Camera (`getUserMedia` + `BarcodeDetector` / `jsQR`) | **Implemented but untested** | Rear camera selection (`facingMode: { ideal: 'environment' }`), `NotAllowedError` handling, and scan busy-lock implemented; requires physical phone camera test |
| RBAC (`super_admin`, `event_admin`, `volunteer`) & Route/API Guards | **Fully implemented and tested** | Enforced in DB RLS (`002`, `004`, `005`), Edge Functions (`admin-manage-users`, `volunteer-scan`), `ProtectedRoute`, Playwright `/admin` & `/volunteer` redirect tests, and live JWT checks |
| Admin Dashboard (`/admin`): Bilingual UI, Overview, Participants, CSV/Excel Export, Settings, Form Builder, Route/Schedule, Announcements, Media/Committee, Staff, Audit Logs | **Fully implemented and unit-tested** | All 12 Admin modules bilingual (`mr`/`en`), compiled cleanly (`tsc -b`), bundle chunked; interactive Admin browser session awaits initial production `super_admin` bootstrap |
| Event Readiness Checklist (`AdminReadinessTab`) & DB Open-Registration Guard (`trg_enforce_event_readiness`) | **Fully implemented and tested** | Vitest `readiness.test.tsx` + live SQL test confirming `READINESS_INCOMPLETE` exception blocks opening before essential items complete |
| Production `super_admin` Bootstrap & First Volunteer Accounts | **Blocked by external configuration** | Zero accounts exist in production `auth.users` until organizer creates the first verified email + password login |
| Official 2027 Date, Finalized Route Stops, Helpline, Email, Schedule, Guidelines, Committee Photos | **Awaiting official event information** | Listed in [PENDING_EVENT_DETAILS.md](PENDING_EVENT_DETAILS.md) |
