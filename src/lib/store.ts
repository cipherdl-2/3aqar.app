import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
  setDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  BuyerRequest,
  BuyerRequestStatus,
  BuyerRequestVisibility,
  DeedType,
  Entitlement,
  Office,
  PlanDefinition,
  PlanTier,
  PlatformSettings,
  Property,
  PropertyCategory,
  PropertyCoordinates,
  PropertyFeatureKey,
  PropertyStatus,
  PropertyVisibility,
  RegionItem,
  SupportRequest,
  SupportRequestType,
  TransactionType,
} from '../types';
import { DEFAULT_REGIONS } from './regions';
import { DEFAULT_PLANS } from './plans';
import { generateRefCode, normalizeSlug, normalizeWhatsappPhone } from './utils';

export async function fetchOffice(uid: string): Promise<Office | null> {
  const path = `offices/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'offices', uid));
    if (!snap.exists()) return null;
    return { id: snap.id, ...(snap.data() as Omit<Office, 'id'>) };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function checkHandleAvailable(rawSlug: string): Promise<boolean> {
  const slug = normalizeSlug(rawSlug);
  if (slug.length < 3) return false;
  const path = `handles/${slug}`;
  try {
    const snap = await getDoc(doc(db, 'handles', slug));
    return !snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export interface RegisterOfficeInput {
  uid: string;
  email: string;
  officeName: string;
  ownerName: string;
  handleSlug: string;
  whatsappNumber: string;
  governorateId: string;
  townId: string;
  addressText: string;
  photoUrl?: string;
}

export async function registerOfficeAtomic(input: RegisterOfficeInput): Promise<Office> {
  const slug = normalizeSlug(input.handleSlug);
  const handle = `${slug}@3aqar.app`;
  const phone = normalizeWhatsappPhone(input.whatsappNumber);
  const batch = writeBatch(db);

  const officeRef = doc(db, 'offices', input.uid);
  const handleRef = doc(db, 'handles', slug);
  const privateRef = doc(db, 'offices', input.uid, 'private', 'account');

  const officePayload: Record<string, unknown> = {
    ownerUid: input.uid,
    handleSlug: slug,
    handle,
    officeName: input.officeName.trim().slice(0, 100),
    ownerName: input.ownerName.trim().slice(0, 80),
    whatsappNumber: phone.slice(0, 20),
    governorateId: input.governorateId.trim().slice(0, 40),
    townId: input.townId.trim().slice(0, 40),
    addressText: input.addressText.trim().slice(0, 240),
    verified: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (input.photoUrl && input.photoUrl.trim().length > 0 && input.photoUrl.trim().length <= 500) {
    officePayload.photoUrl = input.photoUrl.trim();
  }

  batch.set(handleRef, {
    slug,
    ownerUid: input.uid,
    officeId: input.uid,
    createdAt: serverTimestamp(),
  });
  batch.set(officeRef, officePayload);
  batch.set(privateRef, {
    ownerUid: input.uid,
    email: input.email.trim().slice(0, 160),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return {
      id: input.uid,
      ownerUid: input.uid,
      handleSlug: slug,
      handle,
      officeName: officePayload.officeName as string,
      ownerName: officePayload.ownerName as string,
      whatsappNumber: officePayload.whatsappNumber as string,
      governorateId: officePayload.governorateId as string,
      townId: officePayload.townId as string,
      addressText: officePayload.addressText as string,
      photoUrl: officePayload.photoUrl as string | undefined,
      verified: false,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `offices/${input.uid}`);
  }
}

export async function updateOfficeProfile(
  office: Office,
  updates: {
    officeName: string;
    ownerName: string;
    whatsappNumber: string;
    addressText: string;
  },
): Promise<void> {
  const path = `offices/${office.id}`;
  try {
    await updateDoc(doc(db, 'offices', office.id), {
      officeName: updates.officeName.trim().slice(0, 100),
      ownerName: updates.ownerName.trim().slice(0, 80),
      whatsappNumber: normalizeWhatsappPhone(updates.whatsappNumber).slice(0, 20),
      addressText: updates.addressText.trim().slice(0, 240),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchEntitlement(officeId: string): Promise<Entitlement | null> {
  const path = `entitlements/${officeId}`;
  try {
    const snap = await getDoc(doc(db, 'entitlements', officeId));
    if (!snap.exists()) return null;
    return snap.data() as Entitlement;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchRegions(): Promise<RegionItem[]> {
  const path = 'regions';
  try {
    const q = query(collection(db, 'regions'), where('visible', '==', true), limit(50));
    const snap = await getDocs(q);
    if (snap.empty) return DEFAULT_REGIONS;
    const remote = snap.docs.map((d) => d.data() as RegionItem);
    remote.sort((a, b) => a.sortOrder - b.sortOrder);
    return remote;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchNetworkOffices(): Promise<Office[]> {
  const path = 'offices';
  try {
    const q = query(
      collection(db, 'offices'),
      where('verified', 'in', [true, false]),
      limit(100),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Office, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchNetworkProperties(): Promise<Property[]> {
  const path = 'properties';
  try {
    const q = query(
      collection(db, 'properties'),
      where('visibility', '==', 'network'),
      limit(120),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Property, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchMyProperties(uid: string): Promise<Property[]> {
  const path = 'properties';
  try {
    const q = query(
      collection(db, 'properties'),
      where('ownerUid', '==', uid),
      limit(120),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Property, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export interface SavePropertyInput {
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
}

function buildOptionalFields(input: SavePropertyInput): Record<string, unknown> {
  const opt: Record<string, unknown> = {};
  if (typeof input.rooms === 'number' && !Number.isNaN(input.rooms) && input.rooms >= 0) {
    opt.rooms = Math.min(100, Math.round(input.rooms));
  }
  if (typeof input.bathrooms === 'number' && !Number.isNaN(input.bathrooms) && input.bathrooms >= 0) {
    opt.bathrooms = Math.min(100, Math.round(input.bathrooms));
  }
  if (input.floor && input.floor.trim().length > 0) {
    opt.floor = input.floor.trim().slice(0, 40);
  }
  if (typeof input.frontageMeters === 'number' && !Number.isNaN(input.frontageMeters) && input.frontageMeters >= 0) {
    opt.frontageMeters = Math.min(5000, input.frontageMeters);
  }
  if (
    input.coordinates &&
    input.coordinates.lat >= 32 &&
    input.coordinates.lat <= 37.5 &&
    input.coordinates.lng >= 35.5 &&
    input.coordinates.lng <= 42.5
  ) {
    opt.coordinates = {
      lat: Number(input.coordinates.lat.toFixed(6)),
      lng: Number(input.coordinates.lng.toFixed(6)),
    };
  }
  return opt;
}

export async function createProperty(office: Office, input: SavePropertyInput): Promise<Property> {
  const docRef = doc(collection(db, 'properties'));
  const refCode = generateRefCode(input.regionId);
  const payload: Record<string, unknown> = {
    refCode,
    ownerUid: office.ownerUid,
    ownerOfficeId: office.id,
    ownerOfficeName: office.officeName,
    ownerHandle: office.handle,
    ownerWhatsapp: office.whatsappNumber,
    visibility: input.visibility,
    title: input.title.trim().slice(0, 140),
    description: input.description.trim().slice(0, 2000),
    category: input.category,
    transactionType: input.transactionType,
    status: input.status,
    priceUsd: Math.max(0, Math.min(1000000000, Number(input.priceUsd))),
    areaSqm: Math.max(1, Math.min(10000000, Number(input.areaSqm))),
    deedType: input.deedType,
    features: input.features.slice(0, 20),
    governorateId: input.governorateId.trim().slice(0, 40),
    regionId: input.regionId.trim().slice(0, 40),
    zoneLabel: input.zoneLabel.trim().slice(0, 120),
    addressText: input.addressText.trim().slice(0, 280),
    images: input.images.slice(0, 6),
    ...buildOptionalFields(input),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(docRef, payload);
    return {
      id: docRef.id,
      ...(payload as Omit<Property, 'id'>),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `properties/${docRef.id}`);
  }
}

export async function updatePropertyDetails(
  property: Property,
  office: Office,
  input: SavePropertyInput,
): Promise<void> {
  const path = `properties/${property.id}`;
  const payload: Record<string, unknown> = {
    ownerOfficeName: office.officeName,
    ownerWhatsapp: office.whatsappNumber,
    visibility: input.visibility,
    title: input.title.trim().slice(0, 140),
    description: input.description.trim().slice(0, 2000),
    category: input.category,
    transactionType: input.transactionType,
    status: input.status,
    priceUsd: Math.max(0, Math.min(1000000000, Number(input.priceUsd))),
    areaSqm: Math.max(1, Math.min(10000000, Number(input.areaSqm))),
    deedType: input.deedType,
    features: input.features.slice(0, 20),
    governorateId: input.governorateId.trim().slice(0, 40),
    regionId: input.regionId.trim().slice(0, 40),
    zoneLabel: input.zoneLabel.trim().slice(0, 120),
    addressText: input.addressText.trim().slice(0, 280),
    images: input.images.slice(0, 6),
    ...buildOptionalFields(input),
    updatedAt: serverTimestamp(),
  };

  try {
    await updateDoc(doc(db, 'properties', property.id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updatePropertyStatus(
  propertyId: string,
  status: PropertyStatus,
): Promise<void> {
  const path = `properties/${propertyId}`;
  try {
    await updateDoc(doc(db, 'properties', propertyId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteProperty(propertyId: string): Promise<void> {
  const path = `properties/${propertyId}`;
  try {
    await deleteDoc(doc(db, 'properties', propertyId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchPlans(): Promise<PlanDefinition[]> {
  const path = 'plans';
  try {
    const q = query(collection(db, 'plans'), where('active', '==', true), limit(20));
    const snap = await getDocs(q);
    if (snap.empty) return DEFAULT_PLANS;
    const remote = snap.docs.map((d) => d.data() as PlanDefinition);
    remote.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
    return remote;
  } catch {
    // Fall back cleanly if admin hasn't seeded plans yet
    return DEFAULT_PLANS;
  }
}

export async function fetchPlatformSettings(): Promise<PlatformSettings | null> {
  const path = 'settings/platform';
  try {
    const snap = await getDoc(doc(db, 'settings', 'platform'));
    if (!snap.exists()) return null;
    return snap.data() as PlatformSettings;
  } catch {
    // Gracefully handle unseeded settings document
    return null;
  }
}

export async function fetchMySupportRequests(uid: string): Promise<SupportRequest[]> {
  const path = 'supportRequests';
  try {
    const q = query(
      collection(db, 'supportRequests'),
      where('officeId', '==', uid),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<SupportRequest, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export interface CreateSupportRequestInput {
  type: SupportRequestType;
  targetTier?: PlanTier;
  targetRegionId?: string;
  propertyId?: string;
  duplicatePropertyId?: string;
  message: string;
}

export async function createSupportRequest(
  office: Office,
  input: CreateSupportRequestInput,
): Promise<SupportRequest> {
  const docRef = doc(collection(db, 'supportRequests'));
  const payload: Record<string, unknown> = {
    officeId: office.ownerUid,
    officeName: office.officeName.trim().slice(0, 100),
    officeHandle: office.handle,
    officeWhatsapp: office.whatsappNumber.slice(0, 20),
    type: input.type,
    message: input.message.trim().slice(0, 1500),
    status: 'open',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (input.targetTier) {
    payload.targetTier = input.targetTier;
  }
  if (input.targetRegionId && input.targetRegionId.trim()) {
    payload.targetRegionId = input.targetRegionId.trim().slice(0, 40);
  }
  if (input.propertyId && input.propertyId.trim()) {
    payload.propertyId = input.propertyId.trim().slice(0, 128);
  }
  if (input.duplicatePropertyId && input.duplicatePropertyId.trim()) {
    payload.duplicatePropertyId = input.duplicatePropertyId.trim().slice(0, 128);
  }

  try {
    await setDoc(docRef, payload);
    return {
      id: docRef.id,
      ...(payload as Omit<SupportRequest, 'id'>),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `supportRequests/${docRef.id}`);
  }
}

/* ============================================================
   Buyer / Tenant Demand Board (/buyerRequests)
   ============================================================ */

export async function fetchNetworkBuyerRequests(): Promise<BuyerRequest[]> {
  const path = 'buyerRequests';
  try {
    const q = query(
      collection(db, 'buyerRequests'),
      where('visibility', '==', 'network'),
      limit(120),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<BuyerRequest, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchMyBuyerRequests(uid: string): Promise<BuyerRequest[]> {
  const path = 'buyerRequests';
  try {
    const q = query(
      collection(db, 'buyerRequests'),
      where('ownerUid', '==', uid),
      limit(120),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<BuyerRequest, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export interface SaveBuyerRequestInput {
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
}

function generateDemandRefCode(regionId: string): string {
  const prefix = regionId.slice(0, 3).toUpperCase().replace(/[^A-Z]/g, 'X') || 'SY';
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `REQ-${prefix}-${rand}`;
}

export async function createBuyerRequest(
  office: Office,
  input: SaveBuyerRequestInput,
): Promise<BuyerRequest> {
  const docRef = doc(collection(db, 'buyerRequests'));
  const refCode = generateDemandRefCode(input.regionId);
  const minP = Math.max(0, Math.min(1000000000, Number(input.minPriceUsd) || 0));
  const maxP = Math.max(minP, Math.min(1000000000, Number(input.maxPriceUsd) || minP));

  const payload: Record<string, unknown> = {
    refCode,
    ownerUid: office.ownerUid,
    ownerOfficeId: office.id,
    ownerOfficeName: office.officeName.trim().slice(0, 100),
    ownerHandle: office.handle,
    ownerWhatsapp: office.whatsappNumber.slice(0, 20),
    visibility: input.visibility,
    status: input.status,
    category: input.category,
    transactionType: input.transactionType,
    regionId: input.regionId.trim().slice(0, 40),
    zoneNotes: input.zoneNotes.trim().slice(0, 160),
    minPriceUsd: minP,
    maxPriceUsd: maxP,
    minAreaSqm: Math.max(0, Math.min(10000000, Number(input.minAreaSqm) || 0)),
    preferredDeeds: input.preferredDeeds.slice(0, 6),
    requiredFeatures: input.requiredFeatures.slice(0, 12),
    notes: input.notes.trim().slice(0, 1000),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (typeof input.minRooms === 'number' && Number.isFinite(input.minRooms) && input.minRooms > 0) {
    payload.minRooms = Math.min(100, Math.round(input.minRooms));
  }

  try {
    await setDoc(docRef, payload);
    return {
      id: docRef.id,
      ...(payload as Omit<BuyerRequest, 'id'>),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `buyerRequests/${docRef.id}`);
  }
}

export async function updateBuyerRequestStatus(
  requestId: string,
  status: BuyerRequestStatus,
): Promise<void> {
  const path = `buyerRequests/${requestId}`;
  try {
    await updateDoc(doc(db, 'buyerRequests', requestId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteBuyerRequest(requestId: string): Promise<void> {
  const path = `buyerRequests/${requestId}`;
  try {
    await deleteDoc(doc(db, 'buyerRequests', requestId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

