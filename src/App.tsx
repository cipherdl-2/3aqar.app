import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import {
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  Bookmark,
  Building2,
  Columns3,
  CreditCard,
  EyeOff,
  FileText,
  Globe,
  Headphones,
  History,
  LayoutGrid,
  List,
  Lock,
  LogOut,
  MapPin,
  Megaphone,
  Menu,
  MessageCircle,
  Palette,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { auth, googleProvider, parseFirestoreErrorMessage, testConnection } from './lib/firebase';
import {
  createProperty,
  deleteProperty,
  fetchEntitlement,
  fetchMyBuyerRequests,
  fetchMyProperties,
  fetchMySupportRequests,
  fetchNetworkBuyerRequests,
  fetchNetworkOffices,
  fetchNetworkProperties,
  fetchOffice,
  fetchPlans,
  fetchPlatformSettings,
  fetchRegions,
  SavePropertyInput,
  updatePropertyDetails,
  updatePropertyStatus,
} from './lib/store';
import {
  AppView,
  BuyerRequest,
  CommissionPrefill,
  ContactAdminContext,
  DeedType,
  Entitlement,
  Language,
  MarketFilters,
  Office,
  PlanDefinition,
  PlatformSettings,
  Property,
  PropertyCategory,
  PropertyFeatureKey,
  PropertyStatus,
  RegionItem,
  SupportRequest,
  TransactionType,
} from './types';
import {
  APP_VERSION,
  CATEGORY_LABELS,
  DEED_LABELS,
  FEATURE_LABELS,
  MODERATION_LABELS,
  STATUS_LABELS,
  TRANSACTION_LABELS,
} from './lib/i18n';
import {
  DEFAULT_PLANS,
  getEffectiveVisibleMarketLimit,
  getPlanByTier,
  isUnlimitedCap,
} from './lib/plans';
import { MEDIA } from './lib/media';
import { DEFAULT_REGIONS, getRegionLabel } from './lib/regions';
import {
  buildAdminWhatsappUrl,
  buildWhatsappUrl,
  formatSyp,
  formatUsd,
  getTimestampMs,
  isRegionAllowed,
  openExternalSafe,
} from './lib/utils';
import {
  AccentColor,
  applyThemeToDocument,
  readStoredAccentColor,
  readStoredThemeMode,
  ThemeMode,
} from './lib/theme';
import { computeFairValue } from './lib/marketTools';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthGate } from './components/AuthGate';
import { AppearanceModal } from './components/AppearanceModal';
import { PropertyCard } from './components/PropertyCard';
import { PropertyDetailDrawer } from './components/PropertyDetailDrawer';
import { PropertyFormModal } from './components/PropertyFormModal';
import { ContactAdminModal } from './components/ContactAdminModal';
import { CompareModal } from './components/CompareModal';
import { BrochureModal } from './components/BrochureModal';
import { DigestModal } from './components/DigestModal';
import { BuyerDemandsView } from './components/BuyerDemandsView';
import { MarketInsightsAndToolsView } from './components/MarketInsightsAndToolsView';
import { ZoneExplorerView } from './components/ZoneExplorerView';
import { OfficesDirectoryView } from './components/OfficesDirectoryView';
import { ChangelogView, PlansView } from './components/PlansAndChangelogViews';
import { CapValue, getTierVisuals } from './components/TierVisuals';

const DEFAULT_FILTERS: MarketFilters = {
  search: '',
  category: 'all',
  transactionType: 'all',
  regionId: 'all',
  status: 'all',
  minPriceUsd: '',
  maxPriceUsd: '',
  minRooms: '',
  features: [],
  deedType: 'all',
  onlySaved: false,
  viewMode: 'grid',
};

function readPref<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function WorkspaceApp() {
  const [lang, setLang] = useState<Language>(() => readPref<Language>('aqar_lang', 'ar'));
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => readStoredThemeMode());
  const [accentColor, setAccentColor] = useState<AccentColor>(() => readStoredAccentColor());
  const [appearanceOpen, setAppearanceOpen] = useState(false);

  const [showSyp, setShowSyp] = useState<boolean>(() => readPref<boolean>('aqar_show_syp', true));
  const [sypRate, setSypRate] = useState<number>(() => readPref<number>('aqar_syp_rate', 11500));

  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => readPref<string[]>('aqar_favorites', []));
  const [compareIds, setCompareIds] = useState<string[]>(() => readPref<string[]>('aqar_compare_ids', []));
  const [compareOpen, setCompareOpen] = useState(false);
  const [digestOpen, setDigestOpen] = useState(false);
  const [brochureProperty, setBrochureProperty] = useState<Property | null>(null);
  const [commissionPrefill, setCommissionPrefill] = useState<CommissionPrefill | null>(null);

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [office, setOffice] = useState<Office | null>(null);
  const [officeLoading, setOfficeLoading] = useState(false);

  const [regions, setRegions] = useState<RegionItem[]>(DEFAULT_REGIONS);
  const [entitlement, setEntitlement] = useState<Entitlement | null>(null);
  const [plans, setPlans] = useState<PlanDefinition[]>(DEFAULT_PLANS);
  const [platformSettings, setPlatformSettings] = useState<PlatformSettings | null>(null);
  const [supportRequests, setSupportRequests] = useState<SupportRequest[]>([]);
  const [loadingRequests, setLoadingRequests] = useState(false);
  const [networkProperties, setNetworkProperties] = useState<Property[]>([]);
  const [myProperties, setMyProperties] = useState<Property[]>([]);
  const [networkDemands, setNetworkDemands] = useState<BuyerRequest[]>([]);
  const [myDemands, setMyDemands] = useState<BuyerRequest[]>([]);
  const [offices, setOffices] = useState<Office[]>([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [activeView, setActiveView] = useState<AppView>('market');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [filters, setFilters] = useState<MarketFilters>(DEFAULT_FILTERS);
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [announcementDismissed, setAnnouncementDismissed] = useState(false);

  const [selectedProperty, setSelectedProperty] = useState<Property | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingProperty, setEditingProperty] = useState<Property | null>(null);
  const [contactOpen, setContactOpen] = useState(false);
  const [contactContext, setContactContext] = useState<ContactAdminContext | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const ar = lang === 'ar';

  const openContactAdmin = useCallback((ctx?: ContactAdminContext) => {
    setContactContext(ctx || null);
    setContactOpen(true);
    setMobileNavOpen(false);
  }, []);

  const notify = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 3200);
  }, []);

  // Sync RTL/LTR direction and document language
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    localStorage.setItem('aqar_lang', JSON.stringify(lang));
  }, [lang]);

  // Sync AMOLED/Dark/Light mode and accent color
  useEffect(() => {
    applyThemeToDocument(themeMode, accentColor);
  }, [themeMode, accentColor]);

  useEffect(() => {
    localStorage.setItem('aqar_favorites', JSON.stringify(favoriteIds));
  }, [favoriteIds]);

  useEffect(() => {
    localStorage.setItem('aqar_compare_ids', JSON.stringify(compareIds));
  }, [compareIds]);

  useEffect(() => {
    localStorage.setItem('aqar_show_syp', JSON.stringify(showSyp));
  }, [showSyp]);

  useEffect(() => {
    localStorage.setItem('aqar_syp_rate', JSON.stringify(sypRate));
  }, [sypRate]);

  const toggleSaveProperty = useCallback(
    (propertyId: string) => {
      setFavoriteIds((prev) => {
        const exists = prev.includes(propertyId);
        notify(
          exists
            ? ar
              ? 'تمت الإزالة من المفضلة.'
              : 'Removed from shortlist.'
            : ar
              ? 'تم الحفظ في المفضلة.'
              : 'Saved to shortlist.',
        );
        return exists ? prev.filter((id) => id !== propertyId) : [...prev, propertyId];
      });
    },
    [ar, notify],
  );

  const toggleCompareProperty = useCallback(
    (propertyId: string) => {
      setCompareIds((prev) => {
        if (prev.includes(propertyId)) {
          return prev.filter((id) => id !== propertyId);
        }
        if (prev.length >= 3) {
          notify(
            ar
              ? 'يمكنك مقارنة 3 عقارات كحد أقصى في الوقت نفسه.'
              : 'You can compare up to 3 listings at once.',
          );
          return prev;
        }
        return [...prev, propertyId];
      });
    },
    [ar, notify],
  );

  useEffect(() => {
    void testConnection();
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setOffice(null);
        setEntitlement(null);
        setPlans(DEFAULT_PLANS);
        setPlatformSettings(null);
        setSupportRequests([]);
        setNetworkProperties([]);
        setMyProperties([]);
        setNetworkDemands([]);
        setMyDemands([]);
        setOffices([]);
        return;
      }
      setOfficeLoading(true);
      try {
        const found = await fetchOffice(nextUser.uid);
        setOffice(found);
      } catch (err) {
        setLoadError(parseFirestoreErrorMessage(err));
      } finally {
        setOfficeLoading(false);
      }
    });
    return unsub;
  }, []);

  const refreshSupportRequests = useCallback(async (uid: string) => {
    setLoadingRequests(true);
    try {
      const list = await fetchMySupportRequests(uid);
      list.sort((a, b) => getTimestampMs(b.createdAt) - getTimestampMs(a.createdAt));
      setSupportRequests(list);
    } catch {
      // Keep UI functional even if supportRequests index/rules are settling
    } finally {
      setLoadingRequests(false);
    }
  }, []);

  const refreshBuyerRequests = useCallback(async (uid: string) => {
    try {
      const [netReqs, ownReqs] = await Promise.all([
        fetchNetworkBuyerRequests(),
        fetchMyBuyerRequests(uid),
      ]);
      netReqs.sort((a, b) => getTimestampMs(b.createdAt) - getTimestampMs(a.createdAt));
      ownReqs.sort((a, b) => getTimestampMs(b.createdAt) - getTimestampMs(a.createdAt));
      setNetworkDemands(netReqs);
      setMyDemands(ownReqs);
    } catch {
      // Keep UI functional while new Firestore rules settle
    }
  }, []);

  const refreshAllData = useCallback(async (currentOffice: Office) => {
    setDataLoading(true);
    setLoadError(null);
    try {
      const [regList, ent, netProps, ownProps, officeList, planList, settingsDoc] = await Promise.all([
        fetchRegions(),
        fetchEntitlement(currentOffice.id),
        fetchNetworkProperties(),
        fetchMyProperties(currentOffice.ownerUid),
        fetchNetworkOffices(),
        fetchPlans(),
        fetchPlatformSettings(),
      ]);
      netProps.sort((a, b) => getTimestampMs(b.createdAt) - getTimestampMs(a.createdAt));
      ownProps.sort((a, b) => getTimestampMs(b.createdAt) - getTimestampMs(a.createdAt));
      setRegions(regList);
      setEntitlement(ent);
      setNetworkProperties(netProps);
      setMyProperties(ownProps);
      setOffices(officeList);
      setPlans(planList);
      setPlatformSettings(settingsDoc);
      if (settingsDoc?.defaultSypRate && !localStorage.getItem('aqar_syp_rate')) {
        setSypRate(settingsDoc.defaultSypRate);
      }
      void refreshSupportRequests(currentOffice.ownerUid);
      void refreshBuyerRequests(currentOffice.ownerUid);
    } catch (err) {
      setLoadError(parseFirestoreErrorMessage(err));
    } finally {
      setDataLoading(false);
    }
  }, [refreshSupportRequests, refreshBuyerRequests]);

  useEffect(() => {
    if (office) {
      void refreshAllData(office);
    }
  }, [office, refreshAllData]);

  const handleSignIn = async () => {
    await signInWithPopup(auth, googleProvider);
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  const handleSaveProperty = async (input: SavePropertyInput, editing: Property | null) => {
    if (!office) return;
    if (editing) {
      await updatePropertyDetails(editing, office, input);
      notify(ar ? 'تم حفظ تعديلات العقار.' : 'Listing updated.');
    } else {
      await createProperty(office, input);
      notify(ar ? 'تم نشر العقار وربطه بمكتبك.' : 'Listing published and locked to your office.');
    }
    await refreshAllData(office);
    setSelectedProperty(null);
  };

  const handleChangeStatus = async (property: Property, status: PropertyStatus) => {
    if (!office) return;
    await updatePropertyStatus(property.id, status);
    notify(ar ? 'تم تحديث حالة العقار.' : 'Listing status updated.');
    await refreshAllData(office);
    setSelectedProperty((prev) => (prev && prev.id === property.id ? { ...prev, status } : prev));
  };

  const handleDeleteProperty = async (property: Property) => {
    if (!office) return;
    await deleteProperty(property.id);
    notify(ar ? 'تم حذف العقار نهائياً.' : 'Listing deleted.');
    setSelectedProperty(null);
    await refreshAllData(office);
  };

  const applyFilterList = useCallback(
    (source: Property[]) => {
      const q = filters.search.trim().toLowerCase();
      const minP = filters.minPriceUsd ? Number(filters.minPriceUsd) : null;
      const maxP = filters.maxPriceUsd ? Number(filters.maxPriceUsd) : null;
      const minR = filters.minRooms ? Number(filters.minRooms) : null;

      return source.filter((p) => {
        // Hide admin-hidden listings from partner Market Feed (owners still see them in My Office)
        if (p.moderationStatus === 'hidden' && p.ownerUid !== office?.ownerUid) {
          return false;
        }
        // Respect region lock gate on partner listings
        const regionObj = regions.find((r) => r.id === p.regionId);
        if (regionObj && !isRegionAllowed(regionObj, entitlement) && p.ownerUid !== office?.ownerUid) {
          return false;
        }
        if (filters.onlySaved && !favoriteIds.includes(p.id)) return false;
        if (filters.category !== 'all' && p.category !== filters.category) return false;
        if (filters.transactionType !== 'all' && p.transactionType !== filters.transactionType) return false;
        if (filters.regionId !== 'all' && p.regionId !== filters.regionId) return false;
        if (filters.status !== 'all' && p.status !== filters.status) return false;
        if (filters.deedType !== 'all' && p.deedType !== filters.deedType) return false;
        if (minP !== null && Number.isFinite(minP) && p.priceUsd < minP) return false;
        if (maxP !== null && Number.isFinite(maxP) && p.priceUsd > maxP) return false;
        if (minR !== null && Number.isFinite(minR) && (p.rooms || 0) < minR) return false;
        if (filters.features.length > 0) {
          const hasAll = filters.features.every((f) => p.features?.includes(f));
          if (!hasAll) return false;
        }
        if (q) {
          const hay = [
            p.title,
            p.refCode,
            p.zoneLabel,
            p.addressText,
            p.ownerOfficeName,
            p.ownerHandle,
            p.description,
          ]
            .join(' ')
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
    },
    [filters, regions, entitlement, office, favoriteIds],
  );

  const filteredMarket = useMemo(
    () => applyFilterList(networkProperties),
    [applyFilterList, networkProperties],
  );

  const filteredMyOffice = useMemo(
    () => applyFilterList(myProperties),
    [applyFilterList, myProperties],
  );

  const effectiveVisibleLimit = useMemo(
    () => getEffectiveVisibleMarketLimit(entitlement, plans),
    [entitlement, plans],
  );

  const totalPartnerInNetwork = useMemo(
    () =>
      networkProperties.filter(
        (p) => p.ownerUid !== office?.ownerUid && p.moderationStatus !== 'hidden',
      ).length,
    [networkProperties, office],
  );

  const marketCapResult = useMemo(() => {
    let partnerShown = 0;
    let partnerTotal = 0;
    const cappedList: Property[] = [];
    for (const p of filteredMarket) {
      const isOwn = p.ownerUid === office?.ownerUid;
      if (isOwn) {
        cappedList.push(p);
        continue;
      }
      partnerTotal += 1;
      if (partnerShown < effectiveVisibleLimit) {
        cappedList.push(p);
        partnerShown += 1;
      }
    }
    return {
      cappedList,
      partnerShown,
      partnerTotal,
      lockedCount: Math.max(0, partnerTotal - partnerShown),
    };
  }, [filteredMarket, effectiveVisibleLimit, office]);

  const resetFilters = () => setFilters(DEFAULT_FILTERS);

  const toggleFilterFeature = (key: PropertyFeatureKey) => {
    setFilters((prev) => ({
      ...prev,
      features: prev.features.includes(key)
        ? prev.features.filter((f) => f !== key)
        : [...prev.features, key],
    }));
  };

  const allAccessibleListings = useMemo(() => {
    const map = new Map<string, Property>();
    for (const p of myProperties) map.set(p.id, p);
    for (const p of networkProperties) {
      if (p.moderationStatus === 'hidden' && p.ownerUid !== office?.ownerUid) continue;
      if (!map.has(p.id)) map.set(p.id, p);
    }
    return Array.from(map.values());
  }, [myProperties, networkProperties, office]);

  const fairValueMap = useMemo(() => {
    const map = new Map<string, ReturnType<typeof computeFairValue>>();
    for (const p of allAccessibleListings) {
      map.set(p.id, computeFairValue(p, allAccessibleListings));
    }
    return map;
  }, [allAccessibleListings]);

  const compareItems = useMemo(
    () =>
      compareIds
        .map((id) => allAccessibleListings.find((p) => p.id === id))
        .filter((p): p is Property => Boolean(p)),
    [compareIds, allAccessibleListings],
  );

  if (!authReady || officeLoading || !user || !office) {
    return (
      <>
        <AuthGate
          lang={lang}
          onToggleLang={() => setLang((prev) => (prev === 'ar' ? 'en' : 'ar'))}
          onOpenAppearance={() => setAppearanceOpen(true)}
          user={user}
          authLoading={!authReady || officeLoading}
          onSignIn={handleSignIn}
          onSignOut={handleSignOut}
          onOfficeCreated={(created) => setOffice(created)}
          regions={regions}
        />
        <AppearanceModal
          open={appearanceOpen}
          lang={lang}
          themeMode={themeMode}
          accentColor={accentColor}
          onChangeMode={setThemeMode}
          onChangeAccent={setAccentColor}
          onClose={() => setAppearanceOpen(false)}
        />
      </>
    );
  }

  const navItems: { id: AppView; labelAr: string; labelEn: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'market', labelAr: 'السوق المشترك', labelEn: 'Market Feed', icon: LayoutGrid },
    { id: 'demands', labelAr: 'طلبات المشترين', labelEn: 'Buyer Demands', icon: Sparkles },
    { id: 'tools', labelAr: 'المؤشر والأدوات', labelEn: 'Benchmarks & Tools', icon: BarChart3 },
    { id: 'zones', labelAr: 'خريطة المناطق', labelEn: 'Zones Explorer', icon: MapPin },
    { id: 'my-office', labelAr: 'عقارات مكتبي', labelEn: 'My Office', icon: Building2 },
    { id: 'offices', labelAr: 'المكاتب الشريكة', labelEn: 'Partner Offices', icon: Users },
    { id: 'plans', labelAr: 'الاشتراك والمناطق', labelEn: 'Plan & Regions', icon: CreditCard },
    { id: 'changelog', labelAr: 'سجل التغييرات', labelEn: 'Changelog', icon: History },
  ];

  const activeNavMeta = navItems.find((n) => n.id === activeView) || navItems[0];
  const displayProperties = activeView === 'my-office' ? filteredMyOffice : marketCapResult.cappedList;
  const selectableTowns = regions.filter((r) => r.level === 'town' || r.id === 'damascus');
  const currentPlan = getPlanByTier(plans, entitlement?.planTier || 'trial');
  const currentTierMeta = getTierVisuals(currentPlan.id);
  const TierIcon = currentTierMeta.icon;
  const isMarketUnlimited = isUnlimitedCap(currentPlan.id, effectiveVisibleLimit);
  const announcementText = ar ? platformSettings?.announcementAr?.trim() : platformSettings?.announcementEn?.trim();
  const openTicketsCount = supportRequests.filter((r) => r.status === 'open' || r.status === 'in_review').length;

  const openNewListingModal = () => {
    setEditingProperty(null);
    setFormOpen(true);
  };

  const sidebarContent = (
    <div className="flex flex-col h-full">
      <div className="h-16 px-5 border-b border-line flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src={MEDIA.brandEmblem}
            alt={ar ? 'شعار عقاري عندك' : '3aqar.app icon'}
            className="w-8 h-8 rounded-md object-cover border border-ink/15 shrink-0"
          />
          <div className="leading-tight min-w-0">
            <div className="text-base font-bold text-ink whitespace-nowrap truncate font-[var(--font-display)]">
              {ar ? 'عقاري عندك' : '3aqar.app'}
            </div>
            <div className="text-[10px] font-mono text-subtle tracking-tight whitespace-nowrap" dir="ltr">
              3aqar.app
            </div>
          </div>
        </div>
        <button
          onClick={() => setMobileNavOpen(false)}
          className="lg:hidden p-1.5 text-muted cursor-pointer"
          aria-label="Close navigation"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Office Identity Block */}
      <div className="px-5 py-4 border-b border-line space-y-1">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="text-sm font-bold text-ink truncate">{office.officeName}</span>
          {office.verified && (
            <ShieldCheck className="w-4 h-4 text-brand shrink-0" />
          )}
        </div>
        <div className="font-mono text-[11px] text-brand truncate" dir="ltr">
          {office.handle}
        </div>
        <div className="text-[11px] text-subtle flex items-center gap-1 pt-0.5">
          <MapPin className="w-3 h-3 shrink-0" />
          <span>{getRegionLabel(regions, office.townId, lang)}</span>
        </div>
      </div>

      {/* Primary Navigation */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeView === item.id;
          return (
            <button
              key={item.id}
              onClick={() => {
                setActiveView(item.id);
                setMobileNavOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-brand-surface text-on-brand-surface font-semibold'
                  : 'text-muted font-medium hover:bg-surface-muted hover:text-ink'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{ar ? item.labelAr : item.labelEn}</span>
              {item.id === 'my-office' && (
                <span className={`ms-auto font-mono text-xs tabular-nums ${active ? 'text-on-brand-surface' : 'text-subtle'}`}>
                  {myProperties.length}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Currency Rate & Footer */}
      <div className="p-4 border-t border-line space-y-3 text-xs">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label htmlFor="syp-toggle" className="text-muted font-medium cursor-pointer">
              {ar ? 'إظهار المعادل بالليرة' : 'Show SYP Estimate'}
            </label>
            <input
              id="syp-toggle"
              type="checkbox"
              checked={showSyp}
              onChange={(e) => setShowSyp(e.target.checked)}
              className="accent-brand w-4 h-4 cursor-pointer"
            />
          </div>
          {showSyp && (
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 bg-surface-muted border border-line rounded-md px-2.5 py-1.5">
                <span className="text-[11px] font-mono text-subtle whitespace-nowrap" dir="ltr">1 USD =</span>
                <input
                  type="number"
                  min={1}
                  dir="ltr"
                  value={sypRate}
                  onChange={(e) => setSypRate(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full px-1.5 py-0.5 text-xs font-mono bg-surface border border-line rounded focus:border-brand focus:outline-none text-start tabular-nums"
                />
              </div>
              {platformSettings?.defaultSypRate && platformSettings.defaultSypRate !== sypRate && (
                <button
                  type="button"
                  onClick={() => setSypRate(platformSettings.defaultSypRate!)}
                  className="text-[10px] text-brand hover:underline cursor-pointer"
                >
                  {ar
                    ? `استعادة سعر المنصة (${platformSettings.defaultSypRate.toLocaleString()})`
                    : `Reset to platform rate (${platformSettings.defaultSypRate.toLocaleString()})`}
                </button>
              )}
            </div>
          )}
        </div>

        {/* Contact Admin Sidebar Button */}
        <button
          type="button"
          onClick={() => openContactAdmin({ type: 'support' })}
          className="w-full h-9 px-3 rounded-md bg-brand-surface hover:bg-brand/15 border border-brand/20 text-on-brand-surface text-xs font-semibold flex items-center justify-between gap-2 transition-colors cursor-pointer"
        >
          <span className="inline-flex items-center gap-2 truncate">
            <Headphones className="w-3.5 h-3.5 text-brand shrink-0" />
            <span className="truncate">{ar ? 'تواصل مع الإدارة' : 'Contact Admin'}</span>
          </span>
          {openTicketsCount > 0 && (
            <span className="font-mono text-[10px] tabular-nums bg-surface px-1.5 py-0.5 rounded border border-brand/20">
              {openTicketsCount}
            </span>
          )}
        </button>

        <div className="flex items-center justify-between pt-2 border-t border-line">
          <button
            onClick={() => setActiveView('changelog')}
            className="font-mono text-[11px] text-subtle hover:text-brand cursor-pointer"
            dir="ltr"
          >
            v{APP_VERSION}
          </button>
          <button
            onClick={() => void handleSignOut()}
            className="inline-flex items-center gap-1.5 text-subtle hover:text-danger cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            {ar ? 'خروج' : 'Sign out'}
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-canvas text-on-canvas flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-[256px] shrink-0 bg-surface border-e border-line sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex bg-black/60 animate-backdrop-in">
          <div className="w-[264px] max-w-[85vw] bg-surface h-full border-e border-line animate-view-in">
            {sidebarContent}
          </div>
          <div className="flex-1" onClick={() => setMobileNavOpen(false)} aria-hidden="true" />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar Contract */}
        <header className="h-16 sticky top-0 z-30 bg-surface border-b border-line px-4 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-2 -ms-2 text-muted hover:text-ink cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-subtle hidden sm:inline whitespace-nowrap">
                {ar ? 'عقاري عندك' : '3aqar.app'}
              </span>
              <span aria-hidden="true" className="text-line hidden sm:inline">/</span>
              <h1 className="font-bold text-ink truncate">
                {ar ? activeNavMeta.labelAr : activeNavMeta.labelEn}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setAppearanceOpen(true)}
              title={ar ? 'المظهر والألوان' : 'Appearance & Accent'}
              aria-label={ar ? 'المظهر والألوان' : 'Appearance & Accent'}
              className="w-9 h-9 inline-flex items-center justify-center text-ink bg-surface border border-line rounded-md hover:bg-surface-muted hover:border-brand/50 transition-colors shrink-0 cursor-pointer"
            >
              <Palette className="w-4 h-4 text-brand" />
            </button>

            <button
              onClick={() => setLang((prev) => (prev === 'ar' ? 'en' : 'ar'))}
              className="inline-flex items-center gap-1.5 px-3 h-9 text-xs font-medium text-ink bg-surface border border-line rounded-md hover:bg-surface-muted whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5 text-muted" />
              {ar ? 'EN' : 'عربي'}
            </button>

            <button
              onClick={openNewListingModal}
              className="inline-flex items-center gap-1.5 px-4 h-9 bg-brand hover:bg-brand-hover text-on-brand text-xs sm:text-sm font-bold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              {ar ? 'إضافة عقار' : 'Add Listing'}
            </button>
          </div>
        </header>

        {/* Main Scrollable Viewport */}
        <main className="flex-1 p-4 lg:p-8 max-w-[1440px] w-full mx-auto space-y-6">
          {/* Optional Admin Platform Announcement Banner */}
          {announcementText && !announcementDismissed && (
            <div className="px-4 py-3 rounded-lg bg-brand-surface border border-brand/25 text-xs text-on-brand-surface flex items-center justify-between gap-3 animate-view-in">
              <div className="flex items-center gap-2.5 min-w-0">
                <Megaphone className="w-4 h-4 text-brand shrink-0" />
                <span className="font-medium leading-relaxed">{announcementText}</span>
              </div>
              <button
                type="button"
                onClick={() => setAnnouncementDismissed(true)}
                className="p-1 text-on-brand-surface/70 hover:text-on-brand-surface rounded cursor-pointer shrink-0"
                aria-label={ar ? 'إخفاء الإعلان' : 'Dismiss announcement'}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {loadError && (
            <div className="p-4 rounded-lg bg-danger-surface border border-danger/25 text-xs text-on-danger-surface flex items-center justify-between gap-4">
              <span className="break-words">{loadError}</span>
              <button
                onClick={() => void refreshAllData(office)}
                className="underline font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              >
                {ar ? 'إعادة المحاولة' : 'Retry'}
              </button>
            </div>
          )}

          {(activeView === 'market' || activeView === 'my-office') && (
            <div className="space-y-6 animate-view-in">
              {/* Architectural Market Hero Banner (Market Feed only) */}
              {activeView === 'market' && (
                <section className={`relative rounded-xl overflow-hidden border ${currentTierMeta.heroBorderClass} bg-neutral-950 min-h-[192px] flex items-end`}>
                  <div className={`absolute top-0 inset-x-0 h-1 z-20 ${currentTierMeta.topBarClass}`} />
                  <img
                    src={MEDIA.marketHeroArbin}
                    alt={ar ? 'السوق العقاري المشترك — عربين ريف دمشق' : 'Collaborative Real Estate Market — Arbin, Rif Dimashq'}
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-cover opacity-68"
                  />
                  <div className={`absolute inset-0 ${currentTierMeta.heroOverlayClass}`} />
                  <div className="relative z-10 w-full p-5 sm:p-6 flex flex-wrap items-end justify-between gap-4">
                    <div className="space-y-2 max-w-2xl">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border backdrop-blur-sm text-[11px] font-bold ${currentTierMeta.heroBadgeClass}`}
                        >
                          <TierIcon className="w-3.5 h-3.5 shrink-0" />
                          <span>{ar ? `باقة ${currentPlan.nameAr}` : `${currentPlan.nameEn} Tier`}</span>
                          <span className="opacity-50">·</span>
                          <CapValue
                            tier={currentPlan.id}
                            limit={effectiveVisibleLimit}
                            lang={lang}
                            className="font-mono text-[11px]"
                            iconClassName="w-3.5 h-3.5"
                          />
                        </span>
                        <span className="text-[11px] font-medium tracking-wide text-white/75">
                          {ar ? 'شبكة مكاتب عربين · ريف دمشق' : 'Arbin Office Network · Rif Dimashq'}
                        </span>
                      </div>
                      <h2 className="text-xl sm:text-2xl font-bold text-white leading-tight">
                        {ar
                          ? 'السوق العقاري المشترك بين المكاتب الموثقة'
                          : 'Verified Multi-Office Property Market'}
                      </h2>
                      <p className="text-xs sm:text-sm text-white/85 leading-relaxed">
                        {isMarketUnlimited
                          ? ar
                            ? `باقتك (${currentPlan.nameAr}) تمنحك وصولاً مفتوحاً لاستعراض كافة عروض الشبكة الشريكة. كل عرض مقفل ومرتبط باسم المكتب المنشئ.`
                            : `Your ${currentPlan.nameEn} plan grants unlimited browsing across all partner listings. Every property stays permanently locked to its originating office.`
                          : ar
                            ? `باقتك الحالية (${currentPlan.nameAr}) تتيح استعراض حتى ${effectiveVisibleLimit} عرض شريك. كل عرض مقفل ومرتبط باسم المكتب المنشئ.`
                            : `Your ${currentPlan.nameEn} plan displays up to ${effectiveVisibleLimit} partner listings. Every property stays permanently locked to its originating office.`}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => openContactAdmin({ type: 'plan_upgrade', targetTier: entitlement?.planTier === 'enterprise' ? 'enterprise' : 'pro' })}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-white/15 hover:bg-white/25 backdrop-blur-sm border border-white/25 text-white text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <Headphones className="w-3.5 h-3.5" />
                        {ar ? 'تواصل مع الإدارة' : 'Contact Admin'}
                      </button>
                      <button
                        type="button"
                        onClick={openNewListingModal}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-brand hover:bg-brand-hover text-on-brand text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        {ar ? 'نشر عقار جديد' : 'Publish Listing'}
                      </button>
                    </div>
                  </div>
                </section>
              )}

              {/* Compact KPI Summary Strip */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-surface border border-line rounded-lg px-4 py-3.5 flex flex-col gap-1">
                  <div className="flex items-center justify-between gap-2 text-xs text-subtle">
                    <span className="truncate">{ar ? 'عروض السوق الظاهرة / المتاحة' : 'Visible / Market Feed'}</span>
                    <Building2 className="w-4 h-4 text-subtle shrink-0" />
                  </div>
                  <div className="font-mono text-2xl font-bold text-ink tabular-nums mt-0.5" dir="ltr">
                    {activeView === 'market'
                      ? `${marketCapResult.partnerShown} / ${Math.max(marketCapResult.partnerShown, totalPartnerInNetwork)}`
                      : networkProperties.length}
                  </div>
                </div>
                <div className="bg-surface border border-line rounded-lg px-4 py-3.5 flex flex-col gap-1">
                  <div className="flex items-center justify-between gap-2 text-xs text-subtle">
                    <span className="truncate">{ar ? 'عقارات مكتبي المقفلة' : 'My Locked Inventory'}</span>
                    <Lock className="w-4 h-4 text-brand shrink-0" />
                  </div>
                  <div className="font-mono text-2xl font-bold text-brand tabular-nums mt-0.5">
                    {myProperties.length}
                  </div>
                </div>
                <div className="bg-surface border border-line rounded-lg px-4 py-3.5 flex flex-col gap-1">
                  <div className="flex items-center justify-between gap-2 text-xs text-subtle">
                    <span className="truncate">{ar ? 'المكاتب الشريكة' : 'Partner Offices'}</span>
                    <Users className="w-4 h-4 text-subtle shrink-0" />
                  </div>
                  <div className="font-mono text-2xl font-bold text-ink tabular-nums mt-0.5">
                    {Math.max(1, offices.length)}
                  </div>
                </div>
                <div
                  className={`relative overflow-hidden bg-surface ${currentTierMeta.cardGradientClass} border ${currentTierMeta.borderClass} rounded-lg px-4 py-3.5 flex flex-col gap-1`}
                >
                  <div className={`absolute top-0 inset-x-0 h-[3px] ${currentTierMeta.topBarClass}`} />
                  <div className="flex items-center justify-between gap-2 text-xs text-subtle">
                    <span className="truncate">{ar ? 'الباقة وحد العرض' : 'Plan & Feed Cap'}</span>
                    <span
                      className={`w-6 h-6 rounded-md border flex items-center justify-center shrink-0 ${currentTierMeta.iconBoxClass}`}
                    >
                      <TierIcon className={`w-3.5 h-3.5 ${currentTierMeta.iconTextClass}`} />
                    </span>
                  </div>
                  <div className="text-base font-bold text-ink mt-1 flex items-center gap-1.5 truncate">
                    <span className="truncate">{ar ? currentPlan.nameAr : currentPlan.nameEn}</span>
                    <CapValue
                      tier={currentPlan.id}
                      limit={effectiveVisibleLimit}
                      lang={lang}
                      withParens
                      className={`font-mono text-xs font-semibold shrink-0 ${currentTierMeta.accentTextClass}`}
                      iconClassName="w-4 h-4"
                    />
                  </div>
                </div>
              </div>

              {/* Filter & Search Toolbar */}
              <div className="bg-surface border border-line rounded-lg p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  {/* Search Input */}
                  <div className="relative flex-1 min-w-[220px]">
                    <Search className="w-4 h-4 text-subtle absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
                    <input
                      value={filters.search}
                      onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value }))}
                      placeholder={
                        ar
                          ? 'ابحث بالحي، الرمز، العنوان أو اسم المكتب...'
                          : 'Search by zone, ref code, title, or office...'
                      }
                      className="w-full ps-9 pe-3 py-2 text-sm bg-canvas border border-line rounded-md focus:bg-surface focus:border-brand focus:outline-none"
                    />
                  </div>

                  {/* Category Segmented Tabs */}
                  <div className="flex items-center gap-1 p-1 bg-surface-muted rounded-md overflow-x-auto">
                    {(['all', 'residential', 'commercial', 'land'] as const).map((cat) => (
                      <button
                        key={cat}
                        onClick={() => setFilters((prev) => ({ ...prev, category: cat }))}
                        className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          filters.category === cat
                            ? 'bg-surface text-ink border border-line shadow-sm'
                            : 'text-muted hover:text-ink'
                        }`}
                      >
                        {cat === 'all' ? (ar ? 'الكل' : 'All') : CATEGORY_LABELS[cat as PropertyCategory][lang]}
                      </button>
                    ))}
                  </div>

                  {/* Deal Toggle */}
                  <div className="flex items-center gap-1 p-1 bg-surface-muted rounded-md">
                    {(['all', 'sale', 'lease'] as const).map((tx) => (
                      <button
                        key={tx}
                        onClick={() => setFilters((prev) => ({ ...prev, transactionType: tx }))}
                        className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          filters.transactionType === tx
                            ? 'bg-surface text-ink border border-line shadow-sm'
                            : 'text-muted hover:text-ink'
                        }`}
                      >
                        {tx === 'all' ? (ar ? 'بيع وإيجار' : 'Any Deal') : TRANSACTION_LABELS[tx as TransactionType][lang]}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-2 shrink-0 flex-wrap">
                    <button
                      type="button"
                      onClick={() => setFilters((prev) => ({ ...prev, onlySaved: !prev.onlySaved }))}
                      className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                        filters.onlySaved
                          ? 'bg-brand border-brand text-on-brand'
                          : 'bg-surface border-line text-muted hover:text-ink'
                      }`}
                    >
                      <Bookmark className={`w-3.5 h-3.5 ${filters.onlySaved ? 'fill-current' : ''}`} />
                      <span>{ar ? 'المفضلة' : 'Saved'}</span>
                      {favoriteIds.length > 0 && (
                        <span className="font-mono text-[10px] tabular-nums">({favoriteIds.length})</span>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => setDigestOpen(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-line rounded-md bg-surface text-muted hover:text-ink hover:border-brand/40 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5 text-brand" />
                      {ar ? 'نشرة الواتساب' : 'Digest'}
                    </button>

                    <button
                      onClick={() => setShowAdvancedFilters((prev) => !prev)}
                      className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                        showAdvancedFilters
                          ? 'bg-brand-surface border-brand/40 text-on-brand-surface'
                          : 'bg-surface border-line text-muted hover:text-ink'
                      }`}
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5" />
                      {ar ? 'تصفية متقدمة' : 'Filters'}
                    </button>

                    <div className="inline-flex border border-line rounded-md overflow-hidden">
                      <button
                        onClick={() => setFilters((prev) => ({ ...prev, viewMode: 'grid' }))}
                        aria-label="Grid view"
                        className={`p-2 cursor-pointer ${
                          filters.viewMode === 'grid' ? 'bg-surface-muted text-ink' : 'text-subtle hover:text-ink'
                        }`}
                      >
                        <LayoutGrid className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setFilters((prev) => ({ ...prev, viewMode: 'table' }))}
                        aria-label="Table view"
                        className={`p-2 cursor-pointer border-s border-line ${
                          filters.viewMode === 'table' ? 'bg-surface-muted text-ink' : 'text-subtle hover:text-ink'
                        }`}
                      >
                        <List className="w-4 h-4" />
                      </button>
                    </div>

                    <button
                      onClick={() => void refreshAllData(office)}
                      title={ar ? 'تحديث البيانات' : 'Refresh'}
                      className="p-2 border border-line rounded-md text-subtle hover:text-ink hover:bg-canvas cursor-pointer"
                    >
                      <RefreshCw className={`w-4 h-4 ${dataLoading ? 'animate-spin' : ''}`} />
                    </button>
                  </div>
                </div>

                {showAdvancedFilters && (
                  <div className="pt-3 border-t border-line space-y-3">
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                      <select
                        value={filters.regionId}
                        onChange={(e) => setFilters((prev) => ({ ...prev, regionId: e.target.value }))}
                        className="px-3 py-2 text-xs bg-canvas border border-line rounded-md focus:border-brand focus:outline-none"
                      >
                        <option value="all">{ar ? 'جميع المناطق المتاحة' : 'All Unlocked Zones'}</option>
                        {selectableTowns.map((t) => {
                          const allowed = isRegionAllowed(t, entitlement);
                          return (
                            <option key={t.id} value={t.id} disabled={!allowed}>
                              {ar ? t.nameAr : t.nameEn}
                              {!allowed ? (ar ? ' (مقفلة)' : ' (Locked)') : ''}
                            </option>
                          );
                        })}
                      </select>

                      <input
                        type="number"
                        dir="ltr"
                        placeholder={ar ? 'أقل سعر $' : 'Min USD'}
                        value={filters.minPriceUsd}
                        onChange={(e) => setFilters((prev) => ({ ...prev, minPriceUsd: e.target.value }))}
                        className="px-3 py-2 text-xs font-mono bg-canvas border border-line rounded-md focus:border-brand focus:outline-none text-start"
                      />

                      <input
                        type="number"
                        dir="ltr"
                        placeholder={ar ? 'أعلى سعر $' : 'Max USD'}
                        value={filters.maxPriceUsd}
                        onChange={(e) => setFilters((prev) => ({ ...prev, maxPriceUsd: e.target.value }))}
                        className="px-3 py-2 text-xs font-mono bg-canvas border border-line rounded-md focus:border-brand focus:outline-none text-start"
                      />

                      <input
                        type="number"
                        dir="ltr"
                        placeholder={ar ? 'الحد الأدنى للغرف' : 'Min Rooms'}
                        value={filters.minRooms}
                        onChange={(e) => setFilters((prev) => ({ ...prev, minRooms: e.target.value }))}
                        className="px-3 py-2 text-xs font-mono bg-canvas border border-line rounded-md focus:border-brand focus:outline-none text-start"
                      />

                      <select
                        value={filters.deedType}
                        onChange={(e) =>
                          setFilters((prev) => ({ ...prev, deedType: e.target.value as 'all' | DeedType }))
                        }
                        className="px-3 py-2 text-xs bg-canvas border border-line rounded-md focus:border-brand focus:outline-none"
                      >
                        <option value="all">{ar ? 'جميع أنواع الطابو' : 'All Deed Types'}</option>
                        {(Object.keys(DEED_LABELS) as DeedType[]).map((d) => (
                          <option key={d} value={d}>
                            {DEED_LABELS[d][lang]}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {(['solar_power', 'inverter', 'water_tank', 'elevator', 'parking', 'heating', 'furnished', 'street_front', 'paved_road'] as PropertyFeatureKey[]).map((key) => {
                        const active = filters.features.includes(key);
                        return (
                          <button
                            key={key}
                            onClick={() => toggleFilterFeature(key)}
                            className={`px-2.5 py-1 text-[11px] font-medium rounded border transition-colors cursor-pointer ${
                              active
                                ? 'bg-brand-surface text-on-brand-surface border-brand/40'
                                : 'bg-surface text-muted border-line hover:border-brand/40'
                            }`}
                          >
                            {FEATURE_LABELS[key][lang]}
                          </button>
                        );
                      })}
                      <button
                        onClick={resetFilters}
                        className="ms-auto text-xs text-danger hover:underline cursor-pointer"
                      >
                        {ar ? 'مسح التصفية' : 'Reset filters'}
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Listings Content */}
              {dataLoading && displayProperties.length === 0 ? (
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="bg-surface border border-line rounded-lg overflow-hidden animate-pulse">
                      <div className="aspect-[4/3] bg-surface-muted" />
                      <div className="p-4 space-y-2.5">
                        <div className="h-3 bg-surface-muted rounded w-1/2" />
                        <div className="h-4 bg-surface-muted rounded w-4/5" />
                        <div className="h-3 bg-surface-muted rounded w-2/3" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : displayProperties.length === 0 ? (
                <div className="bg-surface border border-line rounded-xl p-10 text-center space-y-4">
                  <img
                    src={MEDIA.emptyCourtyard}
                    alt={ar ? 'لا توجد عقارات مطابقة' : 'No matching listings'}
                    referrerPolicy="no-referrer"
                    className="w-56 h-36 object-cover rounded-lg border border-line mx-auto opacity-90"
                  />
                  <div className="space-y-1.5">
                    <h3 className="text-base font-bold text-ink">
                      {activeView === 'my-office'
                        ? ar
                          ? 'لم يضف مكتبك أي عقار بعد'
                          : 'Your office has not published any listings yet'
                        : ar
                          ? 'لا توجد عقارات مطابقة لخيارات البحث الحالية'
                          : 'No listings match the current filters'}
                    </h3>
                    <p className="text-sm text-subtle max-w-md mx-auto">
                      {ar
                        ? 'ابدأ بإضافة أول عقار سكني أو تجاري أو أرض ليظهر فوراً في شبكة مكاتب عربين مرتبطاً ومقفلاً باسم مكتبك.'
                        : 'Add your first residential, commercial, or land property to share it across the Arbin office network locked to your office.'}
                    </p>
                  </div>
                  <div className="pt-1 flex flex-wrap items-center justify-center gap-3">
                    <button
                      onClick={openNewListingModal}
                      className="inline-flex items-center gap-2 px-5 py-2.5 bg-brand hover:bg-brand-hover text-on-brand text-sm font-semibold rounded-md cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      {ar ? 'إضافة أول عقار' : 'Add First Listing'}
                    </button>
                    {filters.search || filters.category !== 'all' || filters.transactionType !== 'all' ? (
                      <button
                        onClick={resetFilters}
                        className="px-4 py-2.5 border border-line bg-surface hover:bg-canvas text-sm text-muted rounded-md cursor-pointer"
                      >
                        {ar ? 'مسح البحث' : 'Clear filters'}
                      </button>
                    ) : null}
                  </div>
                </div>
              ) : filters.viewMode === 'grid' ? (
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {displayProperties.map((prop) => (
                    <PropertyCard
                      key={prop.id}
                      property={prop}
                      lang={lang}
                      regions={regions}
                      showSyp={showSyp}
                      sypRate={sypRate}
                      isOwn={prop.ownerUid === office.ownerUid}
                      isSaved={favoriteIds.includes(prop.id)}
                      isCompared={compareIds.includes(prop.id)}
                      fairValue={fairValueMap.get(prop.id)}
                      onToggleSave={toggleSaveProperty}
                      onToggleCompare={toggleCompareProperty}
                      onSelect={setSelectedProperty}
                    />
                  ))}
                </div>
              ) : (
                <div className="bg-surface border border-line rounded-lg overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-line bg-surface-muted text-xs text-subtle">
                          <th className="text-start font-medium px-4 py-3">{ar ? 'الرمز' : 'Ref'}</th>
                          <th className="text-start font-medium px-4 py-3">{ar ? 'العقار' : 'Property'}</th>
                          <th className="text-start font-medium px-4 py-3">{ar ? 'النوع' : 'Type'}</th>
                          <th className="text-start font-medium px-4 py-3">{ar ? 'المنطقة' : 'Zone'}</th>
                          <th className="text-end font-medium px-4 py-3">{ar ? 'المساحة' : 'Area'}</th>
                          <th className="text-end font-medium px-4 py-3">{ar ? 'السعر' : 'Price'}</th>
                          <th className="text-start font-medium px-4 py-3">{ar ? 'المكتب المالك' : 'Owner'}</th>
                          <th className="text-start font-medium px-4 py-3">{ar ? 'الحالة' : 'Status'}</th>
                          <th className="text-end font-medium px-4 py-3">{ar ? 'تواصل' : 'Action'}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line">
                        {displayProperties.map((prop) => {
                          const isOwnProp = prop.ownerUid === office.ownerUid;
                          return (
                            <tr
                              key={prop.id}
                              onClick={() => setSelectedProperty(prop)}
                              className="hover:bg-canvas cursor-pointer"
                            >
                              <td className="px-4 py-2.5 font-mono text-xs text-subtle whitespace-nowrap" dir="ltr">
                                {prop.refCode}
                              </td>
                              <td className="px-4 py-2.5 font-medium text-ink max-w-[260px]">
                                <div className="truncate">{prop.title}</div>
                                {isOwnProp && prop.moderationStatus && prop.moderationStatus !== 'approved' && (
                                  <div
                                    className={`mt-0.5 inline-flex items-center gap-1 text-[10px] font-semibold ${
                                      prop.moderationStatus === 'hidden' ? 'text-danger' : 'text-lock'
                                    }`}
                                  >
                                    {prop.moderationStatus === 'hidden' ? (
                                      <EyeOff className="w-3 h-3 shrink-0" />
                                    ) : (
                                      <AlertTriangle className="w-3 h-3 shrink-0" />
                                    )}
                                    <span>{MODERATION_LABELS[prop.moderationStatus][lang]}</span>
                                  </div>
                                )}
                              </td>
                              <td className="px-4 py-2.5 text-xs text-muted whitespace-nowrap">
                                {CATEGORY_LABELS[prop.category][lang]} · {TRANSACTION_LABELS[prop.transactionType][lang]}
                              </td>
                              <td className="px-4 py-2.5 text-xs text-muted whitespace-nowrap">
                                {getRegionLabel(regions, prop.regionId, lang)} · {prop.zoneLabel}
                              </td>
                              <td className="px-4 py-2.5 text-end font-mono text-xs tabular-nums whitespace-nowrap text-ink">
                                {prop.areaSqm} m²
                              </td>
                              <td className="px-4 py-2.5 text-end font-mono text-xs font-semibold text-ink tabular-nums whitespace-nowrap" dir="ltr">
                                {formatUsd(prop.priceUsd)}
                                {showSyp && (
                                  <div className="text-[10px] font-normal text-subtle">
                                    ≈ {formatSyp(prop.priceUsd, sypRate)} SYP
                                  </div>
                                )}
                              </td>
                              <td className="px-4 py-2.5 text-xs whitespace-nowrap">
                                <span
                                  className={`inline-flex items-center gap-1 font-medium ${
                                    isOwnProp ? 'text-on-brand-surface' : 'text-muted'
                                  }`}
                                >
                                  {isOwnProp ? (
                                    <ShieldCheck className="w-3.5 h-3.5 text-brand shrink-0" />
                                  ) : (
                                    <Lock className="w-3 h-3 text-lock shrink-0" />
                                  )}
                                  {prop.ownerOfficeName}
                                </span>
                              </td>
                              <td className="px-4 py-2.5 text-xs font-medium whitespace-nowrap">
                                <span
                                  className={
                                    prop.status === 'available'
                                      ? 'text-whatsapp'
                                      : prop.status === 'reserved'
                                        ? 'text-lock'
                                        : 'text-subtle'
                                  }
                                >
                                  {STATUS_LABELS[prop.status][lang]}
                                </span>
                              </td>
                              <td
                                className="px-4 py-2.5 text-end whitespace-nowrap"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <button
                                  onClick={() =>
                                    openExternalSafe(buildWhatsappUrl(prop, office, lang, regions))
                                  }
                                  className="inline-flex items-center gap-1 px-2.5 py-1 bg-whatsapp hover:bg-whatsapp-hover text-on-whatsapp text-xs font-medium rounded cursor-pointer"
                                >
                                  <MessageCircle className="w-3 h-3" />
                                  WA
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
              {/* Plan Visibility Cap Upgrade Banner */}
              {activeView === 'market' && marketCapResult.lockedCount > 0 && (
                <div className="bg-surface border border-brand/30 rounded-xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4 animate-view-in">
                  <div className="flex items-start gap-3.5 min-w-0 max-w-2xl">
                    <div className="w-10 h-10 rounded-lg bg-lock-surface border border-lock/25 text-lock flex items-center justify-center shrink-0">
                      <Lock className="w-5 h-5" />
                    </div>
                    <div className="space-y-1">
                      <div className="text-sm font-bold text-ink">
                        {ar
                          ? `يتم عرض ${marketCapResult.partnerShown} من أصل ${marketCapResult.partnerTotal} عرض شريك مطابق (${marketCapResult.lockedCount} عرض إضافي مقفل)`
                          : `Showing ${marketCapResult.partnerShown} of ${marketCapResult.partnerTotal} matching partner listings (${marketCapResult.lockedCount} more locked)`}
                      </div>
                      <p className="text-xs text-muted leading-relaxed">
                        {ar
                          ? `وصلت إلى الحد الأقصى للعرض في باقة ${currentPlan.nameAr} (${effectiveVisibleLimit} عرض شريك). قم بترقية الباقة عبر الإدارة لفتح بقية عروض الشبكة فوراً.`
                          : `You reached the visible partner limit for the ${currentPlan.nameEn} plan (${effectiveVisibleLimit} listings). Request an upgrade from Admin to view the rest.`}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    {platformSettings?.adminWhatsapp && (
                      <button
                        type="button"
                        onClick={() => {
                          const url = buildAdminWhatsappUrl(
                            platformSettings.adminWhatsapp!,
                            office,
                            ar ? 'طلب ترقية الباقة' : 'Plan Upgrade Request',
                            ar
                              ? `أرغب في فتح باقي العروض (${marketCapResult.lockedCount} عرض إضافي مقفل حالياً).`
                              : `I would like to unlock the remaining ${marketCapResult.lockedCount} partner listings.`,
                            lang,
                          );
                          if (url) openExternalSafe(url);
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-whatsapp hover:bg-whatsapp-hover text-on-whatsapp text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        {ar ? 'واتساب الإدارة' : 'WhatsApp Admin'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        openContactAdmin({
                          type: 'plan_upgrade',
                          targetTier: entitlement?.planTier === 'enterprise' ? 'enterprise' : 'pro',
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-brand hover:bg-brand-hover text-on-brand text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <span>{ar ? 'طلب ترقية الباقة' : 'Request Upgrade'}</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeView === 'demands' && (
            <BuyerDemandsView
              lang={lang}
              office={office}
              regions={regions}
              networkRequests={networkDemands}
              myRequests={myDemands}
              allAccessibleListings={allAccessibleListings}
              showSyp={showSyp}
              sypRate={sypRate}
              onSelectProperty={setSelectedProperty}
              onRefresh={() => refreshBuyerRequests(office.ownerUid)}
              onNotify={notify}
            />
          )}

          {activeView === 'tools' && (
            <MarketInsightsAndToolsView
              lang={lang}
              regions={regions}
              properties={allAccessibleListings}
              showSyp={showSyp}
              sypRate={sypRate}
              prefill={commissionPrefill}
              onClearPrefill={() => setCommissionPrefill(null)}
              onNotify={notify}
            />
          )}

          {activeView === 'zones' && (
            <ZoneExplorerView
              lang={lang}
              regions={regions}
              properties={networkProperties.filter((p) => p.moderationStatus !== 'hidden' || p.ownerUid === office.ownerUid)}
              entitlement={entitlement}
              onSelectProperty={setSelectedProperty}
              onFilterByRegion={(regionId) => {
                setFilters((prev) => ({ ...prev, regionId }));
                setActiveView('market');
              }}
              onContactAdmin={openContactAdmin}
            />
          )}

          {activeView === 'offices' && (
            <OfficesDirectoryView
              lang={lang}
              offices={offices}
              currentOffice={office}
              networkProperties={networkProperties.filter((p) => p.moderationStatus !== 'hidden' || p.ownerUid === office.ownerUid)}
              regions={regions}
              onOfficeUpdated={(next) => setOffice(next)}
              onNotify={notify}
            />
          )}

          {activeView === 'plans' && (
            <PlansView
              lang={lang}
              office={office}
              entitlement={entitlement}
              plans={plans}
              regions={regions}
              ownListingCount={myProperties.length}
              visiblePartnerCount={totalPartnerInNetwork}
              onContactAdmin={openContactAdmin}
            />
          )}

          {activeView === 'changelog' && <ChangelogView lang={lang} />}
        </main>
      </div>

      {/* Floating Compare Bar */}
      {compareItems.length > 0 && (
        <div className="fixed bottom-5 start-1/2 -translate-x-1/2 rtl:translate-x-1/2 z-40 px-4 py-2.5 rounded-xl bg-surface border border-brand/50 shadow-2xl flex items-center gap-3 animate-toast-in no-print">
          <div className="flex items-center gap-2 text-xs font-bold text-ink whitespace-nowrap">
            <Columns3 className="w-4 h-4 text-brand" />
            <span>
              {ar ? `المقارنة (${compareItems.length}/3)` : `Compare (${compareItems.length}/3)`}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setCompareOpen(true)}
            className="px-3.5 py-1.5 rounded-md bg-brand hover:bg-brand-hover text-on-brand text-xs font-bold cursor-pointer whitespace-nowrap"
          >
            {ar ? 'فتح المقارنة' : 'Open Matrix'}
          </button>
          <button
            type="button"
            onClick={() => setCompareIds([])}
            className="p-1 text-subtle hover:text-ink cursor-pointer"
            aria-label={ar ? 'مسح المقارنة' : 'Clear compare'}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Drawers & Modals */}
      <PropertyDetailDrawer
        property={selectedProperty}
        lang={lang}
        currentOffice={office}
        entitlement={entitlement}
        regions={regions}
        showSyp={showSyp}
        sypRate={sypRate}
        isSaved={selectedProperty ? favoriteIds.includes(selectedProperty.id) : false}
        isCompared={selectedProperty ? compareIds.includes(selectedProperty.id) : false}
        fairValue={selectedProperty ? fairValueMap.get(selectedProperty.id) : null}
        onToggleSave={toggleSaveProperty}
        onToggleCompare={toggleCompareProperty}
        onOpenBrochure={(prop) => setBrochureProperty(prop)}
        onOpenCalculator={(prop) => {
          setCommissionPrefill({
            priceUsd: prop.priceUsd,
            transactionType: prop.transactionType,
            deedType: prop.deedType,
            title: prop.title,
            refCode: prop.refCode,
          });
          setSelectedProperty(null);
          setActiveView('tools');
        }}
        onClose={() => setSelectedProperty(null)}
        onEdit={(prop) => {
          setSelectedProperty(null);
          setEditingProperty(prop);
          setFormOpen(true);
        }}
        onChangeStatus={handleChangeStatus}
        onDelete={handleDeleteProperty}
        onContactAdmin={(ctx) => {
          setSelectedProperty(null);
          openContactAdmin(ctx);
        }}
      />

      <PropertyFormModal
        open={formOpen}
        editing={editingProperty}
        lang={lang}
        regions={regions}
        entitlement={entitlement}
        sypRate={sypRate}
        onClose={() => setFormOpen(false)}
        onSave={handleSaveProperty}
      />

      <ContactAdminModal
        open={contactOpen}
        onClose={() => setContactOpen(false)}
        lang={lang}
        office={office}
        plans={plans}
        regions={regions}
        settings={platformSettings}
        context={contactContext}
        requests={supportRequests}
        loadingRequests={loadingRequests}
        onRequestCreated={(req) => {
          setSupportRequests((prev) => [req, ...prev]);
          notify(ar ? 'تم إرسال طلبك إلى إدارة المنصة.' : 'Request submitted to Admin.');
        }}
        onRefreshRequests={() => refreshSupportRequests(office.ownerUid)}
      />

      <AppearanceModal
        open={appearanceOpen}
        lang={lang}
        themeMode={themeMode}
        accentColor={accentColor}
        onChangeMode={setThemeMode}
        onChangeAccent={setAccentColor}
        onClose={() => setAppearanceOpen(false)}
      />

      <CompareModal
        open={compareOpen}
        items={compareItems}
        lang={lang}
        currentOffice={office}
        regions={regions}
        showSyp={showSyp}
        sypRate={sypRate}
        onRemove={(id) => setCompareIds((prev) => prev.filter((x) => x !== id))}
        onClearAll={() => setCompareIds([])}
        onSelectProperty={setSelectedProperty}
        onClose={() => setCompareOpen(false)}
      />

      <BrochureModal
        open={Boolean(brochureProperty)}
        property={brochureProperty}
        currentOffice={office}
        lang={lang}
        regions={regions}
        showSyp={showSyp}
        sypRate={sypRate}
        onNotify={notify}
        onClose={() => setBrochureProperty(null)}
      />

      <DigestModal
        open={digestOpen}
        listings={displayProperties}
        office={office}
        lang={lang}
        regions={regions}
        showSyp={showSyp}
        sypRate={sypRate}
        onNotify={notify}
        onClose={() => setDigestOpen(false)}
      />

      {/* Non-blocking Toast */}
      {toast && (
        <div className="fixed bottom-20 start-1/2 -translate-x-1/2 rtl:translate-x-1/2 z-[70] px-4 py-2.5 bg-neutral-950 border border-brand/40 text-white text-xs font-medium rounded-md shadow-lg animate-toast-in no-print">
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <WorkspaceApp />
    </ErrorBoundary>
  );
}
