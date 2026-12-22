export type Language = 'ar' | 'en';

export type PropertyCategory = 'residential' | 'commercial' | 'land';
export type TransactionType = 'sale' | 'lease';
export type PropertyStatus = 'available' | 'reserved' | 'closed';
export type PropertyVisibility = 'network' | 'draft';

export type DeedType =
  | 'green_tabu'
  | 'court_ruling'
  | 'notary'
  | 'share_deed'
  | 'agricultural'
  | 'other';

export type PlanTier = 'trial' | 'basic' | 'pro' | 'enterprise';
export type SubscriptionStatus = 'active' | 'suspended' | 'expired';

export interface Office {
  id: string;
  ownerUid: string;
  handleSlug: string;
  handle: string;
  officeName: string;
  ownerName: string;
  whatsappNumber: string;
  governorateId: string;
  townId: string;
  addressText: string;
  photoUrl?: string;
  verified: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PropertyCoordinates {
  lat: number;
  lng: number;
}

export interface Property {
  id: string;
  refCode: string;
  ownerUid: string;
  ownerOfficeId: string;
  ownerOfficeName: string;
  ownerHandle: string;
  ownerWhatsapp: string;
  visibility: PropertyVisibility;
  title: string;
  description: string;
  category: PropertyCategory;
  transactionType: TransactionType;
  status: PropertyStatus;
  priceUsd: number;
  areaSqm: number;
  rooms?: number;
  bathrooms?: number;
  floor?: string;
  frontageMeters?: number;
  deedType: DeedType;
  features: string[];
  governorateId: string;
  regionId: string;
  zoneLabel: string;
  addressText: string;
  coordinates?: PropertyCoordinates;
  images: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Entitlement {
  officeId: string;
  planTier: PlanTier;
  status: SubscriptionStatus;
  maxListings: number;
  allowedRegionIds: string[];
  externalMapLinksEnabled: boolean;
  expiresAt?: string;
  adminNotes?: string;
  updatedAt?: unknown;
}

export interface RegionItem {
  id: string;
  nameAr: string;
  nameEn: string;
  parentId?: string;
  level: 'governorate' | 'town' | 'zone';
  isLaunchZone: boolean;
  isLocked: boolean;
  minTier: PlanTier;
  visible: boolean;
  sortOrder: number;
}

export type AppView =
  | 'market'
  | 'zones'
  | 'my-office'
  | 'offices'
  | 'plans'
  | 'changelog';

export type PropertyFeatureKey =
  | 'solar_power'
  | 'inverter'
  | 'water_tank'
  | 'well'
  | 'elevator'
  | 'parking'
  | 'heating'
  | 'ac'
  | 'furnished'
  | 'balcony'
  | 'storage'
  | 'street_front'
  | 'mezzanine'
  | 'three_phase'
  | 'paved_road'
  | 'fenced'
  | 'ready_license';

export interface MarketFilters {
  search: string;
  category: 'all' | PropertyCategory;
  transactionType: 'all' | TransactionType;
  regionId: string;
  status: 'all' | PropertyStatus;
  minPriceUsd: string;
  maxPriceUsd: string;
  minRooms: string;
  features: PropertyFeatureKey[];
  deedType: 'all' | DeedType;
  viewMode: 'grid' | 'table';
}

declare global {
  interface Window {
    aqarDesktop?: {
      isDesktop: boolean;
      platform: string;
      getVersion: () => Promise<string>;
      openExternal: (url: string) => Promise<boolean>;
    };
  }
}
