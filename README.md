# Shri Siddhivinayak Navsachi Padayatra — Official Platform

Official bilingual (**Marathi default** / **English**) annual devotional event registration, Digital QR Pass, Volunteer Check-In, and Admin Management platform for **Apna Foundation, Airoli**.

## Tech Stack

- **Frontend:** React 19, TypeScript 5.8, Vite 6, Tailwind CSS v4, Framer Motion, React Router 7, i18next
- **Backend & Security:** Supabase PostgreSQL, Row Level Security (RLS), Supabase Auth, Supabase Storage (`padayatra-media`), Deno Edge Functions
- **QR, PDF & Export:** `qrcode`, `jsqr` + `BarcodeDetector`, dynamically loaded `jspdf` (Devanagari-accurate A5 Canvas PDF pass), dynamically loaded `write-excel-file/browser` (`.xlsx`) + UTF-8 BOM `.csv`
- **Testing:** Vitest + React Testing Library (`jsdom`) + Playwright (Chromium headless E2E)

## Key Modules

- **Public Portal (`/`):** Sacred Opening Doorway veil (`॥ श्री गणेशाय नमः ॥`), Full-screen Hero (`21st Edition` & `NAVI MUMBAI'S BIGGEST PADYATRA UTSAV`), 21st Edition Legacy Showcase, conditional Asia/Kolkata Countdown, Announcements, About Padayatra, Animated Schematic/Official Route (`Sector 5, Airoli` → `Prabhadevi, Dadar`), Traditional Vertical Programme Timeline, Official Invitation Poster Viewer (lightbox zoom, download, Web/WhatsApp share), Registration Preview, conditional Year-Wise Masonry Gallery, Founder & Leadership Lockup (`Shri Anand Kamat`), Contact & Seva section (`+91 8433716465`), Guidelines, FAQs, Temple Footer, Mobile Sticky CTA (only when open), and persistent `मराठी | EN` switcher.
- **Individual Registration (`/register`):** Configurable dynamic Google Form fields from DB (`full_name`, `gender`, `age`, `mobile_number`, `address`), automatic Minor Guardian Consent workflow for participants under 18, client + server validation, duplicate active mobile prevention, 4–6 digit Recovery PIN, privacy consent, honeypot + rate limiting, and zero Aadhaar/sensitive data collection (remains gated as Coming Soon until organizer completes Event Readiness and opens registration).
- **Digital QR Pass & Pass Recovery (`/pass`):** Ceremonial temple invitation + official QR credential combining Siddhivinayak artwork, Apna Foundation branding, 21st Edition emblem, cryptographically random opaque QR token (`SSNP1:<64 hex>`, zero PII inside QR), printable layout, downloadable bilingual A5 PDF pass, and PIN-verified pass recovery with automatic cryptographic token rotation.
- **Protected Admin Dashboard (`/admin`):** Bilingual Marathi/English workspace for `super_admin` and `event_admin` roles, featuring **Event Readiness Checklist**, Overview & Analytics, Participant Search/Filter & CSV/Excel Export, Annual Editions (copy non-sensitive config while keeping participant records isolated), Event/Founder/Contact/Privacy Settings, Registration Form Builder (inline options & address length controls), Route & Schedule, Announcements, Official Poster & Centralized Photography Slots (`padayatra-media`), Guidelines & FAQs, Staff Role Management, and Audit Logs.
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
npm test                  # Automated Vitest suite (27 tests)
npm run build             # Production build to dist/
npx playwright test       # Playwright E2E suite (7 tests; requires built dist/)
```

## Project Documentation

- [DATABASE_SETUP.md](DATABASE_SETUP.md) — Migrations (`001`–`006`), Edge Functions, storage policies, and Super Admin bootstrap
- [IMPLEMENTATION_STATUS.md](IMPLEMENTATION_STATUS.md) — Complete feature-by-feature audit matrix
- [SECURITY.md](SECURITY.md) — RBAC (`super_admin`, `event_admin`, `volunteer`), RLS, triggers, and QR/PIN security
- [TEST_REPORT.md](TEST_REPORT.md) — Vitest, Playwright E2E, Vite build, and live Supabase verification results
- [DEPLOYMENT.md](DEPLOYMENT.md) — Vercel & Supabase production deployment checklist
- [PENDING_EVENT_DETAILS.md](PENDING_EVENT_DETAILS.md) — Organizer items still awaiting official announcement
