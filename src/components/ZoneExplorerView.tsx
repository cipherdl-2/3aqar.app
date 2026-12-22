import React from 'react';
import { ArrowUpRight, ExternalLink, Lock, LockOpen, MapPin } from 'lucide-react';
import { Entitlement, Language, Property, RegionItem } from '../types';
import { CATEGORY_LABELS, PLAN_LABELS } from '../lib/i18n';
import { buildExternalMapSearchUrl, formatUsd, isRegionAllowed, openExternalSafe } from '../lib/utils';

interface ZoneExplorerViewProps {
  lang: Language;
  regions: RegionItem[];
  properties: Property[];
  entitlement: Entitlement | null;
  onSelectProperty: (property: Property) => void;
  onFilterByRegion: (regionId: string) => void;
}

function buildRegionOsmUrl(region: RegionItem): string {
  const query = encodeURIComponent(`${region.nameEn}, Rif Dimashq, Syria`);
  return `https://www.openstreetmap.org/search?query=${query}`;
}

export function ZoneExplorerView({
  lang,
  regions,
  properties,
  entitlement,
  onSelectProperty,
  onFilterByRegion,
}: ZoneExplorerViewProps) {
  const ar = lang === 'ar';
  const townRegions = regions.filter((r) => r.level === 'town' || r.id === 'damascus');
  const unlockedRegions = townRegions.filter((r) => isRegionAllowed(r, entitlement));
  const lockedRegions = townRegions.filter((r) => !isRegionAllowed(r, entitlement));

  return (
    <div className="space-y-6">
      {/* Header Summary Card */}
      <div className="bg-surface border border-line rounded-lg p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-lg font-bold text-ink">
            {ar ? 'مناطق الإطلاق والتوسع' : 'Launch & Expansion Zones'}
          </h2>
          <p className="text-sm text-muted">
            {ar
              ? 'ينطلق النظام حالياً في عربين (ريف دمشق). المناطق الأخرى مرتبطة بباقات الاشتراك ويمكن فتحها عن بُعد عبر تطبيق الإدارة.'
              : 'Currently active in Arbin (Rif Dimashq). Additional towns are linked to subscription plans and unlocked remotely via the Admin app.'}
          </p>
        </div>
        <div className="px-3 py-1.5 rounded-md bg-brand-surface border border-brand/20 text-xs font-medium text-on-brand-surface whitespace-nowrap shrink-0">
          {ar ? 'الباقة النشطة: ' : 'Active tier: '}
          {entitlement ? PLAN_LABELS[entitlement.planTier][lang] : PLAN_LABELS.trial[lang]}
        </div>
      </div>

      {/* Featured Unlocked Zone(s) */}
      {unlockedRegions.map((region) => {
        const zoneProps = properties.filter((p) => p.regionId === region.id);
        const samples = zoneProps.slice(0, 3);

        return (
          <section
            key={region.id}
            className="bg-surface border border-brand/40 rounded-lg p-6 space-y-5"
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-10 h-10 rounded-md bg-brand-surface text-brand flex items-center justify-center shrink-0">
                  <MapPin className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-lg font-bold text-ink">
                      {ar ? region.nameAr : region.nameEn}
                    </h3>
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-whatsapp">
                      <LockOpen className="w-3.5 h-3.5" />
                      {ar ? 'مفتوحة ونشطة' : 'Active Zone'}
                    </span>
                  </div>
                  <p className="text-xs text-muted mt-1 tabular-nums">
                    {ar
                      ? `ريف دمشق · ${zoneProps.length} عقار منشور في الشبكة`
                      : `Rif Dimashq · ${zoneProps.length} published network listings`}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  onClick={() => openExternalSafe(buildRegionOsmUrl(region))}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-ink bg-surface border border-line hover:bg-surface-muted rounded-md transition-colors whitespace-nowrap cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-muted" />
                  {ar ? 'فتح على OpenStreetMap' : 'OpenStreetMap'}
                </button>
                <button
                  onClick={() => onFilterByRegion(region.id)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-on-brand bg-brand hover:bg-brand-hover rounded-md transition-colors whitespace-nowrap cursor-pointer"
                >
                  {ar ? 'تصفية السوق لهذه المنطقة' : 'Filter to Market'}
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {samples.length > 0 ? (
              <div className="space-y-2.5">
                <div className="text-xs font-semibold text-subtle">
                  {ar ? 'أحدث العقارات المنشورة في المنطقة' : 'Recent Listings in This Zone'}
                </div>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {samples.map((p) => (
                    <div
                      key={p.id}
                      onClick={() => onSelectProperty(p)}
                      className="bg-canvas border border-line hover:border-brand rounded-md p-4 flex flex-col gap-2 cursor-pointer transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] text-subtle">
                        <span className="font-mono tabular-nums" dir="ltr">{p.refCode}</span>
                        <span>{CATEGORY_LABELS[p.category][lang]}</span>
                      </div>
                      <div className="text-sm font-semibold text-ink truncate">{p.zoneLabel}</div>
                      <div className="text-xs text-muted truncate">{p.title}</div>
                      <div className="mt-auto pt-2 border-t border-line flex items-center justify-between gap-2">
                        <span className="font-mono text-sm font-bold text-ink tabular-nums" dir="ltr">
                          {formatUsd(p.priceUsd)}
                        </span>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            openExternalSafe(buildExternalMapSearchUrl(p, regions));
                          }}
                          title={ar ? 'فتح على OpenStreetMap' : 'Open on OpenStreetMap'}
                          className="p-1.5 text-subtle hover:text-brand rounded hover:bg-surface cursor-pointer"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="bg-canvas border border-line rounded-md px-4 py-5 text-xs text-subtle">
                {ar
                  ? 'لا توجد عقارات منشورة في هذه المنطقة بعد.'
                  : 'No listings published in this zone yet.'}
              </div>
            )}
          </section>
        );
      })}

      {/* Plan-Locked Expansion Towns */}
      {lockedRegions.length > 0 && (
        <section className="space-y-3">
          <h3 className="text-sm font-bold text-ink">
            {ar ? 'مناطق التوسع القادمة (مقفلة بالباقة)' : 'Planned Expansion Towns (Plan-Locked)'}
          </h3>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {lockedRegions.map((region) => (
              <div
                key={region.id}
                className="bg-surface border border-line rounded-lg p-5 flex flex-col gap-3.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-subtle shrink-0" />
                      <h4 className="text-base font-bold text-ink truncate">
                        {ar ? region.nameAr : region.nameEn}
                      </h4>
                    </div>
                    <p className="text-xs text-subtle mt-1">
                      {ar ? 'ريف دمشق / دمشق' : 'Damascus / Rif Dimashq'}
                    </p>
                  </div>
                  <Lock className="w-4 h-4 text-lock shrink-0 mt-0.5" />
                </div>

                <div className="bg-lock-surface border border-lock/25 rounded-md px-3 py-2 text-xs font-medium text-on-lock-surface flex items-center justify-between gap-2">
                  <span>{ar ? 'الحد الأدنى للباقة' : 'Minimum Tier'}</span>
                  <span className="font-semibold">{PLAN_LABELS[region.minTier][lang]}</span>
                </div>

                <p className="text-xs text-muted leading-relaxed">
                  {ar
                    ? 'تم قفل إظهار المواقع وتفاصيل العقارات في هذه المنطقة لحين التفعيل من إدارة المنصة.'
                    : 'Zone details and listings remain gated until enabled by platform administration.'}
                </p>

                <button
                  onClick={() => openExternalSafe(buildRegionOsmUrl(region))}
                  className="mt-auto inline-flex items-center justify-center gap-1.5 w-full py-2 text-xs font-medium text-muted hover:text-brand border border-line hover:bg-canvas rounded-md transition-colors cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  {ar ? 'استعراض المنطقة على OpenStreetMap' : 'Search on OpenStreetMap'}
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
