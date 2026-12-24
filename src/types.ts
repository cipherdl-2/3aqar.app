export type Language = 'ar' | 'en';

export type PropertyCategory = 'residential' | 'commercial' | 'land';
export type TransactionType = 'sale' | 'lease';
export type PropertyStatus = 'available' | 'reserved' | 'closed';
export type PropertyVisibility = 'network' | 'draft';
export type ModerationStatus = 'approved' | 'flagged' | 'hidden';

export type DeedType =
  | 'green_tabu'
  | 'court_ruling'
  | 'notary'
  | 'share_deed'
  | 'agricultural'
  | 'other';

export type PlanTier = 'trial' | 'basic' | 'pro' | 'enterprise';
export type SubscriptionStatus = 'active' | 'suspended' | 'expired';

export type SupportRequestType =
  | 'plan_upgrade'
  | 'region_unlock'
  | 'duplicate_report'
  | 'support';

export type SupportRequestStatus =
  | 'open'
  | 'in_review'
  | 'resolved'
  | 'rejected';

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
  moderationStatus?: ModerationStatus;
  moderationNote?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Entitlement {
  officeId: string;
  planTier: PlanTier;
  status: SubscriptionStatus;
  maxListings: number;
  maxVisibleListings?: number;
  customMonthlyPriceUsd?: number;
  allowedRegionIds: string[];
  externalMapLinksEnabled: boolean;
  expiresAt?: string;
  adminNotes?: string;
  updatedAt?: unknown;
}

export interface PlanDefinition {
  id: PlanTier;
  nameAr: string;
  nameEn: string;
  monthlyPriceUsd: number;
  yearlyPriceUsd: number;
  maxListings: number;
  maxVisibleMarketListings: number;
  allowedRegionIds: string[];
  featuresAr: string[];
  featuresEn: string[];
  active: boolean;
  sortOrder: number;
  updatedAt?: unknown;
}

export interface PlatformSettings {
  adminWhatsapp?: string;
  supportEmail?: string;
  supportHoursAr?: string;
  supportHoursEn?: string;
  announcementAr?: string;
  announcementEn?: string;
  defaultSypRate?: number;
  updatedAt?: unknown;
}

export interface SupportRequest {
  id: string;
  officeId: string;
  officeName: string;
  officeHandle: string;
  officeWhatsapp: string;
  type: SupportRequestType;
  targetTier?: PlanTier;
  targetRegionId?: string;
  propertyId?: string;
  duplicatePropertyId?: string;
  message: string;
  status: SupportRequestStatus;
  adminReply?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ContactAdminContext {
  initialTab?: 'new' | 'history';
  type?: SupportRequestType;
  targetTier?: PlanTier;
  targetRegionId?: string;
  propertyId?: string;
  propertyRefCode?: string;
  propertyTitle?: string;
  duplicatePropertyId?: string;
  prefillMessage?: string;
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

export type BuyerRequestVisibility = 'network' | 'private';
export type BuyerRequestStatus = 'open' | 'matched' | 'closed';

export interface BuyerRequest {
  id: string;
  refCode: string;
  ownerUid: string;
  ownerOfficeId: string;
  ownerOfficeName: string;
  ownerHandle: string;
  ownerWhatsapp: string;
  visibility: BuyerRequestVisibility;
  status: BuyerRequestStatus;
  category: PropertyCategory;
  transactionType: TransactionType;
  regionId: string;
  zoneNotes: string;
  minPriceUsd: number;
  maxPriceUsd: number;
  minAreaSqm: number;
  minRooms?: number;
  preferredDeeds: DeedType[];
  requiredFeatures: PropertyFeatureKey[];
  notes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CommissionPrefill {
  priceUsd: number;
  transactionType: TransactionType;
  deedType: DeedType;
  title?: string;
  refCode?: string;
}

export type AppView =
  | 'market'
  | 'demands'
  | 'tools'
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
  onlySaved: boolean;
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
