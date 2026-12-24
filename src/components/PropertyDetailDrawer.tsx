import React, { useState } from 'react';
import {
  AlertTriangle,
  Bookmark,
  Building2,
  Calculator,
  CheckCircle2,
  Columns3,
  ExternalLink,
  EyeOff,
  Flag,
  Headphones,
  Lock,
  MapPin,
  MessageCircle,
  Pencil,
  Share2,
  ShieldCheck,
  Sun,
  Trash2,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  ContactAdminContext,
  Entitlement,
  Language,
  Office,
  Property,
  PropertyFeatureKey,
  PropertyStatus,
  RegionItem,
} from '../types';
import {
  CATEGORY_LABELS,
  DEED_LABELS,
  FEATURE_LABELS,
  MODERATION_LABELS,
  STATUS_LABELS,
  TRANSACTION_LABELS,
} from '../lib/i18n';
import { getRegionLabel } from '../lib/regions';
import { getCategoryFallbackImage } from '../lib/media';
import {
  buildExternalMapSearchUrl,
  buildWhatsappUrl,
  formatSyp,
  formatUsd,
  isRegionAllowed,
  openExternalSafe,
} from '../lib/utils';
import {
  computeOffGridReadiness,
  FairValueComparison,
  getPricePerSqm,
} from '../lib/marketTools';

interface PropertyDetailDrawerProps {
  property: Property | null;
  lang: Language;
  currentOffice: Office;
  entitlement: Entitlement | null;
  regions: RegionItem[];
  showSyp: boolean;
  sypRate: number;
  isSaved: boolean;
  isCompared: boolean;
  fairValue?: FairValueComparison | null;
  onToggleSave: (propertyId: string) => void;
  onToggleCompare: (propertyId: string) => void;
  onOpenBrochure: (property: Property) => void;
  onOpenCalculator: (property: Property) => void;
  onClose: () => void;
  onEdit: (property: Property) => void;
  onChangeStatus: (property: Property, status: PropertyStatus) => Promise<void>;
  onDelete: (property: Property) => Promise<void>;
  onContactAdmin: (context: ContactAdminContext) => void;
}

export function PropertyDetailDrawer({
  property,
  lang,
  currentOffice,
  entitlement,
  regions,
  showSyp,
  sypRate,
  isSaved,
  isCompared,
  fairValue,
  onToggleSave,
  onToggleCompare,
  onOpenBrochure,
  onOpenCalculator,
  onClose,
  onEdit,
  onChangeStatus,
  onDelete,
  onContactAdmin,
}: PropertyDetailDrawerProps) {
  const [activeImgIdx, setActiveImgIdx] = useState(0);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!property) return null;

  const ar = lang === 'ar';
  const isOwner = property.ownerUid === currentOffice.ownerUid;
  const images =
    property.images && property.images.length > 0
      ? property.images
      : [getCategoryFallbackImage(property.category)];
  const safeIdx = activeImgIdx < images.length ? activeImgIdx : 0;
  const regionObj = regions.find((r) => r.id === property.regionId);
  const regionAllowed = regionObj ? isRegionAllowed(regionObj, entitlement) : true;
  const regionName = getRegionLabel(regions, property.regionId, lang);

  const handleStatus = async (status: PropertyStatus) => {
    setBusy(true);
    try {
      await onChangeStatus(property, status);
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    setBusy(true);
    try {
      await onDelete(property);
      setConfirmDelete(false);
    } finally {
      setBusy(false);
    }
  };

  const whatsappUrl = buildWhatsappUrl(property, currentOffice, lang, regions);
  const externalMapUrl = buildExternalMapSearchUrl(property, regions);
  const psm = getPricePerSqm(property);
  const offGrid = computeOffGridReadiness(property);

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-[1px] animate-backdrop-in">
      <div className="absolute inset-0" onClick={onClose} aria-hidden="true" />
      <aside
        role="dialog"
        aria-modal="true"
        className="relative z-10 w-full max-w-2xl bg-surface h-full overflow-y-auto border-s border-line flex flex-col animate-drawer-in"
      >
        {/* Sticky Drawer Header */}
        <div className="sticky top-0 z-20 bg-surface border-b border-line px-6 py-4 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-subtle">
              <span className="font-mono tabular-nums" dir="ltr">{property.refCode}</span>
              <span aria-hidden="true">·</span>
              <span>{CATEGORY_LABELS[property.category][lang]}</span>
              <span aria-hidden="true">·</span>
              <span>{TRANSACTION_LABELS[property.transactionType][lang]}</span>
            </div>
            <h2 className="text-lg font-bold text-ink truncate mt-0.5">{property.title}</h2>
          </div>
          <button
            onClick={onClose}
            aria-label={ar ? 'إغلاق' : 'Close'}
            className="w-9 h-9 rounded-md border border-line hover:bg-surface-muted flex items-center justify-center text-muted shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Image Gallery */}
        <div className="bg-surface-muted">
          <div className="aspect-[16/10] w-full overflow-hidden">
            <img
              src={images[safeIdx]}
              alt={property.title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          {images.length > 1 && (
            <div className="flex items-center gap-2 p-3 bg-surface border-b border-line overflow-x-auto">
              {images.map((src, i) => (
                <button
                  key={`${src.slice(0, 32)}-${i}`}
                  onClick={() => setActiveImgIdx(i)}
                  className={`w-16 h-12 rounded-md overflow-hidden border-2 shrink-0 cursor-pointer transition-opacity ${
                    i === safeIdx ? 'border-brand' : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                >
                  <img src={src} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="p-6 space-y-6 flex-1">
          {/* Price & Status Row */}
          <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-line">
            <div>
              <span className="block text-xs text-subtle mb-1">
                {ar ? 'السعر المطلوب' : 'Asking Price'}
              </span>
              <div className="font-mono text-3xl font-bold text-ink tabular-nums" dir="ltr">
                {formatUsd(property.priceUsd)}
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 mt-1 font-mono text-xs text-muted tabular-nums" dir="ltr">
                {showSyp && <span>≈ {formatSyp(property.priceUsd, sypRate)} SYP</span>}
                {psm && <span className="text-brand font-semibold">{formatUsd(Math.round(psm))}/m²</span>}
              </div>
            </div>

            <div className="text-end">
              <span className="block text-xs text-subtle mb-1">
                {ar ? 'حالة العقار' : 'Listing Status'}
              </span>
              <span
                className={`text-sm font-semibold ${
                  property.status === 'available'
                    ? 'text-whatsapp'
                    : property.status === 'reserved'
                      ? 'text-lock'
                      : 'text-subtle'
                }`}
              >
                {STATUS_LABELS[property.status][lang]}
              </span>
            </div>
          </div>

          {/* Quick Syrian-Market Actions Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <button
              type="button"
              onClick={() => onToggleSave(property.id)}
              className={`h-9 px-2.5 rounded-md border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                isSaved
                  ? 'bg-brand border-brand text-on-brand'
                  : 'bg-canvas border-line text-ink hover:border-brand/50'
              }`}
            >
              <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} />
              {isSaved ? (ar ? 'محفوظ' : 'Saved') : ar ? 'حفظ' : 'Save'}
            </button>

            <button
              type="button"
              onClick={() => onToggleCompare(property.id)}
              className={`h-9 px-2.5 rounded-md border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                isCompared
                  ? 'bg-brand border-brand text-on-brand'
                  : 'bg-canvas border-line text-ink hover:border-brand/50'
              }`}
            >
              <Columns3 className="w-3.5 h-3.5" />
              {isCompared ? (ar ? 'بالمقارنة' : 'Comparing') : ar ? 'مقارنة' : 'Compare'}
            </button>

            <button
              type="button"
              onClick={() => onOpenBrochure(property)}
              className="h-9 px-2.5 rounded-md border border-line bg-canvas hover:border-brand/50 text-ink text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5 text-brand" />
              {ar ? 'بروشور' : 'Brochure'}
            </button>

            <button
              type="button"
              onClick={() => onOpenCalculator(property)}
              className="h-9 px-2.5 rounded-md border border-line bg-canvas hover:border-brand/50 text-ink text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Calculator className="w-3.5 h-3.5 text-brand" />
              {ar ? 'حاسبة العمولة' : 'Commission'}
            </button>
          </div>

          {/* Fair-Value Zone Benchmark & Off-Grid Utility Readiness */}
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="p-3.5 rounded-lg bg-canvas border border-line space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-ink">
                  {ar ? 'تقييم سعر المتر في المنطقة' : 'Zone Fair-Value Check'}
                </span>
                {fairValue && (
                  <span
                    className={`inline-flex items-center gap-0.5 font-mono text-[11px] font-bold ${
                      fairValue.band === 'below'
                        ? 'text-whatsapp'
                        : fairValue.band === 'above'
                          ? 'text-lock'
                          : 'text-brand'
                    }`}
                    dir="ltr"
                  >
                    {fairValue.band === 'below' ? (
                      <TrendingDown className="w-3.5 h-3.5" />
                    ) : fairValue.band === 'above' ? (
                      <TrendingUp className="w-3.5 h-3.5" />
                    ) : null}
                    {fairValue.diffPct > 0 ? `+${Math.round(fairValue.diffPct)}%` : `${Math.round(fairValue.diffPct)}%`}
                  </span>
                )}
              </div>
              {fairValue ? (
                <p className="text-[11px] text-muted leading-relaxed">
                  {ar
                    ? `وسيط ${regionName} (${CATEGORY_LABELS[property.category].ar}): ${formatUsd(Math.round(fairValue.zoneMedianPerSqm))}/م² من ${fairValue.sampleCount} عروض حية.`
                    : `${regionName} ${CATEGORY_LABELS[property.category].en} median: ${formatUsd(Math.round(fairValue.zoneMedianPerSqm))}/m² (${fairValue.sampleCount} live listings).`}
                </p>
              ) : (
                <p className="text-[11px] text-subtle leading-relaxed">
                  {ar
                    ? 'عينة غير كافية للمقارنة حالياً (يلزم عرضان على الأقل في نفس المنطقة والفئة).'
                    : 'Insufficient live peers yet (requires at least 2 listings in the same zone & category).'}
                </p>
              )}
            </div>

            <div className="p-3.5 rounded-lg bg-canvas border border-line space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-ink inline-flex items-center gap-1.5">
                  <Sun className="w-3.5 h-3.5 text-brand" />
                  {ar ? 'جاهزية الطاقة والمياه' : 'Off-Grid Readiness'}
                </span>
                <span className="font-mono font-bold text-brand tabular-nums">{offGrid.score}%</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-surface-muted overflow-hidden">
                <div
                  className="h-full bg-brand rounded-full transition-all duration-300"
                  style={{ width: `${offGrid.score}%` }}
                />
              </div>
              <div className="text-[11px] text-subtle">
                {offGrid.present.length > 0
                  ? offGrid.present.map((k) => FEATURE_LABELS[k][lang]).join(' · ')
                  : ar
                    ? 'لم تُسجّل خدمات طاقة أو مياه إضافية بعد'
                    : 'No off-grid utilities recorded yet'}
              </div>
            </div>
          </div>

          {/* Ownership Lock Banner */}
          <div
            className={`p-4 rounded-lg border flex flex-wrap items-center justify-between gap-3 ${
              isOwner
                ? 'bg-brand-surface border-brand/25'
                : 'bg-lock-surface border-lock/30'
            }`}
          >
            <div className="flex items-start gap-2.5 min-w-0">
              {isOwner ? (
                <ShieldCheck className="w-4 h-4 text-brand shrink-0 mt-0.5" />
              ) : (
                <Lock className="w-4 h-4 text-lock shrink-0 mt-0.5" />
              )}
              <div className="text-xs leading-relaxed">
                <div className={`font-semibold ${isOwner ? 'text-on-brand-surface' : 'text-on-lock-surface'}`}>
                  {isOwner
                    ? ar
                      ? 'هذا العقار مرتبط ومقفل لصالح مكتبك'
                      : 'Locked to your office inventory'
                    : ar
                      ? `مقفل ومحفوظ لصالح: ${property.ownerOfficeName}`
                      : `Locked to partner office: ${property.ownerOfficeName}`}
                </div>
                <div className="text-muted font-mono mt-0.5" dir="ltr">
                  {property.ownerHandle} · {property.ownerWhatsapp}
                </div>
              </div>
            </div>

            {!isOwner && (
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => openExternalSafe(whatsappUrl)}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-whatsapp hover:bg-whatsapp-hover text-on-whatsapp text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4" />
                  {ar ? 'تواصل عبر واتساب' : 'WhatsApp Office'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onContactAdmin({
                      type: 'duplicate_report',
                      propertyId: property.id,
                      propertyRefCode: property.refCode,
                      propertyTitle: property.title,
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-2 bg-surface border border-line hover:border-danger/40 hover:text-danger text-muted text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Flag className="w-3.5 h-3.5" />
                  {ar ? 'إبلاغ عن تكرار' : 'Report Duplicate'}
                </button>
              </div>
            )}
          </div>

          {/* Owner-only Moderation Status Notice */}
          {isOwner && property.moderationStatus && property.moderationStatus !== 'approved' && (
            <div
              className={`p-4 rounded-lg border flex flex-wrap items-start justify-between gap-3 ${
                property.moderationStatus === 'hidden'
                  ? 'bg-danger-surface border-danger/30 text-on-danger-surface'
                  : 'bg-lock-surface border-lock/30 text-on-lock-surface'
              }`}
            >
              <div className="flex items-start gap-2.5 min-w-0 text-xs leading-relaxed">
                {property.moderationStatus === 'hidden' ? (
                  <EyeOff className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <div className="space-y-1">
                  <div className="font-bold">
                    {MODERATION_LABELS[property.moderationStatus][lang]}
                  </div>
                  {property.moderationNote && (
                    <p className="text-ink/90 whitespace-pre-wrap">{property.moderationNote}</p>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  onContactAdmin({
                    type: 'support',
                    propertyId: property.id,
                    propertyRefCode: property.refCode,
                    prefillMessage: ar
                      ? `بخصوص ملاحظة الإدارة على العقار (${property.refCode}): `
                      : `Regarding admin moderation on listing (${property.refCode}): `,
                  })
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-surface border border-line hover:bg-surface-muted text-ink text-xs font-semibold rounded-md whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Headphones className="w-3.5 h-3.5" />
                {ar ? 'مراجعة الإدارة' : 'Contact Admin'}
              </button>
            </div>
          )}

          {/* Bordered Spec Tiles */}
          <div>
            <h3 className="text-sm font-bold text-ink mb-3">
              {ar ? 'المواصفات الأساسية' : 'Property Specifications'}
            </h3>
            <dl className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
              <div className="bg-canvas border border-line rounded-md p-3">
                <dt className="text-xs text-subtle">{ar ? 'المساحة' : 'Area'}</dt>
                <dd className="font-semibold text-ink tabular-nums mt-0.5">
                  {property.areaSqm} {ar ? 'م²' : 'm²'}
                </dd>
              </div>
              <div className="bg-canvas border border-line rounded-md p-3">
                <dt className="text-xs text-subtle">{ar ? 'نوع الملكية / الطابو' : 'Deed Type'}</dt>
                <dd className="font-semibold text-ink mt-0.5">
                  {DEED_LABELS[property.deedType][lang]}
                </dd>
              </div>
              {typeof property.rooms === 'number' && property.rooms > 0 && (
                <div className="bg-canvas border border-line rounded-md p-3">
                  <dt className="text-xs text-subtle">{ar ? 'عدد الغرف' : 'Rooms'}</dt>
                  <dd className="font-semibold text-ink tabular-nums mt-0.5">{property.rooms}</dd>
                </div>
              )}
              {typeof property.bathrooms === 'number' && property.bathrooms > 0 && (
                <div className="bg-canvas border border-line rounded-md p-3">
                  <dt className="text-xs text-subtle">{ar ? 'الحمامات' : 'Bathrooms'}</dt>
                  <dd className="font-semibold text-ink tabular-nums mt-0.5">{property.bathrooms}</dd>
                </div>
              )}
              {property.floor && (
                <div className="bg-canvas border border-line rounded-md p-3">
                  <dt className="text-xs text-subtle">{ar ? 'الطابق' : 'Floor'}</dt>
                  <dd className="font-semibold text-ink mt-0.5">{property.floor}</dd>
                </div>
              )}
              {typeof property.frontageMeters === 'number' && property.frontageMeters > 0 && (
                <div className="bg-canvas border border-line rounded-md p-3">
                  <dt className="text-xs text-subtle">{ar ? 'الواجهة' : 'Frontage'}</dt>
                  <dd className="font-semibold text-ink tabular-nums mt-0.5">
                    {property.frontageMeters} {ar ? 'م' : 'm'}
                  </dd>
                </div>
              )}
            </dl>
          </div>

          {/* Description */}
          {property.description && (
            <div>
              <h3 className="text-sm font-bold text-ink mb-2">
                {ar ? 'الوصف والتفاصيل' : 'Description'}
              </h3>
              <p className="text-sm text-muted leading-relaxed whitespace-pre-line">
                {property.description}
              </p>
            </div>
          )}

          {/* Features Checklist */}
          {property.features && property.features.length > 0 && (
            <div>
              <h3 className="text-sm font-bold text-ink mb-3">
                {ar ? 'المزايا والخدمات' : 'Features & Utilities'}
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {property.features.map((feat) => {
                  const meta = FEATURE_LABELS[feat as PropertyFeatureKey];
                  return (
                    <div key={feat} className="flex items-center gap-2 text-xs text-ink">
                      <CheckCircle2 className="w-4 h-4 text-brand shrink-0" />
                      <span>{meta ? meta[lang] : feat}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Location & Region Lock */}
          <div className="pt-4 border-t border-line">
            <h3 className="text-sm font-bold text-ink mb-2.5 flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-brand" />
              {ar ? 'الموقع والمنطقة' : 'Location & Zone'}
            </h3>
            {regionAllowed ? (
              <div className="p-4 bg-canvas border border-line rounded-lg space-y-2.5">
                <div className="text-sm font-semibold text-ink">
                  {regionName} — {property.zoneLabel}
                </div>
                {property.addressText && (
                  <p className="text-xs text-muted leading-relaxed">{property.addressText}</p>
                )}
                {property.coordinates && (
                  <div className="font-mono text-[11px] text-subtle tabular-nums" dir="ltr">
                    {property.coordinates.lat}, {property.coordinates.lng}
                  </div>
                )}
                <button
                  onClick={() => openExternalSafe(externalMapUrl)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-brand hover:underline cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  {ar ? 'فتح الموقع التقريبي على OpenStreetMap' : 'Open approximate area on OpenStreetMap'}
                </button>
              </div>
            ) : (
              <div className="p-4 bg-lock-surface border border-lock/30 rounded-lg text-xs text-on-lock-surface flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-2.5 min-w-0">
                  <Lock className="w-4 h-4 text-lock shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold">
                      {ar ? 'تفاصيل الموقع مقفلة ضمن باقتك الحالية' : 'Exact location locked by your current plan'}
                    </div>
                    <p className="mt-0.5">
                      {ar
                        ? `منطقة (${regionName}) تتطلب ترقية الباقة عبر الإدارة لعرض الشارع والإحداثيات.`
                        : `Upgrade via administration to unlock street details and coordinates for ${regionName}.`}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onContactAdmin({
                      type: 'region_unlock',
                      targetRegionId: property.regionId,
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-surface border border-lock/30 hover:bg-canvas text-ink font-semibold rounded-md whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Headphones className="w-3.5 h-3.5 text-lock" />
                  {ar ? 'طلب فتح المنطقة' : 'Request Unlock'}
                </button>
              </div>
            )}
          </div>

          {/* Owner Controls Card */}
          {isOwner && (
            <div className="bg-canvas border border-line rounded-lg p-4 space-y-4">
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-xs font-semibold text-ink">
                    {ar ? 'إدارة العقار (حصري لمكتبك)' : 'Owner Controls'}
                  </span>
                  <span className="text-[11px] text-subtle">
                    {ar ? 'تحديث الحالة' : 'Status'}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1 p-1 bg-surface-muted rounded-md">
                  {(['available', 'reserved', 'closed'] as PropertyStatus[]).map((st) => (
                    <button
                      key={st}
                      disabled={busy || property.status === st}
                      onClick={() => void handleStatus(st)}
                      className={`px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                        property.status === st
                          ? 'bg-surface text-ink border border-line shadow-sm'
                          : 'text-muted hover:text-ink'
                      }`}
                    >
                      {STATUS_LABELS[st][lang]}
                    </button>
                  ))}
                </div>
                {property.status === 'closed' && (
                  <p className="text-[11px] text-subtle mt-2">
                    {ar
                      ? 'العقار المغلق مقفل ضد تعديل المواصفات. أعد حالته إلى "متاح" للتعديل.'
                      : 'Closed listings are locked from detail edits. Reopen as Available to edit specs.'}
                  </p>
                )}
              </div>

              {!confirmDelete ? (
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    disabled={busy || property.status === 'closed'}
                    onClick={() => onEdit(property)}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-brand hover:bg-brand-hover disabled:opacity-45 text-on-brand text-xs font-semibold rounded-md transition-colors cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    {ar ? 'تعديل العقار' : 'Edit Listing'}
                  </button>

                  <button
                    disabled={busy}
                    onClick={() => setConfirmDelete(true)}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-surface border border-danger/30 text-danger hover:bg-danger-surface text-xs font-semibold rounded-md transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    {ar ? 'حذف' : 'Delete'}
                  </button>
                </div>
              ) : (
                <div className="p-3 rounded-md bg-danger-surface border border-danger/25 flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs font-medium text-on-danger-surface">
                    {ar ? 'هل تريد حذف هذا العقار نهائياً؟' : 'Permanently delete this listing?'}
                  </span>
                  <div className="inline-flex items-center gap-2">
                    <button
                      disabled={busy}
                      onClick={() => void handleDelete()}
                      className="px-3.5 py-1.5 bg-danger text-on-danger text-xs font-semibold rounded-md cursor-pointer"
                    >
                      {ar ? 'تأكيد الحذف' : 'Confirm Delete'}
                    </button>
                    <button
                      disabled={busy}
                      onClick={() => setConfirmDelete(false)}
                      className="px-3 py-1.5 text-xs text-muted hover:text-ink cursor-pointer"
                    >
                      {ar ? 'إلغاء' : 'Cancel'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Sticky Bottom WhatsApp Bar */}
        <div className="sticky bottom-0 bg-surface border-t border-line px-6 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-md bg-surface-muted border border-line flex items-center justify-center shrink-0">
              <Building2 className="w-4 h-4 text-muted" />
            </div>
            <div className="min-w-0 leading-tight">
              <div className="text-xs font-semibold text-ink truncate">{property.ownerOfficeName}</div>
              <div className="font-mono text-[11px] text-subtle truncate" dir="ltr">
                {property.ownerHandle}
              </div>
            </div>
          </div>
          <button
            onClick={() => openExternalSafe(whatsappUrl)}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-whatsapp hover:bg-whatsapp-hover text-on-whatsapp text-sm font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <MessageCircle className="w-4 h-4" />
            {ar ? 'مراسلة واتساب' : 'Press to WhatsApp'}
          </button>
        </div>
      </aside>
    </div>
  );
}
