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

export const APP_VERSION = '0.3.0';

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
