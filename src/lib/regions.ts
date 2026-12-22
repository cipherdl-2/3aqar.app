import { RegionItem } from '../types';

/**
 * Default launch catalog centered on Arbin (عربين), Rif Dimashq.
 * Remote Admin app records in Firestore collection `/regions/{regionId}` can override
 * lock flags, visibility, and expansion towns without updating the client.
 */
export const DEFAULT_REGIONS: RegionItem[] = [
  {
    id: 'rif_dimashq',
    nameAr: 'ريف دمشق',
    nameEn: 'Rif Dimashq',
    level: 'governorate',
    isLaunchZone: true,
    isLocked: false,
    minTier: 'trial',
    visible: true,
    sortOrder: 1,
  },
  {
    id: 'arbin',
    nameAr: 'عربين',
    nameEn: 'Arbin',
    parentId: 'rif_dimashq',
    level: 'town',
    isLaunchZone: true,
    isLocked: false,
    minTier: 'trial',
    visible: true,
    sortOrder: 2,
  },
  {
    id: 'harasta',
    nameAr: 'حرستا',
    nameEn: 'Harasta',
    parentId: 'rif_dimashq',
    level: 'town',
    isLaunchZone: false,
    isLocked: true,
    minTier: 'pro',
    visible: true,
    sortOrder: 10,
  },
  {
    id: 'zamalka',
    nameAr: 'زملكا',
    nameEn: 'Zamalka',
    parentId: 'rif_dimashq',
    level: 'town',
    isLaunchZone: false,
    isLocked: true,
    minTier: 'pro',
    visible: true,
    sortOrder: 11,
  },
  {
    id: 'saqba',
    nameAr: 'سقبا',
    nameEn: 'Saqba',
    parentId: 'rif_dimashq',
    level: 'town',
    isLaunchZone: false,
    isLocked: true,
    minTier: 'pro',
    visible: true,
    sortOrder: 12,
  },
  {
    id: 'hamouriya',
    nameAr: 'حمورية',
    nameEn: 'Hamouriya',
    parentId: 'rif_dimashq',
    level: 'town',
    isLaunchZone: false,
    isLocked: true,
    minTier: 'enterprise',
    visible: true,
    sortOrder: 13,
  },
  {
    id: 'damascus',
    nameAr: 'مدينة دمشق',
    nameEn: 'Damascus City',
    level: 'governorate',
    isLaunchZone: false,
    isLocked: true,
    minTier: 'enterprise',
    visible: true,
    sortOrder: 20,
  },
];

export const LAUNCH_TOWN_ID = 'arbin';
export const LAUNCH_GOVERNORATE_ID = 'rif_dimashq';

export function getRegionLabel(
  regions: RegionItem[],
  id: string,
  lang: 'ar' | 'en',
): string {
  const found = regions.find((r) => r.id === id);
  if (!found) return id;
  return lang === 'ar' ? found.nameAr : found.nameEn;
}
