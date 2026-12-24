import {
  DeedType,
  ModerationStatus,
  PlanTier,
  PropertyCategory,
  PropertyFeatureKey,
  PropertyStatus,
  SupportRequestStatus,
  SupportRequestType,
  TransactionType,
} from '../types';

export const APP_VERSION = '0.4.1';

export interface ChangelogEntry {
  version: string;
  date: string;
  titleAr: string;
  titleEn: string;
  itemsAr: string[];
  itemsEn: string[];
}

export const CHANGELOG: ChangelogEntry[] = [
  {
    version: '0.4.1',
    date: '2026-12-23',
    titleAr: 'أيقونة اللانهاية للباقة المؤسسية والحدود المفتوحة وتصاميم معدنية لكل باقة',
    titleEn: 'Infinity Cap Icon & Distinct Metallic Tier Banners',
    itemsAr: [
      'إظهار أيقونة اللانهاية (∞) تلقائياً بدلاً من الرقم في مؤشرات الحصة وحد العرض للباقة المؤسسية (Enterprise) وأي حد يساوي 999 أو أكثر مع الاحتفاظ بالرقم الدقيق في تلميح التمرير.',
      'تطبيق تصاميم لافتات معدنية مميزة بأيقونات خاصة لكل باقة (التجريبية: بيوتر، الأساسية: أزرق فولاذي، الاحترافية: ذهبي شمبانيا، المؤسسية: تيتانيوم وبلاتينيوم ذهبي).',
      'تعميم الهوية البصرية الجديدة على بطاقة الباقة وحد العرض (KPI) وبانر السوق الرئيسي وصفحة الباقات والخطط مع توافق كامل مع أوضاع AMOLED والداكن والفاتح.',
    ],
    itemsEn: [
      'Displayed an Infinity icon instead of raw numbers for Enterprise tier and any cap of 999 or higher across Plan & Feed Cap indicators, while preserving the exact numeric cap in hover tooltips and screen-reader labels.',
      'Introduced distinct metallic accent gradients and crest icons for every tier (Trial: brushed pewter + compass, Basic: steel blue + shield, Pro: champagne gold + gem, Enterprise: obsidian titanium & platinum-gold + crown).',
      'Applied the tier banner styling consistently to the Plan & Feed Cap KPI card, Market Feed hero banner, and Plans & Quotas page across AMOLED, Dark, and Light themes.',
    ],
  },
  {
    version: '0.4.0',
    date: '2026-12-23',
    titleAr: 'مزايا السوق السوري المتقدمة ونظام المظهر AMOLED والذهبي التنفيذي',
    titleEn: 'Syrian-Market Suite & AMOLED + Executive Gold Theme Engine',
    itemsAr: [
      'إطلاق محرك المظهر والألوان (AMOLED أسود نقي، داكن، فاتح) مع ألوان التمييز (ذهبي تنفيذي، قرمزي ملكي، زمردي معماري) عبر أيقونة الألوان الواحدة في الشريط العلوي.',
      'تعيين الوضع الافتراضي الجديد إلى AMOLED أسود نقي (#000000) مع الذهبي التنفيذي المتناغم مع شعار الماسة الذهبية وتحديث خلفية إقلاع Electron.',
      'إضافة لوحة طلبات المشترين والمستأجرين (/buyerRequests) مع مطابقة تلقائية فورية ضد عروض الشبكة ونسبة التوافق والتواصل المباشر عبر واتساب.',
      'إضافة مؤشر سعر المتر الحي (USD/m²) المحسوب حصرياً من العروض الحقيقية المتاحة حسب المنطقة والفئة والطابو مع شارة مقارنة السعر بالوسيط داخل البطاقات والدرج.',
      'إضافة قائمة المفضلة ومقارنة حتى 3 عقارات جنباً إلى جنب مع تمييز أفضل قيمة ومؤشر جاهزية الطاقة والمياه.',
      'إضافة حاسبة العمولة والتقاسم بين المكتبين (USD/SYP) وقائمة التحقق القانونية لأنواع الطابو السورية.',
      'إضافة مولّد بروشور واتساب قابل لإعادة الوسم باسم مكتبك والطباعة (PDF) ومولّد نشرة مجموعات الواتساب اليومية.',
    ],
    itemsEn: [
      'Launched the Light / Dark / AMOLED theme engine with Executive Gold, Royal Crimson, and Emerald accents opened from a single Palette icon modal.',
      'Set new-user default to AMOLED pure black (#000000) paired with Executive Gold matching the gold diamond emblem, and synced Electron startup backgroundColor.',
      'Added the Buyer & Tenant Demand Board (/buyerRequests) with live compatibility auto-matching against real unlocked listings and direct WhatsApp coordination.',
      'Added Live Zone Price-per-sqm Benchmarks computed strictly from actual Firestore listings, plus inline fair-value indicators on cards and detail drawers.',
      'Added Favorites shortlist filtering and a 3-listing Side-by-Side Compare matrix highlighting best value and Off-Grid utility readiness.',
      'Added a Co-Brokerage Commission Split Calculator (USD/SYP) and interactive Syrian legal deed verification checklists.',
      'Added a re-brandable WhatsApp & printable PDF Brochure generator plus a Daily WhatsApp Group Digest builder.',
    ],
  },
  {
    version: '0.3.3',
    date: '2026-12-23',
    titleAr: 'إصلاح مسار أيقونة مثبّت Windows عند تصدير أو مزامنة المشروع',
    titleEn: 'Move Electron Icons Out of Ignored build/ Folder',
    itemsAr: [
      'نقل ملفات أيقونة سطح المكتب والمثبّت إلى مجلد electron-assets/ غير المستبعد في .gitignore لضمان تضمينها تلقائياً عند المزامنة مع GitHub أو تنزيل المشروع.',
      'إضافة مجلد release/ إلى .gitignore لتجنب رفع ملفات التثبيت الكبيرة بالخطأ.',
    ],
    itemsEn: [
      'Moved permanent app and NSIS installer icons from the gitignored build/ directory into tracked electron-assets/ so local Windows builds always find them.',
      'Added release/ to .gitignore to keep generated installer binaries out of git history.',
    ],
  },
  {
    version: '0.3.2',
    date: '2026-12-23',
    titleAr: 'إصلاح تعارض تبعيات npm لبناء نسخة Windows محلياً',
    titleEn: 'Fix npm esbuild Peer Conflict for Local Windows Builds',
    itemsAr: [
      'ترقية esbuild إلى ^0.28.0 للتوافق مع متطلب vite@8.4.5 وإنجاح أمر npm install مباشرة دون أخطاء.',
    ],
    itemsEn: [
      'Updated esbuild from ^0.25.0 to ^0.28.0 to satisfy vite@8.4.5 peer requirements so local npm install succeeds cleanly without --legacy-peer-deps.',
    ],
  },
  {
    version: '0.3.1',
    date: '2026-12-23',
    titleAr: 'إخفاء شريط القوائم، تعطيل أدوات المطور وتحديث أيقونة التطبيق والمثبّت',
    titleEn: 'Desktop Hardening, Custom Gold Emblem & Windows Installer Icons',
    itemsAr: [
      'إزالة شريط القوائم العلوي في نسخة سطح المكتب مع الإبقاء على أزرار Windows القياسية (تصغير / تكبير / إغلاق).',
      'تعطيل أدوات المطور وقائمة الفحص واختصارات التحديث والتصحيح (F12، F5، Ctrl+Shift+I/J/C، Ctrl+R، Ctrl+U) في النسخة المعبأة مع الحفاظ على اختصارات النسخ واللصق.',
      'توليد أيقونة شعار الماسة الذهبية المقتصّة بصيغة ICO متعددة المقاسات وPNG وتطبيقها على مثبّت Windows (NSIS) وشريط المهام واختصار سطح المكتب وأيقونة المتصفح والشريط الجانبي.',
      'عرض الشعار الكامل مع كتابة «عقاري عندك» داخل بطاقة تسجيل الدخول.',
    ],
    itemsEn: [
      'Removed the top Electron menu bar in packaged desktop builds while keeping standard Windows minimize, maximize, and close buttons.',
      'Disabled DevTools, inspect context menu, and debug/reload shortcuts (F12, F5, Ctrl+Shift+I/J/C, Ctrl+R, Ctrl+U) in packaged builds while preserving normal copy/paste/select-all shortcuts.',
      'Generated cropped gold diamond emblem assets (multi-size .ico 16–256px and PNGs) applied to the Windows NSIS installer/uninstaller, desktop shortcut, taskbar, web favicon, and sidebar mark.',
      'Featured the full logo artwork with Arabic lettering on the Office Sign In screen.',
    ],
  },
  {
    version: '0.3.0',
    date: '2026-12-22',
    titleAr: 'التحكم بالباقات والأسعار، التواصل مع الإدارة، الإبلاغ عن التكرار وتحسينات بصرية',
    titleEn: 'Admin-Controlled Pricing, Contact Admin, Duplicate Reports & Visual Polish',
    itemsAr: [
      'ربط أسعار الباقات وحدود العقارات الظاهرة في السوق المشترك مباشرة بمجموعة /plans مع تبديل شهري/سنوي ودعم الاستثناءات الفردية للمكاتب.',
      'تطبيق سقف عرض عقارات المكاتب الشريكة حسب الباقة مع عداد واضح ولافتة ترقية أنيقة وزر تواصل مباشر.',
      'إضافة نافذة التواصل مع الإدارة (نموذج طلبات محفوظ في قاعدة البيانات + سجل الطلبات وردود الإدارة + زر واتساب الإدارة المباشر).',
      'إضافة دعم حالات المراجعة (مخفي/معلّم بملاحظة إدارية) وزر الإبلاغ عن تكرار العقار عبر المكاتب من درج التفاصيل.',
      'دعم شريط إعلانات الإدارة وسعر الصرف الافتراضي من /settings/platform.',
      'ترقية الحركة والانتقالات الناعمة (CSS compositor-only مع دعم prefers-reduced-motion) وإضافة صور معمارية جديدة لبانر السوق ومناطق التوسع وحالات الفراغ.',
    ],
    itemsEn: [
      'Connected subscription plan pricing and Market Feed visibility limits directly to /plans with a Monthly/Yearly toggle and per-office override support.',
      'Enforced per-plan partner listing visibility caps with a clear X-of-Y counter, upgrade banner, and quick request CTA.',
      'Added the unified Contact Admin modal combining persisted in-app requests, live ticket history with admin replies, and a direct WhatsApp Admin button.',
      'Added moderation status awareness (owner-only flagged/hidden notices with admin notes) and a Report Duplicate action on partner property drawers.',
      'Connected optional dismissible platform announcement bar and default SYP exchange rate from /settings/platform.',
      'Introduced crisp compositor-only UI animations (drawer slide, modal scale, tab cross-fade, hover lift) plus new architectural imagery for the market hero banner, expansion zones, and empty states.',
    ],
  },
  {
    version: '0.2.0',
    date: '2026-12-22',
    titleAr: 'تطبيق التصميم الجديد (Google Stitch Architectural Light)',
    titleEn: 'Apply Updated Google Stitch Design System',
    itemsAr: [
      'تحديث نظام الألوان الدلالي (brand-surface و lock-surface و danger-surface) وهوية الشريط الجانبي بشعار التطبيق وشارة التوثيق.',
      'إعادة تصميم صفحة تسجيل الدخول وإعداد المكتب مع تقسيم بصري واضح وحقول معرّف @3aqar.app ورقم الواتساب.',
      'تطوير بطاقات العقارات والجدول الكثيف ودرج التفاصيل بلوحات مواصفات واضحة وتأكيد حذف مضمّن.',
      'ترقية مستكشف المناطق بإبراز نطاق عربين النشط وشبكة مناطق التوسع المقفلة مع روابط OpenStreetMap.',
      'تحسين صفحة سجل التغييرات بملاحظات ثنائية اللغة جنباً إلى جنب وزر نسخ أمر بناء حزمة Windows (NSIS).',
    ],
    itemsEn: [
      'Adopted semantic surface tokens (brand-surface, lock-surface, danger-surface) and refreshed the sidebar header with the brand mark and verified office shield.',
      'Redesigned the split-screen Auth & Office Onboarding flow with refined @3aqar.app handle and +963 WhatsApp inputs.',
      'Polished Property Cards, dense Table View, and Detail Drawer with crisp spec tiles, inline delete confirmation, and WhatsApp footer bar.',
      'Upgraded Zones Explorer with a featured Arbin launch zone card and structured plan-locked expansion town cards.',
      'Refreshed Changelog with side-by-side bilingual release highlights and a one-click copyable Windows NSIS Electron Builder command.',
    ],
  },
  {
    version: '0.1.1',
    date: '2026-12-22',
    titleAr: 'إصلاح صلاحيات قراءة دليل المكاتب الشريكة',
    titleEn: 'Fix Partner Offices Directory Query Permissions',
    itemsAr: [
      'مواءمة استعلام دليل المكاتب مع قواعد أمان Firestore لحل خطأ الصلاحيات عند تحميل الشبكة.',
    ],
    itemsEn: [
      'Aligned the partner offices directory query with an explicit Firestore security rule predicate to resolve list permission errors on workspace load.',
    ],
  },
  {
    version: '0.1.0',
    date: '2026-12-22',
    titleAr: 'الإطلاق الأولي لمنصة عقاري عندك (عربين - ريف دمشق)',
    titleEn: 'Initial release of 3aqar.app (Arbin, Rif Dimashq)',
    itemsAr: [
      'واجهة عربية افتراضية (RTL) مع زر تبديل فوري للغة الإنجليزية (LTR) وخطوط Cairo و IBM Plex.',
      'تسجيل الدخول عبر Google مع حجز معرّف فريد بصيغة @3aqar.app لكل مكتب عقاري مشترك.',
      'إدارة ونشر العقارات (سكني، تجاري، أرض) للبيع أو الإيجار مع قفل الملكية لصالح المكتب المنشئ على مستوى قاعدة البيانات.',
      'تسعير أساسي بالدولار الأمريكي (USD) مع محول فوري اختياري لليرة السورية (SYP) وسعر صرف قابل للتعديل.',
      'زر تواصل واتساب مباشر (wa.me) برسالة جاهزة تتضمن رمز العقار ومعرّف المكتب السائل.',
      'نظام إطلاق متدرج يبدأ بمنطقة ريف دمشق / عربين مع مناطق توسع مقفلة قابلة للتفعيل لاحقاً عبر تطبيق الإدارة.',
      'تهيئة Electron Builder لتصدير نسخة سطح المكتب لأنظمة Windows و macOS و Linux.',
    ],
    itemsEn: [
      'Arabic-first RTL workspace with instant English LTR toggle and Cairo / IBM Plex typography.',
      'Google Sign-In authentication with atomic unique @3aqar.app handle claiming per office.',
      'Residential, commercial, and land listings for sale or lease with strict database-level office ownership locks.',
      'USD-primary pricing with an optional live-editable SYP conversion display.',
      'Direct WhatsApp click-to-chat (wa.me) links prefilled with property code and inquiring office handle.',
      'Phased launch catalog starting in Arbin, Rif Dimashq with plan-locked expansion zones ready for the Admin app.',
      'Electron Builder desktop packaging config ready for Windows, macOS, and Linux builds.',
    ],
  },
];

export const FEATURE_LABELS: Record<PropertyFeatureKey, { ar: string; en: string }> = {
  solar_power: { ar: 'طاقة شمسية', en: 'Solar Power' },
  inverter: { ar: 'إنفرتر / بطاريات', en: 'Inverter & Batteries' },
  water_tank: { ar: 'خزان مياه', en: 'Water Tank' },
  well: { ar: 'بئر مياه', en: 'Water Well' },
  elevator: { ar: 'مصعد', en: 'Elevator' },
  parking: { ar: 'موقف سيارات', en: 'Parking' },
  heating: { ar: 'تدفئة مركزية', en: 'Central Heating' },
  ac: { ar: 'مكيفات', en: 'Air Conditioning' },
  furnished: { ar: 'مفروش', en: 'Furnished' },
  balcony: { ar: 'شرفة / تراس', en: 'Balcony / Terrace' },
  storage: { ar: 'مستودع / قبو', en: 'Storage Room' },
  street_front: { ar: 'واجهة على شارع رئيسي', en: 'Main Street Frontage' },
  mezzanine: { ar: 'سدة تجارية', en: 'Mezzanine' },
  three_phase: { ar: 'كهرباء 3 فاز', en: '3-Phase Power' },
  paved_road: { ar: 'طريق معبد', en: 'Paved Road Access' },
  fenced: { ar: 'مسور', en: 'Fenced' },
  ready_license: { ar: 'ترخيص جاهز', en: 'Licensed / Permitted' },
};

export const CATEGORY_LABELS: Record<PropertyCategory, { ar: string; en: string }> = {
  residential: { ar: 'سكني', en: 'Residential' },
  commercial: { ar: 'تجاري', en: 'Commercial' },
  land: { ar: 'أرض', en: 'Land' },
};

export const TRANSACTION_LABELS: Record<TransactionType, { ar: string; en: string }> = {
  sale: { ar: 'بيع', en: 'Sale' },
  lease: { ar: 'إيجار', en: 'Lease' },
};

export const STATUS_LABELS: Record<PropertyStatus, { ar: string; en: string }> = {
  available: { ar: 'متاح', en: 'Available' },
  reserved: { ar: 'محجوز', en: 'Reserved' },
  closed: { ar: 'مباع / مؤجر', en: 'Closed' },
};

export const DEED_LABELS: Record<DeedType, { ar: string; en: string }> = {
  green_tabu: { ar: 'طابو أخضر', en: 'Green Tabu Deed' },
  court_ruling: { ar: 'حكم محكمة', en: 'Court Ruling' },
  notary: { ar: 'كاتب عدل', en: 'Notary Contract' },
  share_deed: { ar: 'أسهم / ملكية مشتركة', en: 'Share Deed' },
  agricultural: { ar: 'زراعي', en: 'Agricultural Deed' },
  other: { ar: 'وثيقة أخرى', en: 'Other Document' },
};

export const PLAN_LABELS: Record<PlanTier, { ar: string; en: string; maxListings: number }> = {
  trial: { ar: 'التجريبي', en: 'Trial', maxListings: 25 },
  basic: { ar: 'الأساسي', en: 'Basic', maxListings: 60 },
  pro: { ar: 'الاحترافي', en: 'Pro', maxListings: 250 },
  enterprise: { ar: 'المؤسسي', en: 'Enterprise', maxListings: 1000 },
};

export const FEATURE_BY_CATEGORY: Record<PropertyCategory, PropertyFeatureKey[]> = {
  residential: [
    'solar_power',
    'inverter',
    'water_tank',
    'elevator',
    'parking',
    'heating',
    'ac',
    'furnished',
    'balcony',
    'storage',
  ],
  commercial: [
    'street_front',
    'mezzanine',
    'three_phase',
    'solar_power',
    'inverter',
    'water_tank',
    'parking',
    'ac',
    'storage',
    'ready_license',
  ],
  land: [
    'paved_road',
    'fenced',
    'well',
    'three_phase',
    'street_front',
    'ready_license',
  ],
};

export const REQUEST_TYPE_LABELS: Record<SupportRequestType, { ar: string; en: string }> = {
  plan_upgrade: { ar: 'ترقية الباقة', en: 'Plan Upgrade' },
  region_unlock: { ar: 'فتح منطقة', en: 'Region Unlock' },
  duplicate_report: { ar: 'بلاغ تكرار عقار', en: 'Duplicate Report' },
  support: { ar: 'دعم فني عام', en: 'General Support' },
};

export const REQUEST_STATUS_LABELS: Record<SupportRequestStatus, { ar: string; en: string }> = {
  open: { ar: 'مفتوح', en: 'Open' },
  in_review: { ar: 'قيد المراجعة', en: 'In Review' },
  resolved: { ar: 'تم الحل', en: 'Resolved' },
  rejected: { ar: 'مرفوض', en: 'Rejected' },
};

export const MODERATION_LABELS: Record<ModerationStatus, { ar: string; en: string }> = {
  approved: { ar: 'معتمد', en: 'Approved' },
  flagged: { ar: 'بانتظار مراجعة الإدارة', en: 'Flagged for Review' },
  hidden: { ar: 'مخفي من السوق بقرار إداري', en: 'Hidden by Admin' },
};
