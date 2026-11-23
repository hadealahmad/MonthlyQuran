# Styling, Brand Identity & Design Guidelines (v1.7.0)

## Brand Marks & Assets

All canonical brand assets live in [`docs/design/brand/`](brand/):

- **Primary Mark — «وردة السبع» (Seven-Petal Rose)**: Seven rounded teardrop petals representing the 7 review stations, with the top seal petal («الختم الشهري») in seal green (`--brand-seal`). Files: `mq-mark-light.svg`, `mq-mark-dark.svg`, and bilingual lockups `mq-lockup-bilingual-light.svg` / `mq-lockup-bilingual-dark.svg`.
- **Secondary Mark — «فاصل الرسوخ» (Strata Bookmark)**: Used for reading / resume cues (`mq-bookmark-light.svg`, `mq-bookmark-dark.svg`).
- **App Icon**: Flat white seven-petal rose with a green seal petal on a solid Zinc-950 (`#09090B`) tile across PWA (`www/favicon/`), Chrome (`chrome/icons/`), Firefox (`firefox/icons/`), and Android adaptive mipmaps (`android/app/src/main/res/mipmap-*/`).
- **Social / Open Graph**: `og-image.png` (also deployed at `www/og-image.png`) and `github-social.png`.
- **Color Spec**: `palette.json` documents exact hex/HSL values and WCAG contrast ratios.

## Design Tokens

All colors are **HSL channel triplets** in CSS custom properties (`core/css/themes.css` and `core/css/brand.css`), following default **Shadcn Zinc** light, dark, and warm (`sepia`) themes, consumed via `hsl(var(--token))`. Page `theme-color` is `#09090b`.

### Core Surface & UI Tokens (`themes.css`)

| Token | Purpose |
|---|---|
| `--background` / `--foreground` | Page background / default text |
| `--card` / `--card-foreground` | Card surfaces |
| `--popover` / `--popover-foreground` | Menus/dialogs |
| `--primary` / `--primary-foreground` | Primary actions |
| `--secondary` / `--secondary-foreground` | Secondary elements |
| `--muted` / `--muted-foreground` | De-emphasized text/surfaces (darkened in `sepia` via `brand.css` for AA contrast) |
| `--accent` / `--accent-foreground` | Accents/highlights |
| `--destructive` / `--destructive-foreground` | Errors/danger actions |
| `--success` / `--success-foreground` | Completed states |
| `--border`, `--input`, `--ring` | Full-perimeter outlines, form inputs, focus rings |

### 7-Station Brand Ramp (`brand.css`)

Rather than a rainbow spectrum, stations 1–7 use a **two-hue gold-to-seal-green progression** (each page starts gold on initial memorization and ripens into seal green at station 7):

| Token | Light | Dark | Warm (`sepia`) |
|---|---|---|---|
| `--brand-seal` / `--station-7` | `142.1 76.2% 36.3%` (`#16A34A`) | `141.9 69.2% 58.0%` (`#4ADE80`) | `142.4 71.8% 29.2%` (`#15803D`) |
| `--station-1` .. `--station-6` | Amber-600 → Green-600 ramp | Amber-400 → Green-400 ramp | Amber-700 → Green-700 ramp |

Applied to `.station-dots .station-dot` on Today rows and `.timeline-item-stations .station-indicator` on the Journey screen.

**Rule:** Never hard-code colors—always use tokens so Light, Dark, and Warm (`sepia`) themes remain consistent.

## Stylesheet Load Order

All shared stylesheets live in `core/css/` and must load in this order:

1. `fonts.css` — `@font-face` declarations
2. `themes.css` — Light, Dark, and Warm (`sepia`) Shadcn Zinc tokens
3. `madina-mushaf.css` — 15-line Madina Mushaf reader & Self-Test Blur styles
4. `components.css` — Reusable component styles (cards, buttons, toggles, setup presets, week strip, task rows)
5. `styles.css` — Global/base layout and `.hidden` utility
6. `navigation.css` — 3-tab bottom navigation bar & view visibility
7. `brand.css` — Brand overrides (gold-to-green station ramp, seal-green duotone icon tint, full-perimeter borders, AA sepia contrast, `.brand-mark-svg`)

## Typography

Arabic-first UI and authentic Quranic typography via offline-bundled fonts (`core/assets/fonts/`):

| Font | Use |
|---|---|
| **IBM Plex Sans Arabic** (Regular / Bold) | All UI text (Arabic + Latin) and ayah rosette numerals |
| **Hafs** (`Hafs.woff2`) | Primary 15-line Madina Mushaf reader font (`24px` canonical anchor) |
| **Amiri Quran** (`AmiriQuran.woff2`) | Secondary Mushaf font option |
| **Amiri Regular** / **Scheherazade New** | Fallback Quranic typography |

## Iconography

- All UI icons use **Phosphor Duotone (`ph:*-duotone`)**, bundled offline in `core/js/utils/svg.js` (constructed with `document.createElementNS`—zero `innerHTML`).
- `brand.css` tints the soft duotone layer (`[opacity]`) on `.nav-tab` and `.btn-icon` icons with `hsl(var(--brand-seal))`.
- Buttons with icon + text use flex `gap` so spacing automatically adapts to both RTL and LTR.

## Internationalization & RTL

- Default language: **Arabic** (`dir="rtl"`); English (`dir="ltr"`) available via `i18n.js`.
- All static text uses `data-i18n="key"` attributes populated at runtime.
- Use logical CSS properties (`margin-inline`, `padding-inline`, `inset-inline`, `border-inline-start`) so RTL and LTR layouts stay symmetrical.
- Extension store listings also ship `ar`/`en` locale files (`_locales/`).
