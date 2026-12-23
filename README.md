# Shri Siddhivinayak Navsachi Padayatra — Official Platform

Official bilingual (**Marathi default** / **English**) annual devotional event registration, Digital QR Pass, Volunteer Check-In, and Admin Management platform for **Apna Foundation, Airoli**.

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 6, Tailwind CSS v4, Framer Motion, React Router, i18next
- **Backend & Security:** Supabase PostgreSQL, Row Level Security (RLS), Supabase Auth, Supabase Storage, Deno Edge Functions
- **QR, PDF & Export:** `qrcode`, `jsqr` + `BarcodeDetector`, `jspdf` (Devanagari-accurate A5 Canvas PDF rendering), `write-excel-file` (`.xlsx` + UTF-8 BOM `.csv`)
- **Testing:** Vitest + React Testing Library + jsdom

## Key Modules

- **Public Portal (`/`):** Hero, conditional official Countdown (only shown when date is confirmed), Announcements, About Padayatra, Route visualization, Event Information & Programme Schedule, Registration flow, Guidelines, FAQs, Organizers, conditional Authentic Gallery, Contact Footer, and `मराठी | EN` switcher.
- **Individual Registration (`/register`):** Configurable dynamic form fields from DB, server-side validation, duplicate mobile prevention, 4–6 digit Recovery PIN, privacy consent, rate limiting, and zero Aadhaar/sensitive data collection (disabled until organizer sets status to `open`).
- **Digital QR Pass & Pass Recovery (`/pass`):** Cryptographically random opaque QR verification token (zero PII inside QR), printable layout (`@media print`), downloadable bilingual A5 PDF pass, and PIN-verified pass recovery with token rotation.
- **Protected Admin Dashboard (`/admin`):** Responsive sidebar, annual edition management & cloning (preserving edition isolation), participant search/filter/status control, CSV & Excel exports, dynamic form builder, route/schedule/announcements/guidelines/FAQs/committee/gallery editors, volunteer account management, and immutable audit logs.
- **Protected Volunteer Portal (`/volunteer`):** Mobile-first camera QR scanner + manual code lookup + QR screenshot upload, instant verification, one-tap attendance check-in, badge distribution, and coupon distribution with DB-enforced duplicate prevention.

## Local Development

```bash
npm install
cp .env.example .env.local
npm run dev
```

## Verification Commands

```bash
npm run lint   # TypeScript type-checking (tsc --noEmit)
npm test       # Automated unit & integration tests (Vitest)
npm run build  # Production build to dist/
```

See [docs/DATABASE_SETUP.md](docs/DATABASE_SETUP.md) for full Supabase migration, Edge Function deployment, admin bootstrap, and Vercel setup instructions.
