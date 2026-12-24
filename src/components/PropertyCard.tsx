import React, { useState } from 'react';
import {
  AlertTriangle,
  Bookmark,
  Columns3,
  EyeOff,
  Lock,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { Language, Property, RegionItem } from '../types';
import { CATEGORY_LABELS, MODERATION_LABELS, STATUS_LABELS, TRANSACTION_LABELS } from '../lib/i18n';
import { getRegionLabel } from '../lib/regions';
import { getCategoryFallbackImage } from '../lib/media';
import { formatSyp, formatUsd } from '../lib/utils';
import { FairValueComparison, getPricePerSqm } from '../lib/marketTools';

interface PropertyCardProps {
  property: Property;
  lang: Language;
  regions: RegionItem[];
  showSyp: boolean;
  sypRate: number;
  isOwn: boolean;
  isSaved: boolean;
  isCompared: boolean;
  fairValue?: FairValueComparison | null;
  onToggleSave: (propertyId: string) => void;
  onToggleCompare: (propertyId: string) => void;
  onSelect: (property: Property) => void;
}

export function PropertyCard({
  property,
  lang,
  regions,
  showSyp,
  sypRate,
  isOwn,
  isSaved,
  isCompared,
  fairValue,
  onToggleSave,
  onToggleCompare,
  onSelect,
}: PropertyCardProps) {
  const ar = lang === 'ar';
  const [imgError, setImgError] = useState(false);
  const coverSrc = !imgError && property.images?.[0] ? property.images[0] : getCategoryFallbackImage(property.category);
  const regionName = getRegionLabel(regions, property.regionId, lang);
  const psm = getPricePerSqm(property);

  const statusTone =
    property.status === 'available'
      ? 'text-whatsapp'
      : property.status === 'reserved'
        ? 'text-lock'
        : 'text-subtle';

  return (
    <article
      onClick={() => onSelect(property)}
      className={`group card-lift bg-surface border rounded-lg overflow-hidden cursor-pointer flex flex-col ${
        isCompared ? 'border-brand ring-1 ring-brand/40' : 'border-line hover:border-brand'
      }`}
    >
      <div className="relative aspect-[4/3] bg-surface-muted overflow-hidden">
        <img
          src={coverSrc}
          alt={property.title}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
        />

        {/* Quick Shortlist & Compare Controls */}
        <div
          className="absolute top-2.5 end-2.5 flex items-center gap-1.5 z-10"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => onToggleCompare(property.id)}
            title={ar ? 'إضافة للمقارنة (حتى 3)' : 'Add to compare (max 3)'}
            aria-label={ar ? 'مقارنة' : 'Compare'}
            className={`w-7 h-7 rounded-md border flex items-center justify-center transition-colors cursor-pointer backdrop-blur-sm ${
              isCompared
                ? 'bg-brand border-brand text-on-brand'
                : 'bg-black/65 border-white/20 text-white hover:bg-black/85'
            }`}
          >
            <Columns3 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onToggleSave(property.id)}
            title={isSaved ? (ar ? 'إزالة من المفضلة' : 'Remove bookmark') : ar ? 'حفظ في المفضلة' : 'Save to shortlist'}
            aria-label={ar ? 'حفظ' : 'Bookmark'}
            className={`w-7 h-7 rounded-md border flex items-center justify-center transition-colors cursor-pointer backdrop-blur-sm ${
              isSaved
                ? 'bg-brand border-brand text-on-brand'
                : 'bg-black/65 border-white/20 text-white hover:bg-black/85'
            }`}
          >
            <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} />
          </button>
        </div>

        {isOwn && property.moderationStatus && property.moderationStatus !== 'approved' && (
          <div
            className={`absolute top-2.5 start-2.5 px-2 py-1 rounded text-[11px] font-semibold inline-flex items-center gap-1 border ${
              property.moderationStatus === 'hidden'
                ? 'bg-danger-surface text-on-danger-surface border-danger/30'
                : 'bg-lock-surface text-on-lock-surface border-lock/30'
            }`}
          >
            {property.moderationStatus === 'hidden' ? (
              <EyeOff className="w-3 h-3 shrink-0" />
            ) : (
              <AlertTriangle className="w-3 h-3 shrink-0" />
            )}
            <span>{MODERATION_LABELS[property.moderationStatus][lang]}</span>
          </div>
        )}

        <div className="absolute inset-x-0 bottom-0 bg-black/75 backdrop-blur-[1px] px-3 py-2 flex items-center justify-between text-xs text-white">
          <span className="font-mono tabular-nums tracking-tight" dir="ltr">{property.refCode}</span>
          <span className="font-medium">{TRANSACTION_LABELS[property.transactionType][lang]}</span>
        </div>
      </div>

      <div className="p-4 flex-1 flex flex-col gap-2.5">
        {/* Quiet unboxed metadata line */}
        <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 text-xs text-subtle">
          <span>{CATEGORY_LABELS[property.category][lang]}</span>
          <span aria-hidden="true">·</span>
          <span>{regionName}</span>
          <span aria-hidden="true">·</span>
          <span className={`font-medium ${statusTone}`}>{STATUS_LABELS[property.status][lang]}</span>
        </div>

        <h3 className="text-[15px] font-semibold text-ink leading-snug line-clamp-2 min-h-[2.6em]">
          {property.title}
        </h3>

        <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 text-xs text-muted tabular-nums">
          <span>
            {property.areaSqm} {ar ? 'م²' : 'm²'}
          </span>
          {typeof property.rooms === 'number' && property.rooms > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span>
                {property.rooms} {ar ? 'غرف' : 'rooms'}
              </span>
            </>
          )}
          {property.zoneLabel && (
            <>
              <span aria-hidden="true">·</span>
              <span className="truncate max-w-[140px]">{property.zoneLabel}</span>
            </>
          )}
        </div>

        {/* Live Fair-Value $/m² Indicator (only shown when real zone has >=2 samples) */}
        {psm !== null && (
          <div className="flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums" dir="ltr">
            <span className="text-subtle">{formatUsd(Math.round(psm))}/m²</span>
            {fairValue && fairValue.band !== 'fair' && (
              <span
                className={`inline-flex items-center gap-0.5 font-sans font-semibold ${
                  fairValue.band === 'below' ? 'text-whatsapp' : 'text-lock'
                }`}
              >
                {fairValue.band === 'below' ? (
                  <TrendingDown className="w-3 h-3 shrink-0" />
                ) : (
                  <TrendingUp className="w-3 h-3 shrink-0" />
                )}
                <span>
                  {fairValue.diffPct > 0 ? `+${Math.round(fairValue.diffPct)}%` : `${Math.round(fairValue.diffPct)}%`}{' '}
                  {ar ? 'عن الوسيط' : 'vs med.'}
                </span>
              </span>
            )}
          </div>
        )}

        <div className="mt-auto pt-3 border-t border-line space-y-2">
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-mono font-bold text-base text-ink tabular-nums" dir="ltr">
              {formatUsd(property.priceUsd)}
            </span>
            {showSyp && (
              <span className="font-mono text-[11px] text-subtle tabular-nums truncate" dir="ltr">
                ≈ {formatSyp(property.priceUsd, sypRate)} SYP
              </span>
            )}
          </div>

          <div className="flex items-center justify-between gap-2 text-xs">
            <span
              className={`inline-flex items-center gap-1 truncate font-medium ${
                isOwn ? 'text-on-brand-surface' : 'text-muted'
              }`}
            >
              {isOwn ? (
                <ShieldCheck className="w-3.5 h-3.5 text-brand shrink-0" />
              ) : (
                <Lock className="w-3 h-3 text-lock shrink-0" />
              )}
              <span className="truncate">
                {isOwn
                  ? ar
                    ? 'عقار مكتبك'
                    : 'Your office'
                  : property.ownerOfficeName}
              </span>
            </span>
            <span className="font-mono text-[11px] text-subtle truncate shrink-0 max-w-[140px]" dir="ltr">
              {property.ownerHandle}
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}
