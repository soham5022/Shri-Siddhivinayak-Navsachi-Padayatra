# Pending Official Event Details (Missing Information Policy)

Per project policy, **no dates, schedules, routes, committee names, phone numbers, email addresses, guidelines, FAQs, or statistics have been fabricated**. The platform keeps `padayatra-2027` safely gated (`registration_status = 'coming_soon'`, `date_confirmed = false`) and hides unconfirmed sections automatically until configured in `/admin`.

## Required Before Opening Public Registration (Essential Readiness Gates)

| Item | Current Status | Where Organizer Configures It |
| --- | --- | --- |
| **Official Event Date & Start Time** | Pending (`date_confirmed = false`, `event_date = NULL`) | `/admin` -> **Event & Contact Info** (`Official Event Date Confirmed` + date/time picker) |
| **Official Confirmed Route & Stops** | Reference start/destination endpoints only (`route_confirmed = false`) | `/admin` -> **Route & Schedule** (verify/update start, halts, destination & check `Official Route Confirmed`) |
| **Official Helpline Phone & Email** | Pending (`contact_phone = NULL`, `contact_email = NULL`) | `/admin` -> **Event & Contact Info** (at least one of Helpline Phone or Email + Office Address / WhatsApp channel) |
| **Bilingual Privacy Notice Confirmation** | Seeded default text present | `/admin` -> **Event & Contact Info** -> review & save final Marathi/English Privacy Notice |

## Recommended Content Before Public Launch

| Item | Current Status | Where Organizer Configures It |
| --- | --- | --- |
| **Programme Schedule Timings** | Empty (`schedule_confirmed = false`) | `/admin` -> **Route & Schedule** |
| **Devotee Guidelines** | Empty | `/admin` -> **Guidelines & FAQs** |
| **FAQs** | Empty | `/admin` -> **Guidelines & FAQs** |
| **Organizing Committee Roster** | Foundation info present (`Apna Foundation, Airoli`), individual names pending (`committee_confirmed = false`) | `/admin` -> **Committee & Gallery** |
| **Authentic Padayatra Gallery Photos** | Hidden (`0` photos; only real photographs allowed) | `/admin` -> **Committee & Gallery** (upload JPG/PNG/WebP <= 5 MB) |
| **Official Announcements** | Empty (section hides automatically when none active) | `/admin` -> **Announcements** |
| **Production Super Admin & Volunteer Accounts** | None provisioned yet (`0` auth users) | Initial SQL bootstrap in [DATABASE_SETUP.md](DATABASE_SETUP.md), then `/admin` -> **Volunteers & Staff** |
| **Official Registration Test & QR Drill Sign-off** | Pending (`registration_tested_at = NULL`, `qr_verification_tested_at = NULL`) | `/admin` -> **Event Readiness** (click **Mark Test Verified** after team dry-run) |
