# Release Notes — Shri Siddhivinayak Navsachi Padayatra 2027 (`v1.0.0-rc.1`)

**Release Candidate Date:** 2026-12-24  
**Version:** `1.0.0-rc.1`

## Highlights

1. **Official Hero Photography & Refinement:**
   - Integrated supplied [siddhivinayak-hero.webp](public/images/siddhivinayak-hero.webp) (`1672x941`, default `hero_focal_point = 'center 42%'`), localized lower gradient plinth so Ganpati Bappa stays clear on desktop and mobile, prominent bilingual organizer badge (`Apna Foundation, Airoli (Registered)` / `अपना फाउंडेशन, ऐरोली आयोजित (रजि.)`) above the hero headline, corrected emblem labels (`21st Edition` in English and `वर्ष २१ वे` in Marathi), removed superseded hero files, and fixed fallback provisional date labeling (`"Padayatra Date"` prior to confirmation).
2. **Human-Readable Bilingual Dates (`dateUtils.ts`):**
   - Renders `Saturday, 13 November 2027 • 6:00 PM onwards` and `शनिवार, १३ नोव्हेंबर २०२७ • सायंकाळी ६ वाजल्यापासून` using `Asia/Kolkata` internally with zero exposed technical timezone strings.
3. **Registration Autofill & Digital Pass Fixes:**
   - Resolved browser Password Manager autofill overwriting participant names with saved emails ([RegistrationFormBody.tsx](src/components/RegistrationFormBody.tsx)), rejected email/URL values in `full_name` (`INVALID_FULL_NAME` on client + `register-participant` `v6` + `recover-pass` `v4`), and redesigned [DigitalPassCard.tsx](src/components/DigitalPassCard.tsx) & A5 [passPdf.ts](src/lib/passPdf.ts) with clean 7-field credentials and pure-white QR quiet zone.
4. **Padayatra Memories & Gallery Module (`/gallery` & `AdminGalleryTab`):**
   - Added migration `013_gallery_albums_and_photos.sql` (`gallery_albums`, private bucket `padayatra-gallery-private`), client-side WebP compression + thumbnailing + EXIF stripping ([imageOptimizer.ts](src/lib/imageOptimizer.ts)), homepage curation ([GallerySection.tsx](src/components/GallerySection.tsx)), dedicated `/gallery` lightbox archive ([GalleryPage.tsx](src/pages/GalleryPage.tsx)), and drag-and-drop Admin management.
5. **Privacy Policy (`/privacy`), Retention Settings, Hero Visibility Controls & Safe PWA/SEO:**
   - Applied migration `014_data_retention_and_indexes.sql` adding `data_retention_days` & covering FK indexes, wired `section_visibility` & `hero_focal_point` controls in Admin [AdminMediaCommitteeTab.tsx](src/components/admin/AdminMediaCommitteeTab.tsx), added [PrivacyPolicyPage.tsx](src/pages/PrivacyPolicyPage.tsx), dynamic [SeoHead.tsx](src/components/SeoHead.tsx) (excluding unapproved dates from JSON-LD), [robots.txt](public/robots.txt), [sitemap.xml](public/sitemap.xml), [manifest.webmanifest](public/manifest.webmanifest), and safe [sw.js](public/sw.js) (zero caching of Admin/Volunteer/Participant routes).
6. **Auth Stability & Full Documentation Suite:**
   - Fixed [AuthContext.tsx](src/context/AuthContext.tsx) session refresh loop (`authSessionStability.test.tsx`) and finalized all `14` documentation files including [ADMIN_USER_GUIDE.md](ADMIN_USER_GUIDE.md), [VOLUNTEER_USER_GUIDE.md](VOLUNTEER_USER_GUIDE.md), and Backup/Recovery procedures.
