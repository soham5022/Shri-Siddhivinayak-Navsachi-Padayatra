# Shri Siddhivinayak Navsachi Padayatra — Official Platform

Official bilingual (**Marathi default** / **English**) annual devotional event registration, Digital QR Pass, Volunteer Check-In, and Admin Management platform for **Apna Foundation, Airoli**.

## Tech Stack

- **Frontend:** React 19, TypeScript 5.8, Vite 6, Tailwind CSS v4, Framer Motion, React Router 7, i18next
- **Backend & Security:** Supabase PostgreSQL, Row Level Security (RLS), Supabase Auth, Supabase Storage (`padayatra-media`), Deno Edge Functions
- **QR, PDF & Export:** `qrcode`, `jsqr` + `BarcodeDetector`, dynamically loaded `jspdf` (Devanagari-accurate A5 Canvas PDF pass), dynamically loaded `write-excel-file/browser` (`.xlsx`) + UTF-8 BOM `.csv`
- **Testing:** Vitest + React Testing Library (`jsdom`) + Playwright (Chromium headless E2E)

## Key Modules

- **Public Portal (`/`):** Sacred Opening Doorway veil (`॥ श्री गणेशाय नमः ॥`), Asymmetric Editorial Hero featuring the Siddhivinayak Sanctuary Arch & Signature `वर्ष २१ वे` / `21st Edition` Emblem, **8-Chapter Story Structure** (Divine Invitation, 21 Years of Devotion, Sacred Journey Map, Programme Timeline, Moments of Faith / Invitation Poster & Gallery, Leadership & Organizers, Join & Contact/Seva, Guidelines/FAQs & Temple Footer), Mobile Sticky CTA (only when open), and persistent `मराठी | EN` switcher.
- **Individual Registration & Success Ceremony (`/register`, `/pass`):** Structured 3-part ceremonial registration scroll with configurable Google Form fields (`full_name`, `gender`, `age`, `mobile_number`, `address`), automatic Minor Guardian Consent (`age < 18`), celebratory Registration Success reveal (`आपली नोंदणी यशस्वी झाली आहे!` / `Your Divine Journey Begins Here.`) with privacy-safe public event invitation sharing, ceremonial Royal Maroon/Gold Digital Pass, A5 printable PDF pass, and PIN-verified recovery.
- **Protected Admin Dashboard (`/admin`):** Bilingual Marathi/English workspace for `super_admin` and `event_admin` roles, featuring **Event Readiness Checklist**, **Website Appearance** (hero image/focal point, Marathi/English hero copy, promo tagline, edition emblem toggle, Pooja/Devotee/Temple photography slots, social share image, and per-section visibility toggles), Overview & Analytics, Participants & CSV/Excel Export, Annual Editions, Event Settings, Form Builder, Route & Schedule, Announcements, Committee & Gallery, Guidelines & FAQs, Staff Roles, and Audit Logs.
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
npm test                  # Automated Vitest suite (29 tests)
npm run build             # Production build to dist/
npx playwright test       # Playwright E2E & 7-viewport suite (8 tests; requires built dist/)
```

## Project Documentation

- [DATABASE_SETUP.md](DATABASE_SETUP.md) — Migrations (`001`–`007`), Edge Functions, storage policies, and Super Admin bootstrap
- [IMPLEMENTATION_STATUS.md](IMPLEMENTATION_STATUS.md) — Complete feature-by-feature audit matrix
- [SECURITY.md](SECURITY.md) — RBAC (`super_admin`, `event_admin`, `volunteer`), RLS, triggers, and QR/PIN security
- [TEST_REPORT.md](TEST_REPORT.md) — Vitest, Playwright E2E, Vite build, and live Supabase verification results
- [DEPLOYMENT.md](DEPLOYMENT.md) — Vercel & Supabase production deployment checklist
- [PENDING_EVENT_DETAILS.md](PENDING_EVENT_DETAILS.md) — Organizer items still awaiting official announcement
