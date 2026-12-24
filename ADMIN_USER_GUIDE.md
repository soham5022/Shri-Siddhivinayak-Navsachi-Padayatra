# Admin User Guide — Shri Siddhivinayak Navsachi Padayatra

**Intended Audience:** Authorized **Super Administrators (`super_admin`)** and **Event Administrators (`event_admin`)** of **Apna Foundation, Airoli**.

> [!IMPORTANT]
> Keep public registration strictly **CLOSED** until every item in **Event Readiness** passes and organizer approval is confirmed.

---

## 1. Signing In & Switching Languages

1. Open **`/login`** (via the lock icon at the bottom of any public page footer).
2. Enter your authorized staff email and password and click **Sign In**.
3. Toggle between **मराठी** and **EN** anytime in the top header; all Admin tables, labels, forms, and exports update cleanly.
4. Use the sidebar switcher **Active Workspace Edition** to switch between `2027` and archived or cloned future editions.

---

## 2. Managing Official Content Without Modifying Code

Inside **`/admin`**, every public section is editable live:

| Tab | What Organizers Control Here |
| --- | --- |
| **Overview & Analytics** | Confirmed/pending/cancelled registration totals, attendance check-in rate, badge/coupon counters, locality/age breakdown, and compact Google Sheets Sync status widget. |
| **Event Readiness** | Live checklist covering confirmed date/time, official route, branding, required registration fields, contact details, privacy notice, schedule, guidelines, volunteer accounts, and dry-run verification timestamps. |
| **Participants & Export** | Search/filter participants by registration ID, name, mobile, status, or attendance; update registration status; record corrections; and export **.xlsx (Excel)** or **UTF-8 CSV** (restricted strictly to Admins). |
| **Annual Editions** | *(Super Admin only)* Create blank or cloned future editions (`padayatra-2028`), carry forward non-sensitive settings/forms/routes without copying participant PII, publish/unpublish, and archive completed editions. |
| **Event & Contact Info** | Update Marathi/English titles, taglines, promo banner, approved event date & time (`Asia/Kolkata` handled automatically internally), organizer & founder identity, primary contact (`+91 8433716465`), optional secondary contact & WhatsApp toggle, privacy notice, **Data Retention Days (`365`)**, and optional Badge/Coupon tracking toggles. |
| **Registration Fields** | Mark fields required or optional, reorder fields, configure **Radio/Select** options (`Male`/`Female`), and customize placeholders. Aadhaar/PAN/Passport keys are blocked automatically. |
| **Route & Schedule** | Update distance (`28.1 km`), duration estimates, Google Maps route link, intermediate stops/milestones, programme schedule order & times, and official confirmation toggles (`route_confirmed`, `schedule_confirmed`). |
| **Announcements / Guidelines / FAQs** | Publish pinned announcements, category guidelines, and searchable FAQs in Marathi & English. |
| **Committee & Photography** | Upload official invitation poster (`poster_published`), replace centralized photo slots (hero, founder cutout, route map, temple photos, foundation logo, social OG image), tune **Hero Focal Point**, toggle **Public Section Visibility**, and maintain committee rosters. |
| **Gallery & Albums** | Create year-wise albums, drag-and-drop multiple JPG/PNG/WebP images with automatic WebP compression + thumbnailing + EXIF location removal, stage drafts privately (`padayatra-gallery-private`), select album covers & homepage featured shots, reorder photos, edit bilingual captions, bulk publish/unpublish, or permanently delete. |
| **Google Sheets Sync** | Connect a private Google Spreadsheet (`Registrations` & `Event Summary`), run **Test Connection**, process pending outbox jobs, retry failures, reconcile records, and open the connected spreadsheet. |
| **Volunteers & Staff** | View active staff; `super_admin` and `event_admin` can create/toggle restricted **`volunteer`** accounts (with assigned checkpoint), while only `super_admin` manages `event_admin` / `super_admin` accounts. |
| **Audit Logs** | Inspect immutable append-only administrative, sandbox, sync, and registration actions. |

---

## 3. Registration Control Centre & Secure Sandbox (`/admin/settings/registration`)

Before opening registration to devotees, run a complete dry run with zero impact on live statistics:

1. Click **Registration Control Centre** in the `/admin` header (or open **`/admin/settings/registration`**).
2. Review the current mode (`CLOSED`, `TEST`, or `LIVE`) — never toggle `LIVE` prematurely.
3. Click **Enable Test Mode (`TEST`)** — `/register` remains closed to public devotees.
4. Click **Start Test Registration** (**`/admin/testing/registration`**) to submit synthetic devotees (or click **Fill Sample Data**). This generates **`TEST-SSNP-2027-xxxxx`** IDs, watermarked **`TEST PASS — NOT VALID FOR ENTRY`** passes, printable A5 PDFs, and **`TEST_Registrations`** sheet sync entries.
5. Scan test passes using the integrated **Test QR Scanner** or run the 14-check verification matrix inside **End-to-End Testing Centre**.
6. Click **Clear Test Data** and type **`CLEAR TEST DATA`** to safely purge test rows without affecting official records.
7. Only when ready for public devotees, verify **Event Readiness** passes and click **Open Public Registration (`LIVE`)**.
