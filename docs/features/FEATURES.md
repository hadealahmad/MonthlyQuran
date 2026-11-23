# Feature List (verified against code, v1.7.0)

Legend: ✅ implemented · 🧩 partially / platform-limited

## Core Scheduling
- ✅ 7-station spaced repetition algorithm (`algorithm.js`), offsets `[0, 0, 1, 4, 11, 25, 55]` days
- ✅ Explanatory station helper badges and short interval pills (`0d AM`, `0d PM`, `+1d`, `+4d`, `+11d`, `+25d`, `+55d`) with tooltip explanations
- ✅ Morning/evening session split with configurable boundary hours (`MORNING_HOUR=6`, `EVENING_HOUR=20`)
- ✅ Task prioritization: New → Yesterday → Spaced → Catch-up (`PRIORITY`)
- ✅ Mark/unmark reviews complete per station per date; missed-review tracking
- ✅ Backlog system: overdue detection (2-day threshold), spread over 3/5/7 days, daily capacity of 5 tasks, station-based reprioritization (`backlog.js`)
- ✅ Catch-up task generation for missed stations

## Memorization Setup
- ✅ Multiple unit types: Page, Ayah, Rubu Al-Hizb, Hizb, Juz
- ✅ Partial-page unit size option for `page` mode
- ✅ Big-surah presets on the setup screen (surah metadata from API)
- ✅ Configurable start page and plan length

## Views
- ✅ 2-step guided setup wizard with «وردة السبع» brand mark, quick presets (Juz Amma, Al-Baqarah, Full Quran, Custom), and daily pace picker
- ✅ Simplified 3-tab bottom navigation: **Today**, **Journey**, and **Settings**
- ✅ Today view (inline 7-day week strip, daily progress bar, hero new-memorization cards, review list with gold-to-green 7-station dots, backlog reschedule banner)
- ✅ Unified Journey view with segmented switch between **Progress** (365-day consistency heatmap + 1–7 colored station timelines) and **Calendar** (monthly history of completed/missed/planned reviews)
- ✅ Grouped Settings view (Appearance & Language, Reading & Audio, Daily Reminders, Data Export/Import, About → Credits & Privacy)
- ✅ Modal dialog system for confirmations/editing (`dialog.js`)
- ✅ Last-view persistence between sessions

## Quran Data & In-App Reader
- ✅ Offline 15-line **Madina Mushaf** layout engine (`madina-layout.js`) with sharded JSON text databases (`core/assets/db/*/db-meta.json` + `juz-01..30.json`)
- ✅ Borderless full-screen reader with compact `Surah | Juz | Page` header, pixel-aligned 15-line justification, `015-regular` SVG ayah end rosettes, symbol-safe tokenization (`۞`, `۩`, waqf marks), and uniform viewport scaling across mobile, tablet, extension popup, and desktop
- ✅ **Self-Test Blur Mode**: blur Quran words inside the reader and tap any word to reveal it while keeping ayah rosettes visible
- ✅ Audio recitations and millisecond ayah timing + word highlighting via **MP3Quran.net (API v4)**
- ✅ Audio reciter selection in Settings (8 curated reciters: Husary, Minshawi, Afasy, Abdulbasit, Ghamdi, Hudhaifi, Shuraim, Shatri)
- ✅ Surah metadata via `api.alquran.cloud/v1`, cached in storage with offline fallback

## UX, Accessibility, Brand & Shortcuts
- ✅ Arabic (default, RTL) and English (LTR) UI with full translation dictionary (`i18n.js`, `[data-i18n]` attributes)
- ✅ Light, Dark, and Warm (`sepia`, AA-contrast) Shadcn Zinc themes + gold-to-seal-green 7-station brand ramp (`brand.css`)
- ✅ Offline-bundled Phosphor Duotone icons (`utils/svg.js`) with zero `innerHTML` assignments across `core/js/`
- ✅ Haptic feedback toggle (Android)
- ✅ Desktop & Web keyboard shortcuts:
  - `T`: Jump back to today's schedule
  - `Space`: Toggle continuous audio playback in reading modal
  - `Esc`: Close any open dialog or reading modal
  - `Arrow Left / Right`: Next/previous page in the Madina Mushaf reader (RTL-aware)

## Platform Features
- ✅ PWA: manifest, service worker with versioned cache (`www/sw.js`), favicon set, install prompt
- ✅ Chrome MV3 extension (popup entry point, `_locales` ar/en store listings, alarms-based reminders)
- ✅ Firefox extension (same shell + `browser-polyfill.min.js`)
- ✅ Android app via Capacitor 8 (`com.monthlyquran.app`)
- ✅ Local notifications adapter (web: active-session only; extensions: alarms/background; Android: Capacitor local notifications) 🧩 capability varies by platform
- ✅ Haptics on Android via Capacitor Haptics (toggle in settings) 🧩 no-op elsewhere

## Data Management
- ✅ Export/import all data as JSON (backup & cross-platform migration)
- ✅ Duplicate-item protection via stable item ID pattern (`storage.js → saveItem`)
- ✅ Archive items (`ITEM_STATUS.ACTIVE/ARCHIVED`)

## Build & Release Tooling
- ✅ Core sync to 3 platform destinations (`scripts/sync.js`)
- ✅ Version stamping across manifests, gradle, env.js, service worker cache name (`scripts/version-sync.js`)
- ✅ Extension icon generation + zipped artifacts into `build/` (`scripts/build-extensions.js`)
- ✅ Full one-command build pipeline incl. Android APK (`scripts/build.js`)
- ✅ Android plugin compatibility patcher for bleeding-edge toolchains (`scripts/patch-android-plugins.js`)
- ✅ Release signing scripts (`sign-release-bundle.sh`, `build-and-sign-apk.sh`)
- ✅ Storage-migration & terminology tests (`npm test`, `npm run lint:terminology`)
