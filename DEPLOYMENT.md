# Deployment Guide — Supabase + Vercel (`v1.0.0-rc.1`)

## 1. Supabase Backend Checklist

Target project: `vrxxuncjzqnoeiknqwpf` (`ap-south-1`, `https://vrxxuncjzqnoeiknqwpf.supabase.co`).

1. **Migrations Applied:** Verify migrations `001` through `014_data_retention_and_indexes.sql` are applied cleanly (`0` pending DDL).
2. **Edge Functions `ACTIVE`:**
   - `register-participant` (`v6`)
   - `recover-pass` (`v4`)
   - `volunteer-scan` (`v4`)
   - `google-sheets-sync` (`v3`)
   - `admin-manage-users` (`v2`)
   - `admin-sandbox` (`v1`)
3. **Auth Redirect URLs & Password Security:**
   - In **Supabase Dashboard → Authentication → URL Configuration**, add your production domain (`https://shri-siddhivinayak-navsachi-padayat.vercel.app/**` and any custom domain) and preview URL (`http://localhost:5173/**`) to **Redirect URLs** and set **Site URL** to your production origin.
   - In **Supabase Dashboard → Authentication → Password Security**, enable **Leaked Password Protection** (HaveIBeenPwned integration).
4. **Google Sheets Scheduled Worker (`pg_cron`):** Configure the 1-minute retry cron job after adding Edge Function secrets ([GOOGLE_SHEETS_SETUP.md](GOOGLE_SHEETS_SETUP.md#6-scheduled-worker-deployment-pg_cron--pg_net)).
5. **Initial Launch Gate:** Keep `padayatra-2027` strictly `registration_mode = 'CLOSED'` (`registration_status = 'coming_soon'`) until all checks on `/admin` → **Event Readiness** pass and organizers approve launch.

## 2. Vercel Deployment Configuration

[vercel.json](vercel.json) configures Vite SPA fallback rewrites (`/(.*) -> /index.html`) so `/register`, `/pass`, `/pass/:code`, `/gallery`, `/privacy`, `/login`, `/volunteer`, `/admin`, `/admin/settings/registration`, and `/admin/testing/registration` load directly on reload.

1. Import repository (`soham5022/Shri-Siddhivinayak-Navsachi-Padayatra`) in Vercel (`Framework Preset: Vite`, `Build Command: npm run build`, `Output Directory: dist`).
2. Configure **Vercel Environment Variables** (Production & Preview cleanly separated if using a separate staging Supabase project):
   - `VITE_SUPABASE_URL` = `https://vrxxuncjzqnoeiknqwpf.supabase.co`
   - `VITE_SUPABASE_ANON_KEY` = `<Supabase Publishable Key>`
   - `VITE_PUBLIC_SITE_URL` = `https://shri-siddhivinayak-navsachi-padayat.vercel.app` *(or your custom domain — required so canonical URLs and WhatsApp Open Graph `og:image` previews resolve to your live HTTPS domain)*
3. **Never** add `SUPABASE_SERVICE_ROLE_KEY`, `GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY`, or `SHEET_SYNC_WORKER_SECRET` inside Vercel frontend env vars.
4. Enforce **HTTPS** (automatic on Vercel) — required by iOS Safari & Android Chrome for rear camera QR scanning (`navigator.mediaDevices.getUserMedia`).

## 3. Post-Deploy Smoke Checks

1. Verify `https://<domain>/`, `/gallery`, `/privacy`, `/pass`, `/robots.txt`, `/sitemap.xml`, and `/manifest.webmanifest`.
2. Confirm `/register` stays safely gated (`Registration Opening Soon`) when `CLOSED` or `TEST`.
3. Sign in at `/login` as **Super Admin**, verify `/admin` → **Event Readiness**, and run a synthetic dry-run inside **`/admin/settings/registration`** (`TEST Mode`) before clearing test data (`CLEAR TEST DATA`).
4. Verify Backup & Recovery schedule ([DATABASE_SETUP.md](DATABASE_SETUP.md#4-backup-and-recovery-procedures)) before enabling **LIVE** mode.
