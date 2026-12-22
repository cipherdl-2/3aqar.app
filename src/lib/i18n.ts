import { DeedType, PlanTier, PropertyCategory, PropertyFeatureKey, PropertyStatus, TransactionType } from '../types';

export const APP_VERSION = '0.2.0';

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
