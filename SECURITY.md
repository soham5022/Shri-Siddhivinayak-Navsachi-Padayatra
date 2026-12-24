# Security & Privacy Architecture Report (`v1.0.0-rc.1`)

## 1. Zero Frontend Secrets & Strict Environment Isolation
- Vite reads only `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and `VITE_PUBLIC_SITE_URL`.
- Verified via automated test ([src/test/qrAndSecurity.test.ts](src/test/qrAndSecurity.test.ts)): zero `service_role` or Google private-key references exist in `src/`.
- Google Sheets API v4 OAuth2 RS256 token minting and service-account credentials remain strictly isolated in server-side Deno Edge secrets (`GOOGLE_SERVICE_ACCOUNT_EMAIL`, `GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY`, `SHEET_SYNC_WORKER_SECRET`).

## 2. Role-Based Access Control (PostgreSQL RLS + Edge Middleware + Router Guards)

| Capability | Public / Anon | `volunteer` | `event_admin` | `super_admin` |
| --- | --- | --- | --- | --- |
| Read published public content & published gallery photos/albums | Yes | Yes | Yes | Yes |
| Read `padayatra-gallery-private` draft photos | Denied | Denied | Yes | Yes |
| Register devotee (`/register` when `LIVE`) | Edge Fn only | Edge Fn only | Edge Fn only | Edge Fn only |
| Recover own pass (Mobile + PIN + Code/Name) | Edge Fn only | Edge Fn only | Edge Fn only | Edge Fn only |
| Verify QR / Check-In / Badge / Coupon (`/volunteer`) | Denied (`401`) | Edge Fn (`volunteer-scan`) | Edge Fn | Edge Fn |
| Direct SELECT/EXPORT on `participants` / `digital_passes` PII | Denied (`RLS`) | Denied (`RLS`) | Yes | Yes |
| Configure Edition Settings, Gallery, Sheets, Form Builder | Denied | Denied | Yes | Yes |
| Manage **TEST Sandbox** (`/admin/settings/registration`) | Denied (`401`/`403`) | Denied (`403`) | Yes | Yes |
| Create / deactivate `volunteer` accounts | Denied | Denied (`403`) | Yes | Yes |
| Create / modify `event_admin` or `super_admin` accounts | Denied | Denied (`403`) | Denied (`403`) | Yes |
| Create, clone, archive, or delete annual editions | Denied | Denied | Denied (`RLS`) | Yes |

## 3. Data Minimization, Autofill Hardening & Privacy Compliance
- **Dedicated Privacy Page (`/privacy`):** Bilingual privacy commitments + configurable retention period (`event_settings.data_retention_days`, default `365` days).
- **No Devotee Accounts & Zero Sensitive Government IDs:** Prohibited dynamically across Admin UI (`AdminFormBuilderTab`), client validation (`validation.ts`), Edge validation (`_shared/validation.ts`), and PostgreSQL constraint `chk_no_sensitive_field_key`.
- **Password Manager Autofill & Full Name Integrity:** Semantic `name="full_name"` / `autoComplete="name"`, masked numeric Recovery PIN (`autoComplete="one-time-code"`), and `INVALID_FULL_NAME` rejection prevent saved emails from entering `participants.full_name`.
- **Zero PII Inside QR Codes & Token Rotation:** QR codes encode opaque `SSNP1:<64-char hex>`; DB stores `SHA-256` hash (`token_hash`); successful PIN recovery rotates tokens immediately.
- **PWA Service Worker Isolation (`public/sw.js`):** Explicitly bypasses `/admin`, `/volunteer`, `/login`, `/register`, `/pass`, Supabase REST/Auth/Edge endpoints, and all non-GET mutations — zero participant PII cached locally and zero offline duplicate check-in risk.
- **Exif Stripping & Gallery Isolation:** Client image optimizer strips camera EXIF GPS metadata before uploading; unpublished drafts stay locked inside private Storage bucket `padayatra-gallery-private`.

## 4. Abuse Protection, Formula Defense & Advisors
- IP rate limiting + honeypot rejection in `register-participant` (`v6`) and `recover-pass` (`v4`).
- `sheet_sync_jobs` + `google-sheets-sync` scrub PII from logs and escape spreadsheet formula prefixes (`=`, `+`, `-`, `@`).
- Sandbox test passes carry permanent `'test'` `record_environment`, separate `TEST-SSNP-YYYY-*` sequences, immutable DB environment triggers (`trg_prevent_participant_env_change`), and automatic rejection on live scanners (`403 TEST_PASS_REJECTED_ON_PRODUCTION`).
- Supabase Security Advisor check: `0` table/RLS warnings; `1` Auth Dashboard setting advisory (`auth_leaked_password_protection`, WARN — enable HaveIBeenPwned check before launch).
