# Production Launch Checklist — Shri Siddhivinayak Navsachi Padayatra 2027 (`v1.0.0-rc.1`)

## Security, Database & Infrastructure
- [x] `padayatra-2027` public registration strictly disabled (`registration_status = 'coming_soon'`, `403 REGISTRATION_CLOSED`)
- [x] Migrations `001` through `014_data_retention_and_indexes` preserved non-destructively (`0` unindexed FK advisors)
- [x] Edge Functions `register-participant` (`v8`), `recover-pass` (`v6`), `volunteer-scan` (`v6` disabled `410 QR_OPERATIONS_DISABLED`), `google-sheets-sync` (`v4`), `admin-manage-users` (`v3`), and `admin-sandbox` (`v2`) `ACTIVE`
- [x] Traditional alphabetical A4 Badge Distribution Register (`Print A4 List` & `Export A4 PDF`) + Optional non-QR Registration Pass PDF verified
- [x] Private gallery staging bucket (`padayatra-gallery-private`) enforces Admin-only reads/writes; `sw.js` excludes `/admin`, `/volunteer`, `/register`, `/pass`, and Supabase calls
- [x] Frontend `src/` verified free of `service_role` and Google private keys
- [x] Static `1200x675` JPEG WhatsApp preview ([og-siddhivinayak-share.jpg](public/images/og-siddhivinayak-share.jpg)) & canonical production URLs in [robots.txt](public/robots.txt) / [sitemap.xml](public/sitemap.xml) verified
- [ ] **Urgent Vercel Action:** Add `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and `VITE_PUBLIC_SITE_URL` (`https://shri-siddhivinayak-navsachi-padayat.vercel.app`) in Vercel Project Settings and redeploy (live `/login` currently shows `auth.notConfigured`)
- [ ] **Organizer Action:** Enable **Leaked Password Protection** (`auth_leaked_password_protection`) inside Supabase Dashboard → Authentication → Password Security
- [ ] **Organizer Action:** Configure Supabase **Auth Redirect URLs** for `https://shri-siddhivinayak-navsachi-padayat.vercel.app/**` (and any custom domain)

## Event Content, Records & Gallery Cleanup (`/admin`)
- [x] Official organizer-approved event date in live DB (`2027-02-13`, `6:00 PM onwards`), 28.1 km map reference, founder cutout, primary contact (`+91 8433716465`), and `24` published Padayatra photographs integrated
- [ ] Inspect/cancel single pre-fix diagnostic row `SSNP-2027-00001` under **Participants & Export** if not a real attendee
- [ ] Optionally organize uploaded gallery photos into named year-wise albums inside **Gallery & Albums**
- [ ] Upload official Invitation Poster (`poster_published`), verified committee members, finalized route stops (`route_confirmed`), and programme schedule (`schedule_confirmed`) when officially released
- [ ] Provision active checkpoint `volunteer` accounts in **Volunteers & Staff** and inspect **Data Retention Days** (`365`) under **Event & Contact Info**

## Google Sheets, Sandbox Testing & Go-Live
- [x] Google Sheets test sync (`4` `synced` `test` jobs) and spreadsheet IDs configured in Supabase
- [ ] Print/export alphabetical A4 Badge Distribution PDF sheets from **Participants & Export → Badge Distribution (A4 Print / PDF)** prior to event day
- [ ] Switch `padayatra-2027` cleanly from `TEST` (after running `CLEAR TEST DATA`) back to `CLOSED` or `LIVE` once all Event Readiness checks & organizer approval are confirmed
