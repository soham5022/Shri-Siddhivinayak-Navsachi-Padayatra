# Pending Official Event Details & Assets (Provisional Gating Status)

> Last synced with live Supabase project `vrxxuncjzqnoeiknqwpf` (`2026-12-24`). Public registration remains strictly **`CLOSED`** (`registration_status = 'coming_soon'`) until the organizer explicitly approves **LIVE** opening in `/admin/settings/registration`.

## 1. Current Live Event Configuration (`padayatra-2027`)

| Item | Current Live Status | Organizer Action / Where Managed |
| --- | --- | --- |
| **Registration Mode** | `CLOSED` (`registration_status = 'coming_soon'`) | Kept locked until Readiness passes & organizer clicks **Open Public Registration (LIVE)** in `/admin/settings/registration` |
| **Event Date & Start Time** | **Approved in DB (`date_confirmed = true`)**: Organizer-updated live schedule (`2027-02-13` `18:00` IST — `Saturday, 13 February 2027 • 6:00 PM onwards`), countdown active | Editable anytime under `/admin` → **Event & Contact Info** |
| **Pre-Fix Test Entry (`SSNP-2027-00001`)** | `1` diagnostic record captured before the autofill fix (`SSNP-2027-00001`) | Review and cancel/remove inside `/admin` → **Participants & Export** if not a genuine devotee registration |
| **Historical Photo Gallery (`gallery`)** | `24` organizer-uploaded authentic photos published (`padayatra-media`, `gallery_albums = 0`) | Optionally organize uploaded photos into named year-wise albums inside `/admin` → **Gallery & Albums** |
| **Official Route Approval** | `28.1 km`, `Approx. 6 hours 24 minutes`, reference screenshot (`padayatra-route-reference.webp`), and 8-point map corridor displayed as approximate estimates (`route_confirmed = false`); official stops unconfirmed | Add confirmed stops/halting timings and toggle **Official Route Confirmed** in `/admin` → **Route & Schedule** when finalized |
| **Programme Schedule Approval** | Outline active (`Ganesh Pooja`, `Prasad`, `Padayatra Arambh`, zero unverified per-step clock times; `schedule_confirmed = false`) | Confirm individual step timings when finalized in `/admin` → **Route & Schedule** |
| **Contact, Secondary Helpline & WhatsApp** | Primary supplied contact `+91 8433716465` active; secondary `+91 8976571622` kept **unpublished**; WhatsApp link unconfirmed | Update or publish under `/admin` → **Event & Contact Info** |
| **Privacy & Data Retention** | Dedicated `/privacy` page active with default bilingual privacy notice & `data_retention_days = 365` | Customize under `/admin` → **Event & Contact Info** |
| **Google Sheets Credentials & Sync** | Outbox & Edge Worker (`google-sheets-sync` v3) deployed; `gsheet_enabled = false` awaiting secrets & private Sheet ID | Follow [GOOGLE_SHEETS_SETUP.md](GOOGLE_SHEETS_SETUP.md) |
| **Production Staff Roster** | Primary `super_admin` account provisioned in Auth; checkpoint `volunteer` accounts pending | Create restricted volunteer accounts under `/admin` → **Volunteers & Staff** |
| **Auth Leaked Password Protection** | Currently disabled in Supabase Auth Dashboard (`WARN` in security advisors) | Enable **Leaked Password Protection** under Supabase Dashboard → Authentication → Password Security |

## 2. Authentic Photography & Asset Slots (`src/config/assets.ts`)

| Asset Slot | Current Status | Where Replaceable |
| --- | --- | --- |
| **Hero Siddhivinayak Photograph** | Official supplied `/images/siddhivinayak-hero.webp` (`1672x941`, focal `'center 42%'`) live | `/admin` → **Committee & Photography** |
| **Founder Portrait (`Shri Anand Kamat`)** | Supplied `/images/anand-kamat-founder.webp` live | Replace with higher-resolution original portrait when available |
| **Reference Route Map Preview** | Supplied `/images/padayatra-route-reference.webp` live | Replaceable in **Centralized Photography Slots** |
| **Official Invitation Poster** | `poster_published = false` (displays Coming Soon publicly) | Upload final poster & check **Approve & Publish** |
| **Foundation Logo & Temple Sanctuary Photos** | Ornamental motifs / fallback framing (`foundation_logo_url`, `start_temple_image_url`, `destination_temple_image_url`) | Upload official images in **Centralized Photography Slots** |
| **Organizing Committee Roster** | Pending verified names (`committee_confirmed = false`) | Add verified members in `/admin` → **Committee & Photography** |
