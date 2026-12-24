import { Entitlement, PlanDefinition, PlanTier } from '../types';

export const DEFAULT_PLANS: PlanDefinition[] = [
  {
    id: 'trial',
    nameAr: 'التجريبي',
    nameEn: 'Trial',
    monthlyPriceUsd: 0,
    yearlyPriceUsd: 0,
    maxListings: 25,
    maxVisibleMarketListings: 10,
    allowedRegionIds: ['rif_dimashq', 'arbin'],
    featuresAr: [
      'نشر حتى 25 عقار خاص بمكتبك',
      'استعراض حتى 10 عقارات من المكاتب الشريكة',
      'وصول لنطاق الإطلاق (عربين - ريف دمشق)',
      'تواصل واتساب مباشر مع المكاتب',
    ],
    featuresEn: [
      'Publish up to 25 office listings',
      'View up to 10 partner listings in Market Feed',
      'Access to Arbin, Rif Dimashq launch zone',
      'Direct WhatsApp click-to-chat inquiries',
    ],
    active: true,
    sortOrder: 1,
  },
  {
    id: 'basic',
    nameAr: 'الأساسي',
    nameEn: 'Basic',
    monthlyPriceUsd: 19,
    yearlyPriceUsd: 190,
    maxListings: 60,
    maxVisibleMarketListings: 35,
    allowedRegionIds: ['rif_dimashq', 'arbin'],
    featuresAr: [
      'نشر حتى 60 عقار خاص بمكتبك',
      'استعراض حتى 35 عقار من السوق المشترك',
      'أولوية مراجعة بلاغات التكرار والدعم',
      'تقارير وتحديثات سعر الصرف الفورية',
    ],
    featuresEn: [
      'Publish up to 60 office listings',
      'View up to 35 partner listings in Market Feed',
      'Priority support & duplicate review',
      'Instant USD / SYP pricing converter',
    ],
    active: true,
    sortOrder: 2,
  },
  {
    id: 'pro',
    nameAr: 'الاحترافي',
    nameEn: 'Pro',
    monthlyPriceUsd: 49,
    yearlyPriceUsd: 490,
    maxListings: 250,
    maxVisibleMarketListings: 120,
    allowedRegionIds: ['rif_dimashq', 'arbin', 'harasta', 'zamalka', 'saqba'],
    featuresAr: [
      'نشر حتى 250 عقار خاص بمكتبك',
      'استعراض حتى 120 عقار من السوق المشترك',
      'فتح مناطق حرستا وزملكا وسقبا',
      'شارة مكتب موثوق وتكامل أولوية مع الإدارة',
    ],
    featuresEn: [
      'Publish up to 250 office listings',
      'View up to 120 partner listings in Market Feed',
      'Unlocks Harasta, Zamalka, and Saqba',
      'Verified office badge & priority desk',
    ],
    active: true,
    sortOrder: 3,
  },
  {
    id: 'enterprise',
    nameAr: 'المؤسسي',
    nameEn: 'Enterprise',
    monthlyPriceUsd: 99,
    yearlyPriceUsd: 990,
    maxListings: 1000,
    maxVisibleMarketListings: 1000,
    allowedRegionIds: [
      'rif_dimashq',
      'arbin',
      'harasta',
      'zamalka',
      'saqba',
      'hamouriya',
      'damascus',
    ],
    featuresAr: [
      'نشر حتى 1000 عقار مع سعة شبه غير محدودة',
      'استعراض كافة عقارات الشبكة (حتى 1000 عقار)',
      'فتح جميع مناطق ريف دمشق ودمشق',
      'دعم مباشر وتخصيص حدود حسب المكتب',
    ],
    featuresEn: [
      'Publish up to 1,000 office listings',
      'View full partner feed (up to 1,000 listings)',
      'Unlocks all Rif Dimashq & Damascus zones',
      'Dedicated admin support & custom overrides',
    ],
    active: true,
    sortOrder: 4,
  },
];

export const PLAN_DEFAULT_VISIBLE_LIMIT: Record<PlanTier, number> = {
  trial: 10,
  basic: 35,
  pro: 120,
  enterprise: 1000,
};

export function getPlanByTier(plans: PlanDefinition[], tier: PlanTier): PlanDefinition {
  return (
    plans.find((p) => p.id === tier) ||
    DEFAULT_PLANS.find((p) => p.id === tier) ||
    DEFAULT_PLANS[0]
  );
}

export function getEffectiveVisibleMarketLimit(
  entitlement: Entitlement | null,
  plans: PlanDefinition[],
): number {
  if (typeof entitlement?.maxVisibleListings === 'number' && entitlement.maxVisibleListings >= 0) {
    return entitlement.maxVisibleListings;
  }
  const tier: PlanTier = entitlement?.planTier || 'trial';
  const plan = plans.find((p) => p.id === tier);
  if (plan && typeof plan.maxVisibleMarketListings === 'number') {
    return plan.maxVisibleMarketListings;
  }
  return PLAN_DEFAULT_VISIBLE_LIMIT[tier] ?? 10;
}

export function getEffectiveMaxListings(
  entitlement: Entitlement | null,
  plans: PlanDefinition[],
): number {
  if (typeof entitlement?.maxListings === 'number' && entitlement.maxListings >= 0) {
    return entitlement.maxListings;
  }
  const tier: PlanTier = entitlement?.planTier || 'trial';
  return getPlanByTier(plans, tier).maxListings;
}

export function isUnlimitedCap(tier: PlanTier, limit: number): boolean {
  return tier === 'enterprise' || limit >= 999;
}

