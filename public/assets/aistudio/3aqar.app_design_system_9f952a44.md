---
name: "عقاري عندك (3aqar.app) — Architectural Light"
description: "Architectural light-mode RTL-first design system for Syrian real estate office inventory collaboration."
---

# DESIGN.md — عقاري عندك (3aqar.app)

> Portable Design System & Screen Specification for Google Stitch redesigns and re-import into the production React + Tailwind v4 app.
> Current App Version: `0.1.1`

## 1. Product Context & Brand
- **App Name**: `عقاري عندك` (English: `3aqar.app`)
- **Audience**: Real estate offices in Syria collaborating on shared inventory, launching first in **Arbin, Rif Dimashq (`ريف دمشق / عربين`)**.
- **Core Workflows**:
  1. Sign in with Google and claim a unique `@3aqar.app` office handle.
  2. Publish residential (`سكني`), commercial (`تجاري`), and land (`أرض`) listings for sale (`بيع`) or lease (`إيجار`) locked to the creating office.
  3. Search and filter partner listings by zone, USD price, rooms, deed type, and features.
  4. Convert USD prices to optional SYP estimates with a live-editable exchange rate.
  5. Contact partner offices directly via WhatsApp click-to-chat (`wa.me`).
  6. Respect admin-controlled subscription plans and plan-locked expansion zones.
- **Language & Direction**: **Arabic RTL default** (`dir="rtl"`, `lang="ar"`) with an **English LTR toggle** (`dir="ltr"`, `lang="en"`). Every layout, sidebar, icon alignment, border, and spacing must use logical properties (`start`/`end`, `ps`/`pe`, `ms`/`me`, `border-s`/`border-e`).

---

## 2. Visual Identity & Design Tokens

### Color Palette (60-30-10 Architectural Light Theme)
| Token | Hex | Role |
|---|---|---|
| `--color-canvas` | `#F8FAFC` | Dominant page background (60%) |
| `--color-surface` | `#FFFFFF` | Cards, sidebar, header, drawers, modals (30%) |
| `--color-line` | `#E2E8F0` | Hairline 1px borders and table dividers |
| `--color-ink` | `#0F172A` | Primary headings, prices, body emphasis |
| `--color-muted` | `#475569` | Secondary copy, nav links, form labels |
| `--color-subtle` | `#64748B` | Captions, metadata, reference codes |
| `--color-brand` | `#0F5C4D` | Primary actions, active tabs, office ownership highlight (10%) |
| `--color-brand-hover` | `#0B463B` | Hover state for primary buttons |
| `--color-whatsapp` | `#15803D` | Dedicated WhatsApp click-to-chat buttons |
| `--color-whatsapp-hover` | `#166534` | Hover state for WhatsApp buttons |
| `--color-lock` | `#B45309` | Ownership lock icon, reserved state, plan-locked zones |
| `--color-danger` | `#DC2626` | Delete actions and error banners |

```yaml
colors:
  canvas: "#F8FAFC"
  on-canvas: "#0F172A"
  surface: "#FFFFFF"
  on-surface: "#0F172A"
  surface-muted: "#F1F5F9"
  on-surface-muted: "#475569"
  line: "#E2E8F0"
  ink: "#0F172A"
  muted: "#475569"
  subtle: "#64748B"
  brand: "#0F5C4D"
  on-brand: "#FFFFFF"
  brand-hover: "#0B463B"
  brand-surface: "#ECFDF5"
  on-brand-surface: "#065F46"
  whatsapp: "#15803D"
  on-whatsapp: "#FFFFFF"
  whatsapp-hover: "#166534"
  lock: "#B45309"
  on-lock: "#FFFFFF"
  lock-surface: "#FEF3C7"
  on-lock-surface: "#92400E"
  danger: "#DC2626"
  on-danger: "#FFFFFF"
  danger-surface: "#FEF2F2"
  on-danger-surface: "#991B1B"
```

### Typography (`2+1` Font System)
- **Display & Headings**: `Cairo` (weights `600`, `700`), `text-wrap: balance`.
- **Body & Controls**: `IBM Plex Sans Arabic` (weights `400`, `500`, `600`, `700`).
- **Tabular Data & Identifiers**: `IBM Plex Mono` (`font-variant-numeric: tabular-nums`) used strictly for:
  - USD / SYP prices (always rendered `dir="ltr"`)
  - Reference codes (e.g. `AQ-ARB-4821`)
  - `@3aqar.app` handles and WhatsApp numbers (`dir="ltr"`)
  - Areas, room counts, and version badge (`v0.1.1`)

```yaml
typography:
  headline-lg:
    fontFamily: "Cairo"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 32px
  headline-md:
    fontFamily: "Cairo"
    fontSize: 20px
    fontWeight: 700
    lineHeight: 28px
  headline-sm:
    fontFamily: "Cairo"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 26px
  title-md:
    fontFamily: "IBM Plex Sans Arabic"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
  body-lg:
    fontFamily: "IBM Plex Sans Arabic"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 24px
  body-md:
    fontFamily: "IBM Plex Sans Arabic"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 22px
  body-sm:
    fontFamily: "IBM Plex Sans Arabic"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 20px
  label-lg:
    fontFamily: "IBM Plex Sans Arabic"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
  label-md:
    fontFamily: "IBM Plex Sans Arabic"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
  label-sm:
    fontFamily: "IBM Plex Sans Arabic"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
  mono-lg:
    fontFamily: "IBM Plex Mono"
    fontSize: 18px
    fontWeight: 700
    lineHeight: 24px
  mono-md:
    fontFamily: "IBM Plex Mono"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
  mono-sm:
    fontFamily: "IBM Plex Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
```

### Elevation, Spacing & Restraint Rules
- **Single-elevation depth**: Flat surfaces with `1px solid #E2E8F0` hairline borders. Avoid nested card-inside-card boxes and heavy drop shadows.
- **No thick colored left/right accent stripes** (`border-l-4` / `border-s-4` banned).
- **Zero-pill metadata**: Render static listing metadata (category, town, status, area, rooms) as clean unboxed inline text separated by middots (`·`), not colored capsule badges.
- **Interactive controls**: Segmented button tabs (`bg-[#F1F5F9] p-1 rounded-md`, active item `bg-white shadow-sm`) for category (`الكل · سكني · تجاري · أرض`) and deal type (`بيع · إيجار`).
- **Single-line headers & buttons**: Use `whitespace-nowrap shrink-0` so controls never wrap onto two lines.
- **Touch targets**: Minimum `40px` desktop, `44px` mobile.
- **Radii**: Cards & modals `rounded-lg` (`8px`), buttons & inputs `rounded-md` (`6px`), segmented inner items `rounded` (`4px`).

```yaml
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
  2xl: 32px
  sidebar: 256px
  header: 64px
rounded:
  sm: 4px
  DEFAULT: 6px
  md: 6px
  lg: 8px
  full: 9999px
motion:
  state-change:
    duration: 100ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

---

## 3. Application Shell & Layout Grid
- **Desktop Baseline**: `1440px` wide.
- **Sidebar (`256px` fixed, collapsible drawer on mobile)**:
  - Placed on the **start edge** (Right in Arabic RTL, Left in English LTR).
  - Header (`64px`): Brand wordmark `عقاري عندك` / `3aqar.app`.
  - Office identity block: Office name, `@3aqar.app` handle (`font-mono`), launch town (`عربين`).
  - 6 Primary nav items:
    1. `السوق المشترك` / Market Feed
    2. `خريطة المناطق` / Zones Explorer
    3. `عقارات مكتبي` / My Office (with tabular count)
    4. `المكاتب الشريكة` / Partner Offices
    5. `الاشتراك والمناطق` / Plan & Regions
    6. `سجل التغييرات` / Changelog
  - Footer utilities: SYP conversion toggle + editable `1 USD = ... SYP` input, version button (`v0.1.1`), Sign out button.
- **Top Header Bar (`64px` sticky)**:
  - Start side: Mobile menu icon + compact breadcrumb (`عقاري عندك / <Active View>`).
  - End side: Language toggle (`EN` / `عربي`) + single primary CTA (`+ إضافة عقار` / `Add Listing`).

---

## 4. Screen Specifications

### Screen 1: Auth & Office Onboarding (`AuthGate`)
- Full-height 12-column split screen (`7 cols` architectural limestone street hero photograph with dark gradient scrim + headline/3 value pillars; `5 cols` clean white sign-in/onboarding form).
- State A: Google Sign-In primary button + brief privacy note explaining private Google email isolation.
- State B: First-time office registration form (Office Name, Owner Name, `@3aqar.app` handle slug input with live availability check, `+963` WhatsApp number, Arbin launch zone, street/landmark notes).

### Screen 2: Market Feed & My Office
- **4-card KPI Summary Strip**: Network Listings, My Locked Inventory, Partner Offices, Active Launch Zone (`عربين — ريف دمشق`).
- **Filter Toolbar**: Search input, category segmented tabs (`الكل · سكني · تجاري · أرض`), deal toggle (`بيع · إيجار`), expandable advanced filters (zone selector showing locked towns disabled, min/max USD, min rooms, deed type, feature chips), Grid/Table toggle, Refresh button.
- **Grid Mode (`1 / 2 / 3 / 4 cols`)**: `PropertyCard` with `4:3` image (bottom scrim displaying `refCode` + `بيع/إيجار`), unboxed metadata line (`category · town · status`), 2-line title, area/rooms/zone line, tabular USD + optional SYP estimate, and bottom ownership lock credit (`officeName` + `handle`).
- **Table Mode**: Compact single-elevation data table with Ref, Property, Type, Zone, Area, Price (USD/SYP), Owner Office (lock icon), Status, and quick `WA` button.
- **Empty & Loading States**: Matching skeleton cards on load; clear empty state with `+ إضافة أول عقار` CTA.

### Screen 3: Property Detail Slide-Over Drawer
- Sticky header (`refCode`, category, deal type, title, close button).
- `16:10` gallery with horizontal thumbnail strip (up to 6 images).
- Price & status block (large tabular USD + optional SYP line).
- **Ownership Lock Banner**: Soft green banner for owner's own listing; soft amber banner for partner listing with direct WhatsApp button.
- Structured 2–3 column specs grid (Area, Deed Type: `طابو أخضر / حكم محكمة / كاتب عدل / أسهم / زراعي`, Rooms, Bathrooms, Floor, Frontage).
- Description, features checklist, Location & Zone panel (shows address + external OpenStreetMap link if unlocked, or amber plan-lock notice if restricted).
- Owner-only section: Status segmented control (`متاح · محجوز · مباع / مؤجر`), Edit button (disabled when `closed`), inline delete confirmation.
- Sticky bottom bar with owning office credit and primary green **مراسلة واتساب / Press to WhatsApp** CTA.

### Screen 4: Add / Edit Property Modal
- Centered modal (`max-w-3xl`, scrollable body, sticky footer).
- Category & transaction segmented controls switching visible numeric fields (rooms/bathrooms/floor for residential; frontage for commercial/land).
- USD price input with live SYP estimate preview.
- Region dropdown (locked expansion towns disabled with lock label), neighborhood/street text, optional Syria-bounded lat/lng inputs.
- Category-tailored feature toggle buttons (`طاقة شمسية`, `إنفرتر`, `خزان مياه`, `مصعد`, `موقف`, `تدفئة`, `مفروش`, `واجهة رئيسية`, `طريق معبد`, etc.).
- Photo uploader (up to 6 images: device upload or HTTPS URLs).

### Screen 5: Zones Explorer
- Launch & expansion zone grid starting with **عربين (`arbin`)** unlocked (showing sample listings + OpenStreetMap external links + filter-to-market action), alongside locked expansion towns (`حرستا`, `زملكا`, `سقبا`, `حمورية`, `مدينة دمشق`) with clear lock icons and minimum tier requirements.

### Screen 6: Partner Offices Directory
- Card grid of participating offices (current office pinned first with inline Edit trigger).
- Displays office name, verified shield icon (admin-controlled), owner name, copyable `@3aqar.app` handle box, town, published listing count, address, WhatsApp number, and WhatsApp CTA for partner offices.

### Screen 7: Subscription Plans & Regions Matrix
- Current entitlement summary (Plan tier, listing quota progress bar, active/suspended status, read-only note explaining Admin App control).
- Region access table (`المنطقة · الحد الأدنى للباقة · مفتوحة/مقفلة`).
- 4-column tier comparison grid (`Trial · Basic · Pro · Enterprise`).

### Screen 8: Changelog & Desktop Packaging
- Version header (`v0.1.1`), Electron Builder packaging command box (Windows NSIS, macOS DMG, Linux AppImage), and bilingual release note cards.

---

## 5. Re-Import Guardrails (Do Not Change During Redesign)
When returning updated designs from Google Stitch, **preserve** these functional contracts:
- All **property ownership locks** (read-only partner listings, immutable owner attribution).
- All **plan/region lock states** (no self-service upgrade buttons).
- **USD-primary** storage + optional SYP conversion toggle.
- **No Google Maps SDK** embeds (keep structured zones + external OpenStreetMap links).
- **No real-time telemetry bars**, fake scores, or AI chat widgets.
- Keep `firebase-applet-config.json`, `firestore.rules`, `src/lib/firebase.ts`, `src/lib/store.ts`, and `electron/` untouched.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Table** → `@components/table.html` — `table-standard`, `table-interactive`, `table-selectable`
- **Tabs** → `@components/tabs.html` — `tabs-horizontal`, `tabs-with-icon`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
