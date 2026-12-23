# Database & Backend Setup Guide

This platform uses **Supabase PostgreSQL**, **Supabase Auth**, **Supabase Storage**, **Row Level Security (RLS)**, and **Supabase Edge Functions** (Deno).

## 1. Prerequisites

- A Supabase project ([https://supabase.com](https://supabase.com)) — current live project ref: `vrxxuncjzqnoeiknqwpf` (`ap-south-1`)
- Supabase CLI (`npx supabase`)
- Node.js 20+ (verified on Node 24)

## 2. Database Migrations (Apply in Exact Order)

Apply via Supabase SQL Editor or CLI (`supabase db push`):

1. [`supabase/migrations/001_initial_schema.sql`](supabase/migrations/001_initial_schema.sql)  
   Creates all 18 domain tables (`events`, `event_settings`, `registration_fields`, `participants`, `participant_responses`, `digital_passes`, `attendance`, `distributions`, `announcements`, `gallery`, `organizers`, `event_schedule`, `route_stops`, `guidelines`, `faqs`, `profiles`, `user_roles`, `audit_logs`), internal `rate_limits` table, edition-isolation composite foreign keys, uniqueness constraints (active mobile per edition, one attendance check-in per participant, one distribution per item type), and Aadhaar/sensitive-field database constraints.
2. [`supabase/migrations/002_rls_and_storage.sql`](supabase/migrations/002_rls_and_storage.sql)  
   Enables RLS across all 19 tables, locks `participants`, `participant_responses`, and `digital_passes` away from public/volunteer queries, makes `audit_logs` append-only, and provisions the `padayatra-media` Storage bucket with admin-only write policies.
3. [`supabase/migrations/003_functions_and_seed.sql`](supabase/migrations/003_functions_and_seed.sql)  
   Installs `check_rate_limit(...)` and `clone_event_edition(...)`, and seeds `padayatra-2027` with `date_confirmed = false`, `event_date = NULL`, `registration_status = 'coming_soon'`, reference route endpoints, and default registration fields (zero fake dates, contacts, committee members, schedules, or participants).
4. [`supabase/migrations/004_security_and_index_hardening.sql`](supabase/migrations/004_security_and_index_hardening.sql)  
   Moves RLS helper functions into non-exposed `app_private` schema, sets `clone_event_edition` to `SECURITY INVOKER`, revokes public execution on `check_rate_limit`, and adds covering FK indexes.
5. [`supabase/migrations/005_roles_and_readiness.sql`](supabase/migrations/005_roles_and_readiness.sql)  
   Upgrades `user_roles.role` to **`super_admin` | `event_admin` | `volunteer`**, adds `app_private.is_super_admin()` (restricting `events` insert/delete, `clone_event_edition()`, and `user_roles` writes to `super_admin`), adds `registration_tested_at` & `qr_verification_tested_at` columns to `event_settings`, and installs the `trg_enforce_event_readiness` trigger blocking `registration_status = 'open'` until essential Event Readiness checks pass.
6. [`supabase/migrations/006_divine_journey_21st_edition.sql`](supabase/migrations/006_divine_journey_21st_edition.sql)  
   Adds 21st Edition metadata (`edition_number`, `timezone`, `promo_tagline_mr/en`), Founder/Poster/WhatsApp/Centralized Asset columns on `event_settings`, minor participant columns (`age`, `address`, `is_minor`, `guardian_name`, `guardian_mobile`, `guardian_consent`) on `participants`, updates `clone_event_edition(...)`, and populates the provisional 21st Edition (`padayatra-2027`) with the 5 Google Form registration fields and programme outline.
7. [`supabase/migrations/007_website_appearance_controls.sql`](supabase/migrations/007_website_appearance_controls.sql)  
   Adds `hero_focal_point` framing governance (`center | top | bottom | left | right | center 25% | center 35% | center 70%`), optional `pooja_image_url` and `devotees_image_url` slots, and `section_visibility` JSONB controls on `event_settings`, and carries them forward safely in `clone_event_edition(...)`.

## 3. Deploy Edge Functions

All public registrations, PIN pass recoveries, volunteer scans, and staff creations execute server-side in Deno Edge Functions using `SUPABASE_SERVICE_ROLE_KEY`:

```bash
supabase link --project-ref vrxxuncjzqnoeiknqwpf
supabase functions deploy register-participant --no-verify-jwt
supabase functions deploy recover-pass --no-verify-jwt
supabase functions deploy volunteer-scan --no-verify-jwt
supabase functions deploy admin-manage-users --no-verify-jwt
```

> Never put `SUPABASE_SERVICE_ROLE_KEY` into `.env`, `.env.local`, or any `VITE_*` frontend variable. Supabase injects it automatically inside the Edge Function runtime.

## 4. Bootstrap the First Super Admin Account

Devotees never create accounts. Provision the first `super_admin` explicitly:

1. In **Supabase Dashboard → Authentication → Users**, click **Add user → Create new user** and enable **Auto Confirm User**. Copy the generated **User UID**.
2. Run in **Supabase SQL Editor** (replace the UUID, full name, and email):

```sql
INSERT INTO public.profiles (id, full_name, email, is_active)
VALUES (
  '00000000-0000-0000-0000-000000000000',
  'Primary Super Administrator',
  'admin@apnafoundation.org',
  true
);

INSERT INTO public.user_roles (user_id, role)
VALUES (
  '00000000-0000-0000-0000-000000000000',
  'super_admin'
);
```

3. Sign in at `/login` using that email and password. From `/admin` → **Volunteers & Staff**, the Super Admin can create `event_admin` and `volunteer` accounts directly.

## 5. Frontend Environment Variables

Copy `.env.example` to `.env.local`:

```env
VITE_SUPABASE_URL=https://vrxxuncjzqnoeiknqwpf.supabase.co
VITE_SUPABASE_ANON_KEY=<your-publishable-key>
VITE_PUBLIC_SITE_URL=http://localhost:5173
```
