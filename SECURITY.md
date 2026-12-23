# Security Architecture & Verification Report

## 1. Zero Frontend Secrets
- Only `VITE_SUPABASE_URL` and the public Supabase publishable/anon key are read by Vite (`import.meta.env`).
- Verified via automated filesystem scan (`src/test/qrAndSecurity.test.ts`): zero references to `SUPABASE_SERVICE_ROLE_KEY` or `service_role` exist anywhere in `src/`.
- All privileged operations (`register-participant`, `recover-pass`, `volunteer-scan`, `admin-manage-users`) run exclusively inside Supabase Edge Functions.

## 2. Role-Based Access Control (DB + Edge + UI)
Three distinct staff roles are enforced at **PostgreSQL RLS**, **Edge Function middleware**, and **React Router guards**:

| Capability | Public / Anon | `volunteer` | `event_admin` | `super_admin` |
| --- | --- | --- | --- | --- |
| Read published edition public content | Yes | Yes | Yes | Yes |
| Register devotee (when edition is `open`) | Edge Fn only | Edge Fn only | Edge Fn only | Edge Fn only |
| Recover own pass via Mobile + PIN | Edge Fn only | Edge Fn only | Edge Fn only | Edge Fn only |
| Verify QR / Check-In / Badge / Coupon | Denied (`401`) | Edge Fn (`volunteer-scan`) | Edge Fn | Edge Fn |
| Direct SELECT on `participants` / `digital_passes` PII | Denied (`RLS`) | Denied (`RLS`) | Allowed | Allowed |
| Export CSV / Excel participant data | Denied | Denied | Allowed | Allowed |
| Configure Edition Settings / Forms / Route / Content | Denied | Denied | Allowed | Allowed |
| Create / deactivate `volunteer` accounts | Denied | Denied (`403`) | Allowed (`admin-manage-users`) | Allowed |
| Create / modify `event_admin` or `super_admin` accounts | Denied | Denied (`403`) | Denied (`403`) | Allowed (`admin-manage-users`) |
| Create, clone, archive, or delete annual editions | Denied | Denied | Denied (`RLS`) | Allowed (`RLS`) |

## 3. Privacy & Data Minimization
- **No Devotee Accounts:** Devotees register freely without login credentials.
- **No Aadhaar / Sensitive Government IDs:** Blocked dynamically in `AdminFormBuilderTab`, client `validation.ts`, Edge Function `register-participant`, and PostgreSQL `CHECK` constraint `chk_no_sensitive_field_key`.
- **Zero PII Inside QR Codes:** QR encodes only `SSNP1:<64-char random hex>`. `digital_passes` stores only `SHA-256(token)` (`token_hash`).
- **Volunteer Data Minimization:** `volunteer-scan` returns only `participantId`, `registrationCode`, `fullName`, `participantStatus`, `passStatus`, and check-in/distribution booleans—never mobile number, email, address, or emergency contact.
- **Cryptographic Token Rotation on Recovery:** Successful `recover-pass` (requiring mobile number + salted SHA-256 recovery PIN + registration code or exact name) issues a new 256-bit token and replaces `token_hash`, immediately invalidating previously captured screenshots.

## 4. Event Readiness & Activation Safeguard
- Both the Admin UI (`evaluateEventReadiness`) and PostgreSQL trigger `trg_enforce_event_readiness` (`005_roles_and_readiness.sql`) prevent `registration_status` from transitioning to `'open'` unless the edition is published, unarchived, and has confirmed date/time, confirmed route + start/destination endpoints, bilingual organizer branding, contact details, bilingual privacy notice, and required `full_name` & `mobile_number` registration fields.

## 5. Abuse Protection & Immutability
- Database-backed IP rate limiting (`app_private` / `check_rate_limit`) and honeypot rejection in `register-participant` and `recover-pass`.
- Uniqueness constraints prevent duplicate active registrations per `(event_id, mobile_number)`, duplicate attendance check-ins per `participant_id`, and duplicate distributions per `(participant_id, item_type)`.
- `audit_logs` permits `INSERT` only (`UPDATE` and `DELETE` are blocked by RLS).
- Supabase Security Advisor check after migration `005` reported **0 security lints** (`lints: []`).
