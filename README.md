<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/design/brand/mq-lockup-bilingual-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="docs/design/brand/mq-lockup-bilingual-light.svg">
    <img alt="Monthly Quran — القرآن الشهري" src="docs/design/brand/mq-lockup-bilingual-light.svg" height="96">
  </picture>
</p>

<p align="center">
  <a href="https://community.itqan.dev/d/125"><img src="data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI4MCIgaGVpZ2h0PSIyMCI+PGcgZmlsbD0iI2ZmZiI+PHJlY3Qgd2lkdGg9IjQwIiBoZWlnaHQ9IjIwIiBmaWxsPSIjMTBiOTgxIi8+PHJlY3QgeD0iNDAiIHdpZHRoPSI0MCIgaGVpZ2h0PSIyMCIgZmlsbD0iIzFlMjkzYiIvPjx0ZXh0IHg9IjIwIiB5PSIxNCIgZm9udC1mYW1pbHk9Im1vbm9zcGFjZSIgZm9udC1zaXplPSIxMCIgZm9udC13ZWlnaHQ9ImJvbGQiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZpbGw9IiNmZmYiPml0cWFuPC90ZXh0Pjx0ZXh0IHg9IjYwIiB5PSIxNCIgZm9udC1mYW1pbHk9Im1vbm9zcGFjZSIgZm9udC1zaXplPSIxMCIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZmlsbD0iI2Y4ZmFmYyI+2YbYp9mC2LQ8L3RleHQ+PC9nPjwvc3ZnPg==" alt="itqan: ناقش"></a>
</p>

<p align="center">
  <a href="https://play.google.com/store/apps/details?id=com.monthlyquran.app">
    <img src="https://img.shields.io/badge/Google_Play-414141?style=for-the-badge&logo=google-play&logoColor=white" alt="Get it on Google Play" height="50">
  </a>
  &nbsp;&nbsp;
  <a href="https://chromewebstore.google.com/detail/djhcclihfkoijibblmhgfoomibieokma?utm_source=item-share-cb">
    <img src="https://img.shields.io/badge/Chrome_Web_Store-4285F4?style=for-the-badge&logo=google-chrome&logoColor=white" alt="Available on Chrome Web Store" height="50">
  </a>
  &nbsp;&nbsp;
  <a href="https://addons.mozilla.org/en-US/firefox/addon/monthly-quran-%D8%A7%D9%84%D9%82%D8%B1%D8%A2%D9%86-%D8%A7%D9%84%D8%B4%D9%87%D8%B1%D9%8A/">
    <img src="https://img.shields.io/badge/Firefox_Add--ons-FF7139?style=for-the-badge&logo=firefox-browser&logoColor=white" alt="Get the Firefox Add-on" height="50">
  </a>
  &nbsp;&nbsp;
  <a href="https://hadealahmad.github.io/MonthlyQuran/">
    <img src="https://img.shields.io/badge/Web_App-0078D4?style=for-the-badge&logo=pwa&logoColor=white" alt="Open Web App" height="50">
  </a>
</p>

---

A simple, cross-platform application for tracking Quran memorization using a spaced repetition system. The app helps you follow a 7-station review schedule based on memory retention principles.

It is available as:
- **PWA (Progressive Web App)** for any browser.
- **Chrome Extension** for desktop workflow.
- **Firefox Add-on** for privacy-focused browsing.
- **Android App** for mobile experience.

## What It Does

The application tracks your daily memorization tasks and automatically schedules reviews at specific intervals. Each unit you memorize goes through 7 review stations over approximately 55 days, helping move content from short-term to long-term memory.

## Architecture: "Write Once, Sync Everywhere"

This project uses a unified codebase located in `core/`.
- **`core/`**: Contains all logic (`js`), structure (`html` logic), styles (`css`), and assets.
- **`chrome/`, `firefox/`, `www/`**: Platform wrappers that receive code from `core/`.
- **`scripts/`**: Build and synchronization tooling.

For a detailed deep-dive on the architecture and how to replicate it, read [docs/architecture/ARCHITECTURE.md](docs/architecture/ARCHITECTURE.md) and [docs/architecture/ABSTRACT.md](docs/architecture/ABSTRACT.md).

## Getting Started (Development)

### Prerequisites
- Node.js (v18+)
- NPM
- (Optional) Android SDK for mobile builds

### One-Command Build
To build the project for **ALL** platforms at once:
```bash
npm run build
```
This command will:
1. Sync the version numbers across all manifests and config files.
2. Sync the `core/` code to all platform directories.
3. Package the Chrome Extension (`build/chrome-x.x.x.zip`).
4. Package the Firefox Extension (`build/firefox-x.x.x.zip`).
5. Sync the Android Capacitor project and build the APK (`android/app/build/outputs/apk/debug/app-debug.apk`).

### Running the Android App
To launch the Android emulator without opening Android Studio:
```bash
npm run android:run
```
*Note: Ensure `ANDROID_HOME` is set in your environment or editing the script.*

## Project Structure

```
/
├── core/                  # SINGLE SOURCE OF TRUTH (Edit code here!)
│   ├── js/                # Shared Logic & Adapters
│   ├── css/               # Shared Styles
│   └── assets/            # Shared Icons
├── chrome/                # Chrome Extension Wrapper
├── firefox/               # Firefox Extension Wrapper
├── www/                   # Web/PWA Wrapper (build output)
├── android/               # Native Android Project (Capacitor)
└── scripts/               # Automation Scripts
```

Full structure map: [docs/README.md](docs/README.md).

## Features

- **7-Station Spaced Repetition Algorithm**: Automatically schedules reviews across 7 stations (`0d AM`, `0d PM`, `+1d`, `+4d`, `+11d`, `+25d`, `+55d`) with a gold-to-seal-green visual progression and smart backlog rescheduling.
- **15-Line Madina Mushaf Reader**: Borderless, full-width offline Quran reader conforming to the 1405 AH Madina Mushaf with pixel-aligned 15-line justification, traditional `015-regular` SVG ayah rosettes, symbol-safe tokenization, and automatic viewport scaling across mobile, tablet, extension popup, and desktop.
- **Self-Test Blur Mode**: Blur Quran words inside the reader to recite from memory and tap any word to reveal it.
- **Synchronized Audio Recitation**: Millisecond ayah timing & word highlighting powered by MP3Quran.net (API v4) with 8 curated reciters selectable in Settings.
- **Calm 3-Tab Navigation**: Streamlined **Today** (with inline 7-day week strip), **Journey** (unified Progress heatmap, 7-station timeline & Calendar), and **Settings**, plus a 2-step guided onboarding wizard.
- **Brand Identity & Themes**: Seven-petal rose («وردة السبع») mark, Phosphor Duotone icons tinted with seal green, and Light, Dark, and Warm (Sepia) themes built on Shadcn Zinc tokens and IBM Plex Sans Arabic.
- **Desktop & Web Keyboard Shortcuts**:
  - `T`: Quick jump back to Today view.
  - `Space`: Toggle audio playback in the reader modal.
  - `Esc`: Close any active modal.
  - `Arrow Left / Right`: Flip pages in the Madina Mushaf reader (RTL-aware).
- **Offline First & Cloud-Free**: Works fully offline via Service Workers, bundled Mushaf shards/fonts, and device-local storage (`localStorage` / `chrome.storage`), with JSON backup export/import.
- **Native Android Feel**: Capacitor-bundled offline app with hardware back button support, haptics, and native daily reminders.

## Brand Identity

Brand marks, lockups, color tokens (`palette.json`), and Open Graph / social graphics live in [`docs/design/brand/`](docs/design/brand/). Full design tokens, theme rules, and icon guidelines are documented in [docs/design/STYLING.md](docs/design/STYLING.md).

## Credits & Attributions

- **Algorithm**: The **7-Station Spaced Repetition Algorithm** for Quran memorization was developed by **Dr. Wafaa Orabi** (د. وفاء عرابي).
  The algorithm is based on scientific principles of memory retention, specifically the **Forgetting Curve** discovered by Hermann Ebbinghaus. Spaced reviews over 7 calculated stations transfer newly memorized portions from short-term to long-term memory over approximately two months.
  📞 **Contact**: [Dr. Wafaa Orabi's Telegram Channel](https://t.me/wafaa_oraby_coach)
- **Audio Recitations & Timings**: Provided by [MP3Quran.net](https://mp3quran.net) via their [API v4](https://docs.mp3quran.net/#description/introduction).
- **Quran Text**: Provided via [Alquran Cloud](https://alquran.cloud/api).
- **15-Line Madina Mushaf Layout**: Inspired by [quran-madina-html](https://github.com/tarekeldeeb/quran-madina-html) by Tarek Eldeeb, with matched-advance ayah rosette sizing, symbol-safe tokenization, and uniform viewport scaling adapted from [syrianzone/syrianzone](https://github.com/syrianzone/syrianzone).
- **Ayah End Markers**: Quranic end-of-ayah SVG rosette markers (`015-regular`) from [quranpedia/ayah-markers](https://github.com/quranpedia/ayah-markers).

## Documentation

Detailed documentation lives in the [`docs/`](docs/README.md) folder:

- [Documentation Index & Project Map](docs/README.md) - Start here.
- [Architecture](docs/architecture/ARCHITECTURE.md) - Deep dive into structure, modules, and sync logic.
- [Architecture Abstract](docs/architecture/ABSTRACT.md) - High-level conceptual guide for replicating this architecture.
- [Data Schema](docs/architecture/DATA_SCHEMA.md) - Storage keys, config and item formats.
- [Features](docs/features/FEATURES.md) - Full feature list verified against the code.
- [Memorization Rules](docs/features/MemorizationRules.md) - Algorithm methodology (7-station schedule).
- [Development Guide](docs/development/DEVELOPMENT.md) - For contributors: setup, conventions, dev workflow.
- [Sync Process](docs/development/SYNC_PROCESS.md) - How the build/sync pipeline works.
- [Release Guide](docs/development/RELEASE.md) - Versioning, signing, distribution channels.
- [Android Guide](docs/platforms/ANDROID_GUIDE.md) - Capacitor workflow and troubleshooting.
- [Extensions Guide](docs/platforms/EXTENSIONS.md) - Chrome/Firefox shells and manifests.
- [Styling & Design Guidelines](docs/design/STYLING.md) - Design tokens, typography, i18n/RTL.

## License

This work is an endowment (waqf) dedicated to God Almighty under the terms of the Waqf Digital Public License - Version 1.0: Level 1 — Waqf with Attribution (`WaqfDPL-Isnad-1.0`).
Full license text and guide: https://waqftech.org/en/license

هذا العمل هو وَقْفٌ لله تعالى تحت شروط رُخصة وَقْف الرَّقْمِيَّة العامَّة - الإصدار الأول: وقف بالإسناد (`WaqfDPL-Isnad-1.0`).
للاطلاع على نص الرخصة وشرحها: https://waqftech.org/license

- Authoritative Arabic text: [LICENSE.md](LICENSE.md)
- English translation: [LICENSE.en.md](LICENSE.en.md)
