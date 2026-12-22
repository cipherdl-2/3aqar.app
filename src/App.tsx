import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import {
  Building2,
  CreditCard,
  Globe,
  History,
  LayoutGrid,
  List,
  Lock,
  LogOut,
  MapPin,
  Menu,
  MessageCircle,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Users,
  X,
} from 'lucide-react';
import { auth, googleProvider, parseFirestoreErrorMessage, testConnection } from './lib/firebase';
import {
  createProperty,
  deleteProperty,
  fetchEntitlement,
  fetchMyProperties,
  fetchNetworkOffices,
  fetchNetworkProperties,
  fetchOffice,
  fetchRegions,
  SavePropertyInput,
  updatePropertyDetails,
  updatePropertyStatus,
} from './lib/store';
import {
  AppView,
  DeedType,
  Entitlement,
  Language,
  MarketFilters,
  Office,
  Property,
  PropertyCategory,
  PropertyFeatureKey,
  PropertyStatus,
  RegionItem,
  TransactionType,
} from './types';
import {
  APP_VERSION,
  CATEGORY_LABELS,
  DEED_LABELS,
  FEATURE_LABELS,
  STATUS_LABELS,
  TRANSACTION_LABELS,
} from './lib/i18n';
import { DEFAULT_REGIONS, getRegionLabel } from './lib/regions';
import {
  buildWhatsappUrl,
  formatSyp,
  formatUsd,
  getTimestampMs,
  isRegionAllowed,
  openExternalSafe,
} from './lib/utils';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthGate } from './components/AuthGate';
import { PropertyCard } from './components/PropertyCard';
import { PropertyDetailDrawer } from './components/PropertyDetailDrawer';
import { PropertyFormModal } from './components/PropertyFormModal';
import { ZoneExplorerView } from './components/ZoneExplorerView';
import { OfficesDirectoryView } from './components/OfficesDirectoryView';
import { ChangelogView, PlansView } from './components/PlansAndChangelogViews';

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
  const [showSyp, setShowSyp] = useState<boolean>(() => readPref<boolean>('aqar_show_syp', true));
  const [sypRate, setSypRate] = useState<number>(() => readPref<number>('aqar_syp_rate', 11500));

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [office, setOffice] = useState<Office | null>(null);
  const [officeLoading, setOfficeLoading] = useState(false);

  const [regions, setRegions] = useState<RegionItem[]>(DEFAULT_REGIONS);
  const [entitlement, setEntitlement] = useState<Entitlement | null>(null);
  const [networkProperties, setNetworkProperties] = useState<Property[]>([]);
  const [myProperties, setMyProperties] = useState<Property[]>([]);
  const [offices, setOffices] = useState<Office[]>([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [activeView, setActiveView] = useState<AppView>('market');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [filters, setFilters] = useState<MarketFilters>(DEFAULT_FILTERS);
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);

  const [selectedProperty, setSelectedProperty] = useState<Property | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingProperty, setEditingProperty] = useState<Property | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const ar = lang === 'ar';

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

  useEffect(() => {
    localStorage.setItem('aqar_show_syp', JSON.stringify(showSyp));
  }, [showSyp]);

  useEffect(() => {
    localStorage.setItem('aqar_syp_rate', JSON.stringify(sypRate));
  }, [sypRate]);

  useEffect(() => {
    void testConnection();
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setOffice(null);
        setEntitlement(null);
        setNetworkProperties([]);
        setMyProperties([]);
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

  const refreshAllData = useCallback(async (currentOffice: Office) => {
    setDataLoading(true);
    setLoadError(null);
    try {
      const [regList, ent, netProps, ownProps, officeList] = await Promise.all([
        fetchRegions(),
        fetchEntitlement(currentOffice.id),
        fetchNetworkProperties(),
        fetchMyProperties(currentOffice.ownerUid),
        fetchNetworkOffices(),
      ]);
      netProps.sort((a, b) => getTimestampMs(b.createdAt) - getTimestampMs(a.createdAt));
      ownProps.sort((a, b) => getTimestampMs(b.createdAt) - getTimestampMs(a.createdAt));
      setRegions(regList);
      setEntitlement(ent);
      setNetworkProperties(netProps);
      setMyProperties(ownProps);
      setOffices(officeList);
    } catch (err) {
      setLoadError(parseFirestoreErrorMessage(err));
    } finally {
      setDataLoading(false);
    }
  }, []);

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
        // Respect region lock gate on partner listings
        const regionObj = regions.find((r) => r.id === p.regionId);
        if (regionObj && !isRegionAllowed(regionObj, entitlement) && p.ownerUid !== office?.ownerUid) {
          return false;
        }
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
    [filters, regions, entitlement, office],
  );

  const filteredMarket = useMemo(
    () => applyFilterList(networkProperties),
    [applyFilterList, networkProperties],
  );

  const filteredMyOffice = useMemo(
    () => applyFilterList(myProperties),
    [applyFilterList, myProperties],
  );

  const resetFilters = () => setFilters(DEFAULT_FILTERS);

  const toggleFilterFeature = (key: PropertyFeatureKey) => {
    setFilters((prev) => ({
      ...prev,
      features: prev.features.includes(key)
        ? prev.features.filter((f) => f !== key)
        : [...prev.features, key],
    }));
  };

  if (!authReady || officeLoading || !user || !office) {
    return (
      <AuthGate
        lang={lang}
        onToggleLang={() => setLang((prev) => (prev === 'ar' ? 'en' : 'ar'))}
        user={user}
        authLoading={!authReady || officeLoading}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
        onOfficeCreated={(created) => setOffice(created)}
        regions={regions}
      />
    );
  }

  const navItems: { id: AppView; labelAr: string; labelEn: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'market', labelAr: 'السوق المشترك', labelEn: 'Market Feed', icon: LayoutGrid },
    { id: 'zones', labelAr: 'خريطة المناطق', labelEn: 'Zones Explorer', icon: MapPin },
    { id: 'my-office', labelAr: 'عقارات مكتبي', labelEn: 'My Office', icon: Building2 },
    { id: 'offices', labelAr: 'المكاتب الشريكة', labelEn: 'Partner Offices', icon: Users },
    { id: 'plans', labelAr: 'الاشتراك والمناطق', labelEn: 'Plan & Regions', icon: CreditCard },
    { id: 'changelog', labelAr: 'سجل التغييرات', labelEn: 'Changelog', icon: History },
  ];

  const activeNavMeta = navItems.find((n) => n.id === activeView) || navItems[0];
  const displayProperties = activeView === 'my-office' ? filteredMyOffice : filteredMarket;
  const selectableTowns = regions.filter((r) => r.level === 'town' || r.id === 'damascus');

  const openNewListingModal = () => {
    setEditingProperty(null);
    setFormOpen(true);
  };

  const sidebarContent = (
    <div className="flex flex-col h-full">
      <div className="h-16 px-5 border-b border-line flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-md bg-brand text-on-brand flex items-center justify-center shrink-0">
            <Building2 className="w-4 h-4" />
          </div>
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
          )}
        </div>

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
        <div className="fixed inset-0 z-50 lg:hidden flex bg-ink/45">
          <div className="w-[264px] max-w-[85vw] bg-surface h-full border-e border-line">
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

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              onClick={() => setLang((prev) => (prev === 'ar' ? 'en' : 'ar'))}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-ink bg-surface border border-line rounded-md hover:bg-surface-muted whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5 text-muted" />
              {ar ? 'EN' : 'عربي'}
            </button>

            <button
              onClick={openNewListingModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-brand hover:bg-brand-hover text-on-brand text-xs sm:text-sm font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              {ar ? 'إضافة عقار' : 'Add Listing'}
            </button>
          </div>
        </header>

        {/* Main Scrollable Viewport */}
        <main className="flex-1 p-4 lg:p-8 max-w-[1440px] w-full mx-auto space-y-6">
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
            <>
              {/* Compact KPI Summary Strip */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-surface border border-line rounded-lg px-4 py-3.5 flex flex-col gap-1">
                  <div className="flex items-center justify-between gap-2 text-xs text-subtle">
                    <span className="truncate">{ar ? 'عروض السوق المتاحة' : 'Network Listings'}</span>
                    <Building2 className="w-4 h-4 text-subtle shrink-0" />
                  </div>
                  <div className="font-mono text-2xl font-bold text-ink tabular-nums mt-0.5">
                    {networkProperties.length}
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
                <div className="bg-surface border border-line rounded-lg px-4 py-3.5 flex flex-col gap-1">
                  <div className="flex items-center justify-between gap-2 text-xs text-subtle">
                    <span className="truncate">{ar ? 'منطقة الإطلاق النشطة' : 'Active Launch Zone'}</span>
                    <MapPin className="w-4 h-4 text-brand shrink-0" />
                  </div>
                  <div className="text-base font-bold text-ink mt-1.5 truncate">
                    {ar ? 'عربين — ريف دمشق' : 'Arbin · Rif Dimashq'}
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

                  <div className="flex items-center gap-2 shrink-0">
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
                <div className="bg-surface border border-line rounded-lg p-12 text-center space-y-3">
                  <Building2 className="w-8 h-8 text-subtle mx-auto" />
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
                  <div className="pt-2 flex items-center justify-center gap-3">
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
                              <td className="px-4 py-2.5 font-medium text-ink max-w-[260px] truncate">
                                {prop.title}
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
            </>
          )}

          {activeView === 'zones' && (
            <ZoneExplorerView
              lang={lang}
              regions={regions}
              properties={networkProperties}
              entitlement={entitlement}
              onSelectProperty={setSelectedProperty}
              onFilterByRegion={(regionId) => {
                setFilters((prev) => ({ ...prev, regionId }));
                setActiveView('market');
              }}
            />
          )}

          {activeView === 'offices' && (
            <OfficesDirectoryView
              lang={lang}
              offices={offices}
              currentOffice={office}
              networkProperties={networkProperties}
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
              regions={regions}
              ownListingCount={myProperties.length}
            />
          )}

          {activeView === 'changelog' && <ChangelogView lang={lang} />}
        </main>
      </div>

      {/* Drawers & Modals */}
      <PropertyDetailDrawer
        property={selectedProperty}
        lang={lang}
        currentOffice={office}
        entitlement={entitlement}
        regions={regions}
        showSyp={showSyp}
        sypRate={sypRate}
        onClose={() => setSelectedProperty(null)}
        onEdit={(prop) => {
          setSelectedProperty(null);
          setEditingProperty(prop);
          setFormOpen(true);
        }}
        onChangeStatus={handleChangeStatus}
        onDelete={handleDeleteProperty}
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

      {/* Non-blocking Toast */}
      {toast && (
        <div className="fixed bottom-5 start-1/2 -translate-x-1/2 rtl:translate-x-1/2 z-50 px-4 py-2.5 bg-ink text-white text-xs font-medium rounded-md shadow-lg">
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
