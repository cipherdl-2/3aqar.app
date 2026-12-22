import React, { useState } from 'react';
import { AlertTriangle, EyeOff, Lock, ShieldCheck } from 'lucide-react';
import { Language, Property, RegionItem } from '../types';
import { CATEGORY_LABELS, MODERATION_LABELS, STATUS_LABELS, TRANSACTION_LABELS } from '../lib/i18n';
import { getRegionLabel } from '../lib/regions';
import { getCategoryFallbackImage } from '../lib/media';
import { formatSyp, formatUsd } from '../lib/utils';

interface PropertyCardProps {
  property: Property;
  lang: Language;
  regions: RegionItem[];
  showSyp: boolean;
  sypRate: number;
  isOwn: boolean;
  onSelect: (property: Property) => void;
}

export function PropertyCard({
  property,
  lang,
  regions,
  showSyp,
  sypRate,
  isOwn,
  onSelect,
}: PropertyCardProps) {
  const ar = lang === 'ar';
  const [imgError, setImgError] = useState(false);
  const coverSrc = !imgError && property.images?.[0] ? property.images[0] : getCategoryFallbackImage(property.category);
  const regionName = getRegionLabel(regions, property.regionId, lang);

  const statusTone =
    property.status === 'available'
      ? 'text-whatsapp'
      : property.status === 'reserved'
        ? 'text-lock'
        : 'text-subtle';

  return (
    <article
      onClick={() => onSelect(property)}
      className="group card-lift bg-surface border border-line rounded-lg overflow-hidden hover:border-brand cursor-pointer flex flex-col"
    >
      <div className="relative aspect-[4/3] bg-surface-muted overflow-hidden">
        <img
          src={coverSrc}
          alt={property.title}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
        />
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
        <div className="absolute inset-x-0 bottom-0 bg-ink/75 px-3 py-2 flex items-center justify-between text-xs text-white">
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
