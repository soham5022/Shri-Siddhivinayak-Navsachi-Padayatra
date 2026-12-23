# Deployment Guide (Supabase + Vercel)

## 1. Supabase Backend Verification

Target project: `vrxxuncjzqnoeiknqwpf` (`https://vrxxuncjzqnoeiknqwpf.supabase.co`, region `ap-south-1`).

1. Verify migrations `001` through `005` are applied (`005_roles_and_readiness.sql` is the latest migration).
2. Verify all 4 Edge Functions are deployed and `ACTIVE`:
   - `register-participant`
   - `recover-pass`
   - `volunteer-scan`
   - `admin-manage-users`
3. Ensure `padayatra-2027` remains `date_confirmed = false`, `registration_status = 'coming_soon'`, and clean of test rows until organizer sign-off.
4. Bootstrap the first `super_admin` user following [DATABASE_SETUP.md](DATABASE_SETUP.md#4-bootstrap-the-first-super-admin-account).

## 2. Vercel Deployment

This repository includes `vercel.json` with SPA fallback rewrites (`/(.*) -> /index.html`) so deep links (`/register`, `/pass`, `/pass/:code`, `/login`, `/volunteer`, `/admin`) resolve cleanly.

1. Import the GitHub repository (`soham5022/Shri-Siddhivinayak-Navsachi-Padayatra`) in Vercel (`Framework Preset: Vite`, `Build Command: npm run build`, `Output Directory: dist`).
2. Add **Environment Variables** in Vercel Project Settings:
   - `VITE_SUPABASE_URL` = `https://vrxxuncjzqnoeiknqwpf.supabase.co`
   - `VITE_SUPABASE_ANON_KEY` = `<Supabase Publishable Key>`
   - `VITE_PUBLIC_SITE_URL` = `<your-production-domain>`
3. Do **NOT** add `SUPABASE_SERVICE_ROLE_KEY` to Vercel environment variables.
4. Deploy and run post-deploy smoke checks on `/`, `/register`, `/pass`, and `/login`.

## 3. Pre-Launch Organizer Checklist (Inside `/admin`)

1. Sign in as `super_admin` at `/login` -> navigate to `/admin`.
2. Switch language (`मराठी | EN`) to inspect both translations.
3. Open **Event Readiness** tab to see all 11 launch gates.
4. Complete missing official fields (date/time, route stops, schedule, contacts, privacy notice, guidelines, volunteer accounts) via Admin Dashboard forms—no code changes required.
5. Perform an end-to-end registration + QR verification dry-run and mark both verification timestamps on the **Event Readiness** tab.
6. Set registration status to **Open** only after all essential gates show Complete.
