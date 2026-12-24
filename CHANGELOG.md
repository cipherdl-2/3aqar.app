# سجل التغييرات / Changelog — عقاري عندك (3aqar.app)

All notable updates follow [Semantic Versioning](https://semver.org/). Each release updates both `package.json`, `src/lib/changelog.ts`, and this file.

## [0.4.1] - 2026-12-23

### Added
- **Infinity Cap Icon (`∞`)**: Displays a crisp `Infinity` icon instead of raw numbers on **Enterprise** tier entitlements and any limit of `999` or higher across the Plan & Feed Cap KPI card, Market hero badge, and Plans page (preserving the exact number in tooltips and `aria-label`).
- **Distinct Metallic Tier Banners**: Unique brushed metallic accent gradients, crest icons, and taglines for **Trial** (Pewter / Compass), **Basic** (Steel Blue / Shield), **Pro** (Champagne Gold / Gem), and **Enterprise** (Obsidian Titanium & Platinum-Gold / Crown) tuned for AMOLED, Dark, and Light themes.

### Changed
- **Plan KPI Card, Market Hero Banner & Plans Page**: Unified tier-aware metallic banner styling across all three surfaces with updated copy for unlimited market visibility.

## [0.4.0] - 2026-12-23

### Added
- **AMOLED / Dark / Light Theme & Accent Engine**: New Palette modal switcher supporting **AMOLED pure black** (`#000000`, default), **Dark Slate**, and **Light Studio**, paired with **Executive Gold** (default), **Royal Crimson**, and **Emerald** WCAG AA contrast-paired tokens and an anti-flash boot script.
- **Buyer & Tenant Demand Board (`/buyerRequests`)**: Network-shared and private buyer demand requests with strict Firestore rules and instant live auto-matching compatibility scoring against unlocked listings.
- **Live Zone Price/m² Benchmark**: Real-time median, average, min, and max USD/m² analytics computed exclusively from actual unlocked listings, plus inline fair-value indicators on property cards and drawers.
- **Favorites Shortlist & 3-Way Compare Matrix**: Local bookmarks filter and floating Compare Bar opening a side-by-side matrix highlighting best price, $/m², area, and off-grid utility score.
- **Co-Brokerage Commission, Deed Checklist & Off-Grid Score**: Dual-office USD/SYP split calculator (pre-fillable from any listing), interactive Syrian deed verification checklists, and automatic utility readiness scoring from recorded property features.
- **Re-Brandable WhatsApp Brochure & Daily Group Digest**: Co-broker re-brandable WhatsApp pitch generator with clean printable PDF layout plus a multi-listing WhatsApp broadcast digest builder.

### Changed
- **Electron Startup Background**: Updated `BrowserWindow` `backgroundColor` to `#000000` to match the new AMOLED default cleanly on launch.
- **Dark-Mode Safe Overlays**: Replaced `bg-ink` scrim overlays across modals, drawers, cards, and hero banners with true dark neutrals so dark/AMOLED themes never invert overlays.

## [0.3.3] - 2026-12-23

### Fixed
- **Missing Windows Installer Icon on GitHub / ZIP Sync**: Moved permanent Electron icon assets (`icon.ico`, `icon.png`) out of the `.gitignore`d `build/` folder into `electron-assets/` so `electron-builder` always finds the app and NSIS installer icons on PC builds. Added `release/` to `.gitignore`.

## [0.3.2] - 2026-12-23

### Fixed
- **Windows / Local `npm install` Dependency Conflict**: Upgraded `esbuild` from `^0.25.0` to `^0.28.0` to match `vite@8.4.5`'s `peerOptional esbuild@"^0.27.0 || ^0.28.0"` requirement so `npm install` succeeds cleanly without `--legacy-peer-deps`.

## [0.3.1] - 2026-12-23

### Changed
- **Hardened Windows Desktop Shell**: Removed the Electron top menu bar (`Menu.setApplicationMenu(null)` + `autoHideMenuBar: true`) while preserving standard Windows minimize/maximize/close controls; disabled DevTools, right-click inspect menu, and debug/reload shortcuts (`F12`, `F5`, `Ctrl+Shift+I/J/C/K/R`, `Ctrl+R`, `Ctrl+U`, `Ctrl+P`, `Ctrl+S`) in packaged builds while keeping text editing shortcuts (`Ctrl+C/V/X/A/Z`).
- **Custom Gold Emblem & Full Logo**: Cropped the gold diamond house-and-key emblem cleanly from the provided logo artwork for multi-size Windows `.ico` (16–256px), NSIS installer/uninstaller icons, taskbar icon, browser favicons, and sidebar/auth badges; added the full logo with Arabic `عقاري عندك` lettering to the sign-in screen.

## [0.3.0] - 2026-12-22

### Added
- **Admin-Controlled Plan Pricing & Visibility Caps**: Dynamic `/plans/{tier}` loading with Monthly/Yearly toggle, per-office custom price/cap overrides (`customMonthlyPriceUsd`, `maxVisibleListings`), and safe fallback defaults.
- **Market Feed Visibility Limiter**: Caps visible partner listings based on active plan entitlement, displaying an `X / Y` counter and inline Upgrade Plan banner with Contact Admin and WhatsApp Admin actions.
- **Contact Admin Modal & Ticket History**: Unified modal supporting persisted `/supportRequests` (`plan_upgrade`, `region_unlock`, `duplicate_report`, `support`), live request history with admin replies, and direct WhatsApp Admin deep link from `/settings/platform`.
- **Listing Moderation & Duplicate Reporting**: Owner-only flagged/hidden moderation banners with admin notes, automatic hiding of `hidden` listings from partner feeds, and **Report Duplicate** buttons on partner property drawers.
- **Platform Announcements & Default SYP Rate**: Optional dismissible announcement bar and remote default SYP exchange rate sync.
- **Expanded Imagery**: New architectural photography for the Market Feed hero banner, Damascus/Rif Dimashq expansion banner, and calm courtyard empty states.

### Changed
- **Crisp UI Animations**: Added lightweight compositor-only CSS transitions for view switching, RTL/LTR drawer sliding, modals, card hover lift, progress meters, and toast feedback respecting `prefers-reduced-motion`.

## [0.2.0] - 2026-12-22

### Changed
- **Google Stitch Redesign**: Applied updated Architectural Light tokens (`brand-surface`, `lock-surface`, `danger-surface`, `surface-muted`) and refreshed all 8 screens (Auth Gate, Market Feed, Property Cards, Detail Drawer, Add/Edit Modal, Zones Explorer, Partner Offices, Plan & Regions, Changelog).
- **Windows Desktop Packaging Box**: Updated Changelog view with side-by-side bilingual highlights and one-click copyable `electron-builder` command for Windows NSIS (`--x64`).

## [0.1.1] - 2026-12-22

### Fixed
- **Partner Offices Directory permissions**: Added an explicit `where('verified', 'in', [true, false])` constraint and matching Firestore security rule predicate on `/offices` so directory list queries succeed for verified signed-in offices.

## [0.1.0] - 2026-12-22

### Added
- **Arabic-first RTL + English LTR toggle**: Bidirectional interface with `Cairo`, `IBM Plex Sans Arabic`, and tabular `IBM Plex Mono` typography.
- **Google Sign-In & `@3aqar.app` handle registry**: One shared office account per Google login with atomic unique handle claiming.
- **Property Collaboration & Office Locking**: Full support for residential (`سكني`), commercial (`تجاري`), and land (`أرض`) listings for sale (`بيع`) or lease (`إيجار`), locked permanently to the originating office in Firestore Security Rules.
- **Launch Zone (`ريف دمشق / عربين`)**: Structured governorate/town/zone catalog with plan-locked expansion zones ready for future rollout.
- **USD Primary + Optional SYP Converter**: All prices stored and filtered in USD with a live-editable SYP display rate.
- **WhatsApp Click-to-Chat (`wa.me`)**: Direct prefilled Arabic/English inquiry messages including property reference code and inquiring office handle.
- **Subscription & Region Lock Model**: Admin-controlled `entitlements` and `regions` collections prepared for the separate Admin application.
- **Electron Builder Scaffolding**: Secure main/preload bridge and packaging targets (`electron-builder.yml`) for Windows, macOS, and Linux.
- **Versioning & In-App Changelog**: Release history viewer accessible directly from the workspace.
