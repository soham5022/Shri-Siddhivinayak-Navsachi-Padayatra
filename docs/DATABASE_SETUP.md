# Database & Backend Setup Guide

This platform uses **Supabase PostgreSQL**, **Supabase Auth**, **Supabase Storage**, **Row Level Security (RLS)**, and **Supabase Edge Functions** (Deno).

## 1. Prerequisites

- A Supabase project ([https://supabase.com](https://supabase.com))
- Supabase CLI (`npm install -g supabase` or `npx supabase`)
- Node.js 20+ (tested on Node 24)

## 2. Database Migrations

Apply the SQL migrations in exact order inside the **Supabase SQL Editor** or via the Supabase CLI (`supabase db push`):

1. [`supabase/migrations/001_initial_schema.sql`](../supabase/migrations/001_initial_schema.sql)  
   Creates all 18 normalized domain tables (`events`, `event_settings`, `registration_fields`, `participants`, `participant_responses`, `digital_passes`, `attendance`, `distributions`, `announcements`, `gallery`, `organizers`, `event_schedule`, `route_stops`, `guidelines`, `faqs`, `profiles`, `user_roles`, `audit_logs`), internal `rate_limits` table, edition-isolation composite foreign keys, uniqueness constraints (preventing duplicate active registration per mobile, duplicate check-ins, and duplicate badge/coupon distribution), and Aadhaar/sensitive-field database constraints.
2. [`supabase/migrations/002_rls_and_storage.sql`](../supabase/migrations/002_rls_and_storage.sql)  
   Enables strict Row Level Security across all tables, defines `is_admin()`, `is_staff()`, and `is_event_public()`, locks PII tables away from anonymous/volunteer bulk queries, makes `audit_logs` append-only, and provisions the `padayatra-media` Storage bucket with admin-only write policies.
3. [`supabase/migrations/003_functions_and_seed.sql`](../supabase/migrations/003_functions_and_seed.sql)  
   Installs `check_rate_limit(...)` and `clone_event_edition(...)`, and seeds the honest initial **2027 edition** (`padayatra-2027`) with `date_confirmed = false`, `event_date = NULL`, `registration_status = 'coming_soon'`, reference route endpoints, and default configurable registration fields (with zero fabricated dates, contacts, committee members, schedules, gallery photos, or participants).
4. [`supabase/migrations/004_security_and_index_hardening.sql`](../supabase/migrations/004_security_and_index_hardening.sql)  
   Moves RLS helper functions into a non-exposed `app_private` schema, switches `clone_event_edition` to `SECURITY INVOKER`, revokes `anon`/`authenticated` execute access on `check_rate_limit`, and adds covering indexes on composite `(participant_id, event_id)` foreign keys.

## 3. Deploy Edge Functions

All sensitive public submissions, pass recoveries, volunteer QR scans, and staff creations run on the server using `SUPABASE_SERVICE_ROLE_KEY`:

```bash
supabase link --project-ref <YOUR_PROJECT_REF>
supabase functions deploy register-participant --no-verify-jwt
supabase functions deploy recover-pass --no-verify-jwt
supabase functions deploy volunteer-scan --no-verify-jwt
supabase functions deploy admin-manage-users --no-verify-jwt
```

> **Note:** `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are injected automatically into Edge Functions by Supabase. Never place `SUPABASE_SERVICE_ROLE_KEY` in frontend `.env` files or `VITE_*` variables.

## 4. Bootstrap the First Administrator Account

Devotees never create accounts. Staff accounts (`admin` and `volunteer`) are provisioned explicitly:

1. In **Supabase Dashboard → Authentication → Users**, click **Add user → Create new user** (enable **Auto Confirm User**). Copy the generated User UUID.
2. Run this SQL in **Supabase SQL Editor** (replacing the UUID, full name, and email):

```sql
INSERT INTO public.profiles (id, full_name, email, is_active)
VALUES (
  '00000000-0000-0000-0000-000000000000',
  'Primary Organizer Admin',
  'admin@apnafoundation.org',
  true
);

INSERT INTO public.user_roles (user_id, role)
VALUES (
  '00000000-0000-0000-0000-000000000000',
  'admin'
);
```

3. Sign in at `/login` using that admin email and password. From the Admin Dashboard (`/admin`), go to **Volunteers & Staff** to create additional Volunteer or Admin accounts without touching SQL again.

## 5. Frontend Environment Variables

Copy `.env.example` to `.env.local`:

```env
VITE_SUPABASE_URL=https://<YOUR_PROJECT_REF>.supabase.co
VITE_SUPABASE_ANON_KEY=<YOUR_SUPABASE_ANON_KEY>
VITE_PUBLIC_SITE_URL=http://localhost:5173
```

For production on **Vercel**, configure `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in **Project Settings → Environment Variables**.
