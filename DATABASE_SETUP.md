# Database Setup, Migrations, & Backup Runbook

This platform uses **Supabase PostgreSQL**, **Supabase Auth**, **Supabase Storage**, **Row Level Security (RLS)**, and **Supabase Edge Functions** (Deno).

## 1. Prerequisites

- Live Supabase project: `vrxxuncjzqnoeiknqwpf` (`ap-south-1`, `https://vrxxuncjzqnoeiknqwpf.supabase.co`)
- Supabase CLI (`npx supabase`)
- Node.js 20+ (verified on Node 24)

## 2. Database Migrations (`001` – `014`)

All migrations live in [`supabase/migrations/`](supabase/migrations/) and are already applied cleanly in chronological order on `vrxxuncjzqnoeiknqwpf`:

1. [`001_initial_schema.sql`](supabase/migrations/001_initial_schema.sql): Normalized schema (`events`, `event_settings`, `registration_fields`, `participants`, `participant_responses`, `digital_passes`, `attendance`, `distributions`, `announcements`, `gallery`, `organizers`, `event_schedule`, `route_stops`, `guidelines`, `faqs`, `profiles`, `user_roles`, `audit_logs`, `rate_limits`), edition-isolated composite foreign keys, duplicate constraints, and sensitive-key prohibitions.
2. [`002_rls_and_storage.sql`](supabase/migrations/002_rls_and_storage.sql): Strict RLS across all tables, append-only `audit_logs`, and public `padayatra-media` bucket with admin-only write policies.
3. [`003_functions_and_seed.sql`](supabase/migrations/003_functions_and_seed.sql): `check_rate_limit(...)`, `clone_event_edition(...)`, and initial `padayatra-2027` edition seed.
4. [`004_security_and_index_hardening.sql`](supabase/migrations/004_security_and_index_hardening.sql): Non-exposed `app_private` helper schema, `SECURITY INVOKER` isolation on `clone_event_edition`, and FK index hardening.
5. [`005_roles_and_readiness.sql`](supabase/migrations/005_roles_and_readiness.sql): Hierarchical staff roles (`super_admin`, `event_admin`, `volunteer`), testing timestamps, and `trg_enforce_event_readiness` database safeguard preventing accidental registration opening.
6. [`006_divine_journey_21st_edition.sql`](supabase/migrations/006_divine_journey_21st_edition.sql): 21st Edition metadata, `Asia/Kolkata` timezone column, Founder/Poster/WhatsApp/Centralized asset slots, minor guardian consent columns, and Google Form field baseline.
7. [`007_website_appearance_controls.sql`](supabase/migrations/007_website_appearance_controls.sql): `hero_focal_point`, optional `pooja_image_url` / `devotees_image_url`, and `section_visibility` JSONB controls carried forward via `clone_event_edition(...)`.
8. [`008_route_references_and_google_sheets_sync.sql`](supabase/migrations/008_route_references_and_google_sheets_sync.sql): Reference Google Maps route fields, per-edition Google Sheets destination columns, outbox `sheet_sync_jobs` table, and atomic enqueue triggers.
9. [`009_radio_field_type.sql`](supabase/migrations/009_radio_field_type.sql): Extends `registration_fields.field_type` CHECK constraint to include `'radio'` (for Gender Male/Female options).
10. [`010_align_founder_role.sql`](supabase/migrations/010_align_founder_role.sql): Normalizes Founder role labels cleanly (`Founder / President` / `संस्थापक / अध्यक्ष`).
11. [`011_atomic_claim_sheet_sync_jobs.sql`](supabase/migrations/011_atomic_claim_sheet_sync_jobs.sql): Installs `app_private.claim_sheet_sync_jobs(...)` using `FOR UPDATE SKIP LOCKED` for safe concurrent sync workers.
12. [`012_registration_sandbox.sql`](supabase/migrations/012_registration_sandbox.sql): Adds `registration_mode` (`CLOSED` / `TEST` / `LIVE`), `record_environment` (`live` / `test`) across `participants`, `digital_passes`, `attendance`, `distributions`, and `sheet_sync_jobs`, independent sequential registration counters (`TEST-SSNP-2027-*` vs `SSNP-2027-*`), cross-environment foreign-key locks, immutability triggers, `TEST_Registrations` routing, and `clear_sandbox_test_data(p_event_id)`.
13. [`013_gallery_albums_and_photos.sql`](supabase/migrations/013_gallery_albums_and_photos.sql): Creates `gallery_albums` with RLS hiding unpublished/empty albums, extends `gallery` (`album_id`, `event_year`, `thumbnail_url`, `is_featured`, `aspect_ratio`, `storage_bucket`, `uploaded_by`), creates private admin bucket `padayatra-gallery-private`, tightens `padayatra-media` `gallery/%` read policies, and sets `hero_focal_point` default to `'center 42%'`.
14. [`014_data_retention_and_indexes.sql`](supabase/migrations/014_data_retention_and_indexes.sql): Adds configurable `data_retention_days` (default `365`) & bilingual `data_retention_note_mr/en` on `event_settings` and adds covering FK indexes across `attendance`, `digital_passes`, `distributions`, `gallery`, `gallery_albums`, and `sheet_sync_jobs`.

## 3. Edge Functions & Secrets (`ACTIVE`)

All `6` Edge Functions run server-side with `SUPABASE_SERVICE_ROLE_KEY` and internal Bearer/secret verification (`verify_jwt: false`):
- `register-participant` (`v6`)
- `recover-pass` (`v4`)
- `volunteer-scan` (`v4`)
- `google-sheets-sync` (`v3`)
- `admin-manage-users` (`v2`)
- `admin-sandbox` (`v1`)

> Configure `GOOGLE_SERVICE_ACCOUNT_EMAIL`, `GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY`, and `SHEET_SYNC_WORKER_SECRET` via `supabase secrets set` only ([GOOGLE_SHEETS_SETUP.md](GOOGLE_SHEETS_SETUP.md)). Never add server secrets to `.env.local` or `VITE_*`.

## 4. Backup and Recovery Procedures

### A. PostgreSQL Backups (Participant Records & Event Configuration)
- **Supabase Managed Daily Backups / PITR:** Enable Point-in-Time Recovery or daily automated snapshots inside Supabase Dashboard → **Database → Backups**.
- **Pre-Launch & Post-Event Encrypted Manual Snapshot:**
  ```bash
  # Export full PostgreSQL schema + data (restrict output file to authorized Admin vault only)
  supabase db dump --project-ref vrxxuncjzqnoeiknqwpf -f ssnp_backup_$(date +%Y%m%d).sql
  ```
- **Organizer Spreadsheet Backup:** When Google Sheets Sync is active, the private `Shri Siddhivinayak Padayatra 2027 — Registrations` workbook serves as a near-real-time secondary reporting copy. Use **Participants & Export → Download Excel (.xlsx) / CSV** periodically during registration windows and store exports in an access-restricted organizer folder.

### B. Storage Assets (`padayatra-media` & `padayatra-gallery-private`)
- Retain original high-resolution source photographs in Apna Foundation's private offline drive prior to bulk optimization/upload.
- Before migrating projects, archive both Storage buckets via Supabase Storage API or Management CLI with Admin service credentials.

### C. Recovery Runbook
1. **Accidental Data Edit:** Inspect `public.audit_logs` in `/admin` to pinpoint timestamp and previous configuration state.
2. **Database Restore:** Restore snapshot onto an isolated staging project first (`psql` or Supabase Restore), verify `events.registration_mode = 'CLOSED'` and `padayatra-gallery-private` RLS policies, then switch cutover.
3. **Google Sheets Desync After Restore:** Click **Settings → Google Sheets Sync → Reconcile Spreadsheet Records** to re-queue active participants cleanly without creating duplicate rows.
