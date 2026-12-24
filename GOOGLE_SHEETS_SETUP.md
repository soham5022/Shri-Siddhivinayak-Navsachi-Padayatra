# Google Sheets Synchronization Setup Guide

**Shri Siddhivinayak Navsachi Padayatra — Native Dual-Storage Sync**

This platform uses **Supabase PostgreSQL** as the single authoritative database for every registration, attendance check-in, and badge/coupon distribution. Google Sheets is synchronized **one-way** (`Supabase → Google Sheets`) asynchronously via an atomic transactional database outbox (`public.sheet_sync_jobs`) and the `google-sheets-sync` Edge Function.

> [!IMPORTANT]
> If Google Sheets API or Google Cloud credentials are unavailable or temporarily offline, devotees can still register and receive QR passes cleanly. Pending records remain safely queued in `sheet_sync_jobs` and automatically retry with exponential backoff.

---

## 1. Architecture Guarantees

- **Zero Direct Google Form Embedding / Submission:** Participants register directly on this website; responses are validated server-side (`register-participant`) and persisted in Supabase.
- **Transactional Outbox (`008_route_references_and_google_sheets_sync.sql`):** PostgreSQL triggers (`trg_participants_enqueue_sheet_sync`, `trg_attendance_enqueue_sheet_sync`, `trg_distributions_enqueue_sheet_sync`) enqueue sync jobs in the **same transaction** as registration, update, cancellation, deletion, check-in, badge distribution, or coupon distribution.
- **Zero Duplicate Rows:** The sync worker maps every existing worksheet row by column `A` (`Registration ID`), performing in-place updates rather than appending duplicate rows on retries.
- **Formula Injection Defense & Phone Formatting:** Values are written using `valueInputOption=RAW` and prefixed against `=`, `+`, `-`, `@` injection, keeping mobile numbers strictly as text.
- **Privacy Protection:**
  - Secret recovery PIN hashes, PIN salts, IP hashes, and opaque QR verification tokens are **never** written to Google Sheets.
  - Application logs and `last_error` scrub mobile numbers and email addresses before storing.
  - Do **not** enable "Anyone with the link" sharing on the organizer spreadsheet.

---

## 2. Google Cloud Project & Sheets API Setup

1. Open [Google Cloud Console](https://console.cloud.google.com/) and create or select an Apna Foundation project (e.g., `siddhivinayak-padayatra-sync`).
2. Navigate to **APIs & Services → Library**, search for **Google Sheets API**, and click **Enable**.
3. Navigate to **IAM & Admin → Service Accounts → Create Service Account**:
   - Name: `padayatra-sheets-sync`
   - No organization-wide project roles are needed (least privilege: access is granted per-spreadsheet in Step 3).
4. Open the newly created Service Account → **Keys** tab → **Add Key → Create new key → JSON**.
5. Save the downloaded JSON securely offline (never commit it to Git or paste it into `VITE_*` variables). Extract only:
   - `client_email` → `GOOGLE_SERVICE_ACCOUNT_EMAIL`
   - `private_key` → `GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY`

---

## 3. Private Organizer Spreadsheet Configuration

1. Sign in to Google Sheets with the organizer Google Workspace / Foundation account.
2. Create a private spreadsheet named e.g. **`Shri Siddhivinayak Padayatra 2027 — Registrations`**.
3. Confirm **Share** access is restricted (**Restricted — Only people with access can open**).
4. Click **Share** and add the Service Account email (`client_email`) as **Editor** (uncheck Notify if preferred).
5. Copy the Spreadsheet ID from its URL:
   `https://docs.google.com/spreadsheets/d/<SPREADSHEET_ID>/edit`

Suggested worksheet tabs (automatically initialized when running **Test Connection** or **Reconcile**):
- **`Registrations`**: `Registration ID`, `Registration Date & Time (IST)`, `Full Name`, `Gender`, `Age`, `Mobile Number`, `Address`, `Registration Status`, `Attendance Status`, `Check-in Time (IST)`, `Badge Distribution`, `Coupon Distribution` (+ any additional enabled custom fields).
- **`Event Summary`**: Edition totals synchronized in IST (`Total Registrations`, `Confirmed`, `Pending`, `Cancelled`, `Checked In`, `Badges Distributed`, `Coupons Distributed`, `Last Synchronized (IST)`).

---

## 4. Supabase Edge Function Secrets

Configure the secrets strictly on Supabase servers using Supabase CLI (`supabase secrets set`) or **Supabase Dashboard → Edge Functions → Secrets**:

```bash
supabase secrets set \
  GOOGLE_SERVICE_ACCOUNT_EMAIL="padayatra-sheets-sync@your-project.iam.gserviceaccount.com" \
  GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n" \
  SHEET_SYNC_WORKER_SECRET="<your-64-char-random-hex-secret>"
```

Ensure `register-participant`, `volunteer-scan`, and `google-sheets-sync` are deployed (all three already preserve `verify_jwt: false` and perform explicit Bearer JWT / Worker Secret verification internally).

---

## 5. Admin Dashboard Configuration & Connection Test

1. Sign in as **Super Admin** or **Event Admin** at `/login` → `/admin`.
2. Select the target edition (e.g., `2027`) in the left sidebar.
3. Open **Settings → Google Sheets Sync**.
4. Paste the private **Google Spreadsheet ID** (or full spreadsheet URL — extracted automatically).
5. Confirm worksheet tab names (`Registrations` and `Event Summary`), enable the integration checkbox, and click **Save Integration Settings**.
6. Click **Test Connection** — this authenticates via OAuth2 RS256 Service Account JWT and verifies write access and worksheet creation.
7. Click **Reconcile Spreadsheet Records** to enqueue all existing edition registrations safely without duplicates.

---

## 6. Scheduled Worker Deployment (`pg_cron` + `pg_net`)

`register-participant` and `volunteer-scan` dispatch `google-sheets-sync` automatically in the background right after committing to Postgres. To guarantee automatic retry processing even if Google API returns temporary `429` rate-limit or `5xx` errors, configure a 1-minute scheduled job in Supabase SQL Editor (`Extensions → Enable pg_cron & pg_net`):

```sql
-- Example scheduled retry runner (replace PROJECT_REF and SECRET)
SELECT cron.schedule(
  'process-padayatra-sheet-sync-queue',
  '* * * * *',
  $$
  SELECT net.http_post(
    url := 'https://<PROJECT_REF>.supabase.co/functions/v1/google-sheets-sync',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-sync-worker-secret', '<SHEET_SYNC_WORKER_SECRET>'
    ),
    body := jsonb_build_object('action', 'process_queue')
  );
  $$
);
```

---

## 7. Troubleshooting

| Error Code / Symptom | Cause | Resolution |
| :--- | :--- | :--- |
| `SHEETS_CREDENTIALS_NOT_CONFIGURED` | Missing `GOOGLE_SERVICE_ACCOUNT_EMAIL` or `GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY` | Set both secrets in Supabase Edge Function Secrets and retry |
| HTTP `403 The caller does not have permission` | Service account email not shared on target Google Sheet | Share private spreadsheet with `client_email` as **Editor** |
| HTTP `404 Requested entity was not found` | Incorrect `gsheet_spreadsheet_id` | Re-copy `/d/<ID>/edit` value into Admin **Google Sheets Sync** tab |
| HTTP `429 Quota exceeded` | Google Sheets write quota burst during large check-in spike | Jobs stay queued in `sheet_sync_jobs` and automatically backoff (`30s`, `60s`, `120s`, ... up to `3600s`) |
| `SPREADSHEET_DISABLED` (`skipped`) | Sync toggle disabled on edition settings | Enable checkbox in Admin → **Google Sheets Sync**, save, then click **Reconcile Spreadsheet Records** |

---

## 8. Safety Reminders for Development vs. Production

- Always point test/staging runs at a dedicated **Test Spreadsheet** and development/staging edition (`edition_year` test fixture).
- Never connect production organizer spreadsheets until official approval to open 21st Edition registration.
