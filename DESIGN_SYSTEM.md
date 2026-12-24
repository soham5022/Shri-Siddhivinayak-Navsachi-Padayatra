# Design System Lock — Shri Siddhivinayak Navsachi Padayatra (`v1.0.0-rc.1`)

All visual tokens, typography rules, surfaces, motifs, and responsive layouts are centralized in [src/index.css](src/index.css) and [src/config/assets.ts](src/config/assets.ts) and locked for the `1.0.0-rc.1` release candidate.

## 1. Colour Palette Tokens (`@theme` in `src/index.css`)

| Token | CSS Variable | Hex | Intended Surface / Role |
| --- | --- | --- | --- |
| Royal Maroon | `--color-royal-maroon` | `#450609` | Primary headers, footer, pass sanctum banner, primary borders |
| Deep Maroon | `--color-maroon` | `#650E1B` | Secondary devotional surfaces, closed/sandbox callouts |
| Temple Gold | `--color-gold` | `#D4AF37` | Ornamental borders, dividers, crest lines, secondary badges |
| Muted Gold | `--color-gold-muted` | `#A68425` | Subtle structural borders and ledger separators |
| Sacred Saffron | `--color-saffron` | `#F58220` | Active accents, open CTA highlight, devotional dividers |
| Deep Saffron | `--color-saffron-deep` | `#B54D06` | Accessible eyebrow text (`>= 4.5:1` contrast on ivory surfaces) |
| Divine Ivory | `--color-ivory` | `#FFF5DF` | Main page paper ground, contrast light typography on maroon |
| Warm Ivory | `--color-ivory-warm` | `#F6E4BE` | Card panels, credential boxes, parchment shading |
| Deep Brown | `--color-brown` | `#160B07` | High-contrast body ink, hero lower plinth base |
| Muted Brown | `--color-brown-muted` | `#4D352B` | Supporting body text on ivory/cream surfaces |

## 2. Bilingual Typography System

- **Marathi (`html[lang="mr"]`):**
  - Headings (`.font-display`): `Tiro Devanagari Marathi`, `Noto Sans Devanagari`, `serif` (`line-height: 1.38`)
  - Body text: `Noto Sans Devanagari`, `system-ui`, `sans-serif` (`line-height: 1.75`)
- **English (`html[lang="en"]`):**
  - Headings (`.font-display`): `Cormorant Garamond`, `Georgia`, `serif` (`line-height: 1.15`)
  - Body text: `Inter`, `system-ui`, `sans-serif` (`line-height: 1.65`)
- **Devanagari Safe Padding (`.devanagari-safe`):** `padding-top: 0.08em; padding-bottom: 0.08em;` preventing matra/velanti clipping across tight badges and buttons.

## 3. Sacred Motifs & Borders

- Architectural temple corner filigrees (`TempleCornerOrnament`), Kalash (`SacredKalashCrest`), Om emblem (`SacredOmCrest`), Lotus medallion (`LotusMedallion`), symmetric horizontal divider (`SacredDivider`), and 21st Edition crest (`TwentyOneEditionCrest`) in [src/components/SacredMotifs.tsx](src/components/SacredMotifs.tsx).
- Double-gold framed manuscript boxes via `.temple-ornamental-frame` and subtle warm radial surfaces via `.temple-paper-surface`.
- **Hero Photography Governance:** [siddhivinayak-hero.webp](public/images/siddhivinayak-hero.webp) (`1672x941`, natural gold/marigold hues untouched) anchors the `#home` Hero using configurable `hero_focal_point` (`center 42%` default) with localized bottom edge gradients so the central deity murti remains completely unobstructed on both mobile and desktop.

## 4. Form, Button & Accessibility Standards

- Interactive targets maintain minimum `44px–48px` height/touch target areas (`min-h-[44px]`, `min-h-[46px]`, `min-h-[48px]`).
- Focus rings use `:focus-visible { outline: 2px solid #F58220; outline-offset: 3px; }`.
- Respects `@media (prefers-reduced-motion: reduce)` and global `<MotionConfig reducedMotion="user">` across transitions and entrance reveals.
- Print stylesheet (`@media print`) formats `.print-pass-container` cleanly on A5 portrait paper (`size: A5 portrait; margin: 10mm`) while hiding `.no-print` buttons and navigation.

## 5. Responsive Breakpoints Tested

- Mobile Small (`360px`), Mobile Standard (`390px`), Mobile Large (`430px`)
- Tablet (`768px`)
- Small Desktop (`1024px`)
- Desktop (`1440px`)
- Large Desktop (`1920px`)

## 6. Feature Freeze Governance

Under `v1.0.0-rc.1`, core visual components, palette tokens, form field layouts, and pass designs are locked. Permitted future changes without redesign:

1. Organizer-controlled copy, dates, schedule rows, route stops, announcements, and FAQs via `/admin`.
2. Official photograph uploads into centralized slots or year-wise gallery albums (`Gallery & Albums`).
3. Registration mode transitions (`CLOSED` ↔ `TEST` ↔ `LIVE`) in `/admin/settings/registration`.
4. Bug fixes and security updates.
