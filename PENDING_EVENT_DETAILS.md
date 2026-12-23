# Pending Official Event Details & Assets (Provisional Gating Policy)

Details from the supplied 21st Edition sample poster and previous Google Form have been pre-populated in `padayatra-2027` strictly as **provisional configuration** (`events`, `event_settings`, `registration_fields`, `event_schedule`, `route_stops`). Nothing provisional is displayed as confirmed or open to the public until approved by an authorized Administrator in `/admin`.

## Required Approvals Before Opening Public Registration

| Item | Current Status | Where Organizer Approves / Configures It |
| --- | --- | --- |
| **Event Date & Start Time Approval** | Provisional date seeded (`Saturday, 13 November 2027, 6:00 PM IST`, `date_confirmed = false`) — countdown & public date remain hidden | `/admin` → **Event & Contact Info** (verify date/time in `Asia/Kolkata` and check `Official Event Date Confirmed`) |
| **Official Route Approval** | Endpoints seeded (`Sector 5, Airoli` → `Prabhadevi, Dadar`); `route_confirmed = false`, stops/distances hidden | `/admin` → **Route & Schedule** (add approved stops if needed and check `Official Route Confirmed`) |
| **Programme Schedule Approval** | Outline seeded (`Ganesh Pooja`, `Prasad`, `Padayatra Arambh`, zero individual clock times); `schedule_confirmed = false` | `/admin` → **Route & Schedule** (review sequence / assign times if applicable and check `Schedule Confirmed`) |
| **Primary Contact, Helpline & Email** | Primary supplied number seeded (`+91 8433716465`); secondary `+91 8976571622` kept **unpublished**; WhatsApp unconfirmed | `/admin` → **Event & Contact Info** (confirm WhatsApp support or secondary helpline, add official email if desired) |
| **Privacy Notice & Registration Form Review** | Seeded with the 5 Google Form fields (`full_name`, `gender` [Male/Female], `age`, `mobile_number`, `address`) + minor guardian workflow | `/admin` → **Registration Fields** (adjust gender options, address granularity, or required toggles) |
| **Production Super Admin & Volunteer Accounts** | Zero auth users provisioned (`0` staff accounts) | Follow [DATABASE_SETUP.md](DATABASE_SETUP.md) to bootstrap `super_admin`, then create volunteers in `/admin` → **Volunteers & Staff** |
| **Registration & QR Dry-Run Sign-Off** | Pending (`registration_tested_at = NULL`, `qr_verification_tested_at = NULL`) | `/admin` → **Event Readiness** → complete team test and click **Mark Test Verified** |

## Pending Authentic Photography & Branding Assets

All asset slots are centralized in [src/config/assets.ts](src/config/assets.ts) and editable directly via `/admin` → **Website Appearance** or **Committee & Gallery** without code changes:

| Asset Slot | Current Status | Notes |
| --- | --- | --- |
| **Official 21st Edition Invitation Poster** | `poster_published = false` (displays "Coming Soon" publicly) | Upload final approved poster image and enable **Approve & Publish Official Invitation Poster Publicly** |
| **Hero / Pooja / Devotee Photography Slots** | Hero default active (`hero_focal_point = 'right'`); Pooja & Devotee accent slots optional (`NULL`) | Replace Hero or add authentic Pooja/Aarti & Devotee Saffron Flag photos in **Website Appearance** |
| **Founder Portrait (`Shri Anand Kamat`)** | Architectural placeholder frame | Upload authentic portrait in **Centralized Photography Slots** |
| **Starting Temple Photo (`Sector 5, Airoli`)** | Architectural lotus frame | Upload authentic temple photo in **Centralized Photography Slots** |
| **Destination Temple Photo (`Prabhadevi, Dadar`)** | Architectural lotus frame | Upload authentic temple photo in **Centralized Photography Slots** |
| **Apna Foundation Official Logo** | Ornamental Kalash/Crest fallback | Upload official foundation logo in **Centralized Photography Slots** |
| **Year-Wise Gallery Photographs** | `0` gallery rows (section stays hidden) | Upload authentic Padayatra photos with year tags (`edition_year_label`) |
| **Organizing Committee Roster** | Pending verified names (`committee_confirmed = false`) | Add verified members in `/admin` → **Committee & Photography** |
