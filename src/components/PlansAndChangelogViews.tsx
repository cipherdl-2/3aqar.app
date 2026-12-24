import React, { useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Headphones,
  Lock,
  LockOpen,
  Monitor,
  ShieldCheck,
} from 'lucide-react';
import {
  ContactAdminContext,
  Entitlement,
  Language,
  Office,
  PlanDefinition,
  PlanTier,
  RegionItem,
} from '../types';
import { APP_VERSION, CHANGELOG, PLAN_LABELS } from '../lib/i18n';
import {
  getEffectiveMaxListings,
  getEffectiveVisibleMarketLimit,
  getPlanByTier,
  isUnlimitedCap,
} from '../lib/plans';
import { formatUsd, isRegionAllowed } from '../lib/utils';
import { CapValue, getTierVisuals } from './TierVisuals';

const WINDOWS_BUILD_CMD = 'npm install -D electron electron-builder && npm run electron:build:win -- --x64';

export function PlansView({
  lang,
  office,
  entitlement,
  plans,
  regions,
  ownListingCount,
  visiblePartnerCount,
  onContactAdmin,
}: {
  lang: Language;
  office: Office;
  entitlement: Entitlement | null;
  plans: PlanDefinition[];
  regions: RegionItem[];
  ownListingCount: number;
  visiblePartnerCount: number;
  onContactAdmin: (context: ContactAdminContext) => void;
}) {
  const ar = lang === 'ar';
  const [billing, setBilling] = useState<'monthly' | 'yearly'>('monthly');

  const currentTier: PlanTier = entitlement?.planTier || 'trial';
  const currentPlan = getPlanByTier(plans, currentTier);
  const status = entitlement?.status || 'active';
  const maxListings = getEffectiveMaxListings(entitlement, plans);
  const maxVisibleMarket = getEffectiveVisibleMarketLimit(entitlement, plans);
  const hasVisibleOverride = typeof entitlement?.maxVisibleListings === 'number';
  const hasCustomPrice = typeof entitlement?.customMonthlyPriceUsd === 'number';

  const ownPct = Math.min(100, Math.round((ownListingCount / Math.max(1, maxListings)) * 100));
  const marketPct = Math.min(100, Math.round((visiblePartnerCount / Math.max(1, maxVisibleMarket)) * 100));
  const currentMeta = getTierVisuals(currentTier);
  const CurrentTierIcon = currentMeta.icon;
  const ownUnlimited = isUnlimitedCap(currentTier, maxListings);
  const marketUnlimited = isUnlimitedCap(currentTier, maxVisibleMarket);

  return (
    <div className="space-y-6 animate-view-in">
      {/* Current Entitlement Metallic Tier Banner */}
      <div
        className={`relative overflow-hidden bg-surface ${currentMeta.cardGradientClass} border ${currentMeta.borderClass} ${currentMeta.ringClass} rounded-xl p-6 grid md:grid-cols-3 gap-6`}
      >
        <div className={`absolute top-0 inset-x-0 h-1 ${currentMeta.topBarClass}`} />
        <div className="space-y-2">
          <div className="flex items-center gap-2.5">
            <div className={`w-10 h-10 rounded-lg border flex items-center justify-center shrink-0 ${currentMeta.iconBoxClass}`}>
              <CurrentTierIcon className={`w-5 h-5 ${currentMeta.iconTextClass}`} />
            </div>
            <div className="min-w-0">
              <span className="text-[11px] text-subtle block">{ar ? 'الباقة الحالية للمكتب' : 'Current Office Plan'}</span>
              <span className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded border mt-0.5 ${currentMeta.badgeClass}`}>
                {ar ? currentMeta.taglineAr : currentMeta.taglineEn}
              </span>
            </div>
          </div>

          <div className="flex items-baseline gap-2.5 flex-wrap pt-1">
            <div className="text-2xl font-bold text-ink">
              {ar ? currentPlan.nameAr : currentPlan.nameEn}
            </div>
            <span className={`font-mono text-sm font-semibold tabular-nums ${currentMeta.accentTextClass}`} dir="ltr">
              {hasCustomPrice
                ? `${formatUsd(entitlement!.customMonthlyPriceUsd!)}/${ar ? 'شهر' : 'mo'}`
                : currentPlan.monthlyPriceUsd === 0
                  ? ar ? 'مجانية' : 'Free'
                  : `${formatUsd(currentPlan.monthlyPriceUsd)}/${ar ? 'شهر' : 'mo'}`}
            </span>
          </div>
          <div className="text-xs text-muted font-mono" dir="ltr">{office.handle}</div>
          {hasCustomPrice && (
            <div className="text-[11px] text-on-brand-surface bg-brand-surface border border-brand/20 rounded px-2 py-0.5 inline-block">
              {ar ? 'سعر مخصص لمكتبك من الإدارة' : 'Custom admin price active'}
            </div>
          )}
          <div className="pt-1">
            <span
              className={`text-xs font-medium ${
                status === 'active' ? 'text-whatsapp' : 'text-danger'
              }`}
            >
              {status === 'active'
                ? ar ? 'الاشتراك مفعّل' : 'Active subscription'
                : ar ? 'الاشتراك موقوف أو منتهي' : 'Suspended or expired'}
            </span>
            {entitlement?.expiresAt && (
              <span className="text-xs text-subtle ms-2 font-mono tabular-nums" dir="ltr">
                · {ar ? 'حتى' : 'until'} {entitlement.expiresAt.slice(0, 10)}
              </span>
            )}
          </div>
        </div>

        {/* Own Listing Quota + Visible Market Cap */}
        <div className="space-y-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-subtle">{ar ? 'سعة عقارات مكتبك' : 'Own Listing Quota'}</span>
              <span className="font-mono font-semibold text-ink tabular-nums inline-flex items-center gap-1" dir="ltr">
                <span>{ownListingCount} /</span>
                <CapValue
                  tier={currentTier}
                  limit={maxListings}
                  lang={lang}
                  className={ownUnlimited ? currentMeta.accentTextClass : ''}
                  iconClassName="w-4 h-4"
                />
              </span>
            </div>
            <div className="h-2 bg-surface-muted rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-500 ease-out ${currentMeta.progressClass}`}
                style={{ width: `${ownUnlimited ? Math.max(12, ownPct) : ownPct}%` }}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs gap-2">
              <span className="text-subtle">
                {ar ? 'حد العرض في السوق المشترك' : 'Market Feed Visible Cap'}
                {hasVisibleOverride && (
                  <span className="ms-1 text-[10px] text-brand font-semibold">
                    ({ar ? 'مخصص' : 'Custom'})
                  </span>
                )}
              </span>
              <span className="font-mono font-semibold text-ink tabular-nums inline-flex items-center gap-1" dir="ltr">
                <span>{Math.min(visiblePartnerCount, maxVisibleMarket)} /</span>
                <CapValue
                  tier={currentTier}
                  limit={maxVisibleMarket}
                  lang={lang}
                  className={marketUnlimited ? currentMeta.accentTextClass : ''}
                  iconClassName="w-4 h-4"
                />
              </span>
            </div>
            <div className="h-2 bg-surface-muted rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-500 ease-out ${
                  visiblePartnerCount > maxVisibleMarket ? 'bg-lock' : currentMeta.progressClass
                }`}
                style={{ width: `${marketUnlimited ? Math.max(12, marketPct) : marketPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Admin Contact Box */}
        <div className="flex flex-col justify-between gap-3 bg-canvas/80 backdrop-blur-sm border border-line rounded-lg p-4">
          <div className="flex items-start gap-2.5 text-xs text-muted">
            <ShieldCheck className="w-4 h-4 text-brand shrink-0 mt-0.5" />
            <div className="space-y-1 leading-relaxed">
              <div className="font-semibold text-ink">
                {ar ? 'إدارة الأسعار والحدود عن بُعد' : 'Admin-Managed Pricing & Caps'}
              </div>
              <p>
                {ar
                  ? 'تُحدّث أسعار الباقات وحدود الظهور والمناطق مباشرة من تطبيق الإدارة. للترقية أو تعديل الحد أرسل طلباً للإدارة.'
                  : 'Plan pricing, visibility limits, and region unlocks sync live from the Admin app. Request changes below.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onContactAdmin({ type: 'plan_upgrade', targetTier: currentTier === 'enterprise' ? 'enterprise' : 'pro' })}
            className="w-full h-9 rounded-md bg-brand hover:bg-brand-hover text-on-brand text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <Headphones className="w-3.5 h-3.5" />
            {ar ? 'تواصل مع الإدارة لترقية الباقة' : 'Contact Admin to Upgrade'}
          </button>
        </div>
      </div>

      {/* Live Plans Pricing Grid */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-ink">
              {ar ? 'باقات عقاري عندك والأسعار' : 'Plans & Pricing'}
            </h3>
            <p className="text-xs text-subtle mt-0.5">
              {ar
                ? 'الأسعار بالدولار الأمريكي (USD) ويتم التحكم بها مباشرة من الإدارة.'
                : 'Prices in USD, dynamically controlled by platform administration.'}
            </p>
          </div>

          <div className="inline-flex items-center p-1 bg-surface-muted border border-line rounded-lg">
            <button
              type="button"
              onClick={() => setBilling('monthly')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                billing === 'monthly'
                  ? 'bg-surface text-ink border border-line shadow-sm'
                  : 'text-muted hover:text-ink'
              }`}
            >
              {ar ? 'شهري' : 'Monthly'}
            </button>
            <button
              type="button"
              onClick={() => setBilling('yearly')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                billing === 'yearly'
                  ? 'bg-surface text-ink border border-line shadow-sm'
                  : 'text-muted hover:text-ink'
              }`}
            >
              {ar ? 'سنوي' : 'Yearly'}
            </button>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {plans.map((plan) => {
            const isCurrent = currentTier === plan.id;
            const price = billing === 'monthly' ? plan.monthlyPriceUsd : plan.yearlyPriceUsd;
            const features = ar ? plan.featuresAr : plan.featuresEn;
            const meta = getTierVisuals(plan.id);
            const PlanIcon = meta.icon;

            return (
              <div
                key={plan.id}
                className={`relative overflow-hidden card-lift bg-surface ${meta.cardGradientClass} border rounded-xl p-5 pt-6 flex flex-col gap-4 ${
                  isCurrent ? `${meta.borderClass} ${meta.ringClass}` : `${meta.borderClass} opacity-95 hover:opacity-100`
                }`}
              >
                <div className={`absolute top-0 inset-x-0 h-1 ${meta.topBarClass}`} />

                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <span className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${meta.iconBoxClass}`}>
                        <PlanIcon className={`w-4 h-4 ${meta.iconTextClass}`} />
                      </span>
                      <div>
                        <h4 className="text-base font-bold text-ink leading-tight">
                          {ar ? plan.nameAr : plan.nameEn}
                        </h4>
                        <span className={`text-[10px] font-semibold ${meta.accentTextClass}`}>
                          {ar ? meta.taglineAr : meta.taglineEn}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-baseline gap-1 font-mono tabular-nums pt-1" dir="ltr">
                      <span className="text-2xl font-bold text-ink">{formatUsd(price)}</span>
                      <span className="text-xs text-subtle">
                        /{billing === 'monthly' ? (ar ? 'شهر' : 'mo') : (ar ? 'سنة' : 'yr')}
                      </span>
                    </div>
                  </div>
                  {isCurrent && (
                    <span className={`text-[10px] font-bold border px-2 py-0.5 rounded whitespace-nowrap shrink-0 ${meta.badgeClass}`}>
                      {ar ? 'باقتك' : 'Current'}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs pt-3 border-t border-line/70">
                  <div className="bg-canvas/75 border border-line rounded-md p-2.5">
                    <div className="text-[10px] text-subtle">{ar ? 'عقارات مكتبك' : 'Own Quota'}</div>
                    <div className="font-mono font-bold text-ink mt-0.5 flex items-center">
                      <CapValue
                        tier={plan.id}
                        limit={plan.maxListings}
                        lang={lang}
                        iconClassName="w-4 h-4"
                      />
                    </div>
                  </div>
                  <div className="bg-canvas/75 border border-line rounded-md p-2.5">
                    <div className="text-[10px] text-subtle">{ar ? 'ظاهر بالسوق' : 'Feed Cap'}</div>
                    <div className={`font-mono font-bold mt-0.5 flex items-center ${meta.accentTextClass}`}>
                      <CapValue
                        tier={plan.id}
                        limit={plan.maxVisibleMarketListings}
                        lang={lang}
                        iconClassName="w-4 h-4"
                      />
                    </div>
                  </div>
                </div>

                <ul className="space-y-2 text-xs text-muted flex-1">
                  {features.map((feat, idx) => (
                    <li key={idx} className="flex items-start gap-2 leading-relaxed">
                      <CheckCircle2 className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${meta.accentTextClass}`} />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>

                <button
                  type="button"
                  onClick={() =>
                    onContactAdmin({
                      type: 'plan_upgrade',
                      targetTier: plan.id,
                    })
                  }
                  className={`w-full h-9 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                    isCurrent
                      ? 'bg-surface-muted border border-line text-ink hover:bg-canvas'
                      : 'bg-brand hover:bg-brand-hover text-on-brand'
                  }`}
                >
                  {isCurrent
                    ? ar ? 'طلب تعديل / تجديد' : 'Modify / Renew'
                    : ar ? 'طلب هذه الباقة' : 'Request This Plan'}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Region Access Matrix */}
      <div className="bg-surface border border-line rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-line flex items-center justify-between gap-3">
          <h3 className="text-sm font-bold text-ink">
            {ar ? 'مصفوفة صلاحية المناطق' : 'Region Access Matrix'}
          </h3>
          <span className="text-xs text-subtle">
            {regions.filter((r) => isRegionAllowed(r, entitlement)).length} / {regions.length}{' '}
            {ar ? 'مفتوحة' : 'unlocked'}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line text-xs text-subtle bg-surface-muted">
                <th className="text-start font-medium px-6 py-3">{ar ? 'المنطقة' : 'Region'}</th>
                <th className="text-start font-medium px-6 py-3">{ar ? 'الحد الأدنى للباقة' : 'Minimum Tier'}</th>
                <th className="text-start font-medium px-6 py-3">{ar ? 'الحالة' : 'Access'}</th>
                <th className="text-end font-medium px-6 py-3">{ar ? 'إجراء' : 'Action'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {regions.map((region) => {
                const allowed = isRegionAllowed(region, entitlement);
                return (
                  <tr key={region.id} className="hover:bg-canvas transition-colors">
                    <td className="px-6 py-3 font-medium text-ink">
                      {ar ? region.nameAr : region.nameEn}
                    </td>
                    <td className="px-6 py-3 text-xs text-muted">
                      {PLAN_LABELS[region.minTier][lang]}
                    </td>
                    <td className="px-6 py-3 text-xs font-medium">
                      {allowed ? (
                        <span className="inline-flex items-center gap-1.5 text-whatsapp">
                          <LockOpen className="w-3.5 h-3.5" />
                          {ar ? 'مفتوحة' : 'Unlocked'}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-lock">
                          <Lock className="w-3.5 h-3.5" />
                          {ar ? 'مقفلة' : 'Locked'}
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-3 text-end">
                      {!allowed ? (
                        <button
                          type="button"
                          onClick={() =>
                            onContactAdmin({
                              type: 'region_unlock',
                              targetRegionId: region.id,
                            })
                          }
                          className="text-xs font-semibold text-brand hover:underline cursor-pointer whitespace-nowrap"
                        >
                          {ar ? 'طلب تفعيل' : 'Request Unlock'}
                        </button>
                      ) : (
                        <span className="text-xs text-subtle">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function ChangelogView({ lang }: { lang: Language }) {
  const ar = lang === 'ar';
  const [copiedCmd, setCopiedCmd] = useState(false);

  const handleCopyCommand = async () => {
    try {
      await navigator.clipboard.writeText(WINDOWS_BUILD_CMD);
      setCopiedCmd(true);
      window.setTimeout(() => setCopiedCmd(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="space-y-6 max-w-5xl animate-view-in">
      {/* Header Summary */}
      <div className="bg-surface border border-line rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-ink">
            {ar ? 'سجل التغييرات وإصدارات التطبيق' : 'Version History & Changelog'}
          </h2>
          <p className="text-xs text-subtle mt-1">
            {ar
              ? 'يتم رفع رقم الإصدار وتوثيق التعديلات مع كل تحديث.'
              : 'Semantic version and notes are updated with every release.'}
          </p>
        </div>
        <span className="font-mono text-sm font-semibold text-on-brand-surface bg-brand-surface border border-brand/20 px-3 py-1 rounded-md tabular-nums" dir="ltr">
          v{APP_VERSION}
        </span>
      </div>

      {/* Windows-only Electron Builder NSIS Box */}
      <div className="bg-surface border border-line rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-md bg-brand-surface text-brand flex items-center justify-center shrink-0">
              <Monitor className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-ink">
                {ar ? 'تصدير نسخة سطح المكتب — Windows (Electron Builder NSIS)' : 'Desktop Packaging — Windows (Electron Builder NSIS)'}
              </h3>
              <p className="text-xs text-muted leading-relaxed">
                {ar
                  ? 'شغّل الأمر التالي محلياً لبناء مثبّت Windows (NSIS). يتم استخدام مسار نسبي (--base=./) لدعم التشغيل دون اتصال.'
                  : 'Run the command below locally to compile the Windows NSIS installer with relative offline asset paths (--base=./).'}
              </p>
            </div>
          </div>
          <span className="font-mono text-[11px] text-subtle bg-surface-muted border border-line px-2.5 py-1 rounded whitespace-nowrap shrink-0" dir="ltr">
            win32 · x64 · nsis
          </span>
        </div>

        <div className="bg-canvas border border-line rounded-md px-3.5 py-2.5 flex items-center justify-between gap-3">
          <code className="font-mono text-xs text-ink overflow-x-auto whitespace-nowrap" dir="ltr">
            {WINDOWS_BUILD_CMD}
          </code>
          <button
            type="button"
            onClick={() => void handleCopyCommand()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-surface border border-line hover:bg-surface-muted text-ink rounded-md whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copiedCmd ? (
              <>
                <Check className="w-3.5 h-3.5 text-whatsapp" />
                {ar ? 'تم النسخ' : 'Copied'}
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-muted" />
                {ar ? 'نسخ الأمر' : 'Copy'}
              </>
            )}
          </button>
        </div>
      </div>

      {/* Side-by-Side Bilingual Release Highlights */}
      <div className="space-y-4">
        {CHANGELOG.map((entry) => (
          <article key={entry.version} className="bg-surface border border-line rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-line pb-3">
              <h3 className="text-base font-bold text-ink">
                {ar ? entry.titleAr : entry.titleEn}
              </h3>
              <div className="font-mono text-xs text-subtle tabular-nums shrink-0" dir="ltr">
                v{entry.version} · {entry.date}
              </div>
            </div>

            <div className="grid lg:grid-cols-2 gap-6">
              <div dir="rtl" className="space-y-2">
                <div className="text-[11px] font-semibold text-subtle">العربية</div>
                <ul className="space-y-1.5 text-sm text-muted list-disc ps-5 leading-relaxed">
                  {entry.itemsAr.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>

              <div dir="ltr" className="space-y-2 lg:border-s lg:border-line lg:ps-6">
                <div className="text-[11px] font-semibold text-subtle">English</div>
                <ul className="space-y-1.5 text-sm text-muted list-disc ps-5 leading-relaxed">
                  {entry.itemsEn.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
