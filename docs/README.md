# MonthlyQuran Documentation

A multi-platform Quran memorization tracker built on a 7-station spaced repetition algorithm.
**Current version:** 1.7.0 · **Stack:** Vanilla JS (ES6, no framework), CSS custom properties, 15-line Madina Mushaf engine, Capacitor 8.

## Documentation Map

```
docs/
├── README.md                 ← You are here
├── architecture/
│   ├── ARCHITECTURE.md       Core-first architecture, module map, data flow
│   ├── ABSTRACT.md           Design rationale for the "write once, sync everywhere" model
│   └── DATA_SCHEMA.md        Storage keys, config & item schemas, review tracking format
├── features/
│   ├── FEATURES.md           Feature checklist verified against the codebase
│   └── MemorizationRules.md  The science & 7-station algorithm behind the app
├── development/
│   ├── DEVELOPMENT.md        Dev setup, conventions, how to run on dev
│   ├── SYNC_PROCESS.md       Core sync + build pipeline (sync.js → build.js)
│   └── RELEASE.md            Versioning, signing, distribution channels
├── platforms/
│   ├── ANDROID_GUIDE.md      Capacitor/Android workflow & troubleshooting
│   └── EXTENSIONS.md         Chrome & Firefox extension shells and manifests
└── design/
    └── STYLING.md            Theme system, design tokens, typography, i18n/RTL
```

## Project Structure (as of v1.7.0)

```
/
├── core/                   # ★ SINGLE SOURCE OF TRUTH — all shared code
│   ├── js/                 #   app, algorithm, storage, ui, calendar, backlog,
│   │   │                   #   dialog, components, constants, i18n, theme,
│   │   │                   #   quran-api, madina-layout, env
│   │   ├── adapter/        #   storage.js + notifications.js platform adapters
│   │   └── utils/          #   debounce, logger, svg (Phosphor Duotone), haptics
│   ├── css/                #   fonts, themes, madina-mushaf, components,
│   │   │                   #   styles, navigation, brand
│   │   └── ...
│   └── assets/             #   fonts (Hafs, AmiriQuran, IBM Plex Sans Arabic,
│       │                   #   Scheherazade New, Amiri), db/ (Madina05 shards
│       │                   #   with db-meta.json + juz-01..30.json), icon.png
├── www/                    # PWA build output (core synced here) + favicon + og-image.png + sw.js + manifest.json
├── chrome/                 # Chrome MV3 extension shell (manifest, popup, icons, _locales; src/core = synced copy)
├── firefox/                # Firefox extension shell (manifest, popup, icons, browser-polyfill; src/core = synced copy)
├── android/                # Capacitor Android native project (adaptive icons + synced web bundle)
├── scripts/                # Build, sync, signing & test suites (npm test)
├── build/                  # Zipped extension artifacts per version (chrome-x.x.x.zip, firefox-x.x.x.zip)
└── docs/                   # This documentation folder (+ docs/design/brand/ identity assets)
```

## Quick Links

- **Run in dev:** see [development/DEVELOPMENT.md](development/DEVELOPMENT.md)
- **How syncing works:** see [development/SYNC_PROCESS.md](development/SYNC_PROCESS.md)
- **Storage format / data model:** see [architecture/DATA_SCHEMA.md](architecture/DATA_SCHEMA.md)
- **What the 7 stations are:** see [features/MemorizationRules.md](features/MemorizationRules.md)

> **Note:** The root `README.md` is maintained separately. Files under `_backup/docs/` are historical and superseded by this folder.
