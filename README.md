# Shri Siddhivinayak Navsachi Padayatra — Official Platform

Official bilingual (**Marathi default** / **English**) annual devotional event registration, Digital QR Pass, Volunteer Check-In, and Admin Management platform for **Apna Foundation, Airoli**.

## Tech Stack

- **Frontend:** React 19, TypeScript 5.8, Vite 6, Tailwind CSS v4, Framer Motion, React Router 7, i18next
- **Backend & Security:** Supabase PostgreSQL, Row Level Security (RLS), Supabase Auth, Supabase Storage (`padayatra-media`), Deno Edge Functions
- **QR, PDF & Export:** `qrcode`, `jsqr` + `BarcodeDetector`, dynamically loaded `jspdf` (Devanagari-accurate A5 Canvas PDF pass), dynamically loaded `write-excel-file/browser` (`.xlsx`) + UTF-8 BOM `.csv`
- **Testing:** Vitest + React Testing Library (`jsdom`) + Playwright (Chromium headless E2E)

## Key Modules

- **Public Portal (`/`, `/gallery`, `/privacy`, `/register`, `/pass`):** Sacred Opening Doorway veil (`॥ श्री गणेशाय नमः ॥`), Unobstructed Siddhivinayak Hero (`21st Edition` & `NAVI MUMBAI'S BIGGEST PADYATRA UTSAV`), 21st Edition Legacy Showcase, conditional Asia/Kolkata Countdown (without exposing timezone identifiers publicly), Announcements, About Padayatra, Interactive Google Maps Route Reference (`28.1 km`, `Approx. 6 hours 24 minutes`, 8-point geographic corridor, expandable map preview & directions link), Traditional Vertical Programme Timeline, Official Invitation Poster Viewer, Registration Preview, Featured Devotional Gallery Section & dedicated `/gallery` Archive (WebP optimization, EXIF location removal, touch lightbox, private staging bucket `padayatra-gallery-private`), Founder Lockup (`Shri Anand Kamat`), Contact & Seva section (`+91 8433716465`), Guidelines, FAQs, dedicated `/privacy` Policy & Data Retention page, Temple Footer, dynamic SEO/JSON-LD (`SeoHead`), `robots.txt` / `sitemap.xml` / safe PWA offline shell (`sw.js`), and persistent `मराठी | EN` switcher.
- **Individual Registration (`/register`):** Configurable dynamic 2026 Google Form fields from DB (`full_name`, `gender` [`radio` Male/Female], `age`, `mobile_number`, `address`), automatic Minor Guardian Consent workflow for participants under 18, client + server validation, duplicate active mobile prevention, 4–6 digit Recovery PIN, privacy consent, honeypot + rate limiting, and zero Aadhaar/sensitive data collection (remains gated as Coming Soon until organizer completes Event Readiness and opens registration).
- **Digital QR Pass & Pass Recovery (`/pass`):** Ceremonial temple invitation + official QR credential combining Siddhivinayak artwork, Apna Foundation branding, 21st Edition emblem, cryptographically random opaque QR token (`SSNP1:<64 hex>`, zero PII inside QR), printable layout, downloadable bilingual A5 PDF pass, and PIN-verified pass recovery with automatic cryptographic token rotation.
- **Native Dual-Storage Architecture:** **Supabase PostgreSQL** acts as the authoritative database with transactional Postgres triggers (`sheet_sync_jobs` outbox table) and a server-side Google Sheets API v4 Edge Worker (`google-sheets-sync`) for one-way (`Supabase → Private Google Sheet`) synchronization with retry backoff, formula-injection sanitization, phone text formatting, and zero blocking if Sheets API is unavailable.
- **Protected Admin Dashboard (`/admin`), Registration Control Centre (`/admin/settings/registration`) & Test Registration Sandbox (`/admin/testing/registration`):** Bilingual Marathi/English workspace for `super_admin` and `event_admin` roles, featuring Overview Analytics + Google Sheets Sync Widget, **Event Readiness Checklist**, **Secure Registration Sandbox (`CLOSED` / `TEST` / `LIVE` modes, isolated `TEST-SSNP-2027-*` IDs, watermarked `TEST PASS — NOT VALID FOR ENTRY`, `TEST_Registrations` Google Sheets routing, interactive 14-check End-to-End Testing Centre, Test QR Scanner, and atomic `clear_sandbox_test_data` cleanup)**, Participant Search/Filter & CSV/Excel Export, Annual Editions, **Settings → Google Sheets Integration**, Event/Founder/Contact/Privacy Settings, Registration Form Builder (`radio` & `select` options + address granularity), Route & Schedule, Announcements, Official Poster & Centralized Photography Slots (`padayatra-media`), Guidelines & FAQs, Staff Role Management, and Audit Logs.
- **Protected Volunteer Portal (`/volunteer`):** Mobile-first rear camera QR scanner + manual registration code lookup + QR screenshot upload, minimal participant summary verification (no mobile/email leakage), one-tap attendance check-in, badge/coupon distribution, and DB-enforced duplicate prevention.

## Local Development

```bash
npm install
cp .env.example .env.local
npm run dev
```

## Verification Commands

```bash
npm run lint              # TypeScript type-checking (tsc -b --noEmit)
npm test                  # Automated Vitest suite (51 tests across 10 files)
npm run build             # Production build to dist/
npx playwright test       # Playwright E2E suite (9 tests across 7 responsive widths; requires built dist/)
```

## Accessing the Secure Registration Sandbox (Administrators Only)

1. Sign in via `/login` using an authenticated `event_admin` or `super_admin` account.
2. Open **Registration Control Centre** (`/admin/settings/registration` or click the link from the Admin header).
3. Click **Enable Test Mode** (`TEST` — public `/register` remains strictly closed).
4. Click **Start Test Registration** to open `/admin/testing/registration` (reuses the identical form schema, supports manual entries or **Fill Sample Data**, and issues watermarked `TEST-SSNP-2027-*` passes).
5. Scan passes in the **Test QR Scanner** on `/admin/settings/registration` or click **Run End-to-End Sandbox Verification** inside the **End-to-End Testing Centre** tab to verify all 14 lifecycle stages with live statuses (`Passed`, `Failed`, `Blocked`, `Pending`).
6. When finished testing, click **Clear Test Data** and type `CLEAR TEST DATA` to remove all sandbox test rows without affecting official records.

## Project Documentation

- [FINAL_AUDIT.md](FINAL_AUDIT.md) — `v1.0.0-rc.1` Final Production Refinement audit, fixes, live database state, and pending organizer actions
- [ADMIN_USER_GUIDE.md](ADMIN_USER_GUIDE.md) — Organizer step-by-step guide for `/admin`, Gallery, Readiness, Sandbox Testing, and Go-Live
- [VOLUNTEER_USER_GUIDE.md](VOLUNTEER_USER_GUIDE.md) — Mobile scanner guide for checkpoint volunteers (`/volunteer`)
- [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) — Locked typography, Royal Maroon / Temple Gold / Ivory design tokens, and responsiveness specification
- [RELEASE_NOTES.md](RELEASE_NOTES.md) — Summary of `1.0.0-rc.1` refinements, Gallery module, SEO/PWA, and Privacy/Retention controls
- [PRODUCTION_CHECKLIST.md](PRODUCTION_CHECKLIST.md) — Launch readiness and organizer verification checklist
- [DATABASE_SETUP.md](DATABASE_SETUP.md) — Migrations (`001`–`014`), Edge Functions, storage policies, Super Admin bootstrap, and **Backup & Recovery** runbook
- [GOOGLE_SHEETS_SETUP.md](GOOGLE_SHEETS_SETUP.md) — Google Cloud Service Account, private sheet sharing, `pg_cron` worker setup, and troubleshooting
- [IMPLEMENTATION_STATUS.md](IMPLEMENTATION_STATUS.md) — Complete feature-by-feature audit matrix
- [SECURITY.md](SECURITY.md) — RBAC (`super_admin`, `event_admin`, `volunteer`), RLS, triggers, zero-PII SW isolation, and QR/PIN security
- [TEST_REPORT.md](TEST_REPORT.md) — Vitest (`51`), Playwright E2E (`9`), Vite build, and live Supabase verification results
- [DEPLOYMENT.md](DEPLOYMENT.md) — Vercel & Supabase production deployment checklist
- [PENDING_EVENT_DETAILS.md](PENDING_EVENT_DETAILS.md) — Live event configuration status & organizer approvals remaining
