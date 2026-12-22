# سجل التغييرات / Changelog — عقاري عندك (3aqar.app)

All notable updates follow [Semantic Versioning](https://semver.org/). Each release updates both `package.json`, `src/lib/changelog.ts`, and this file.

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
