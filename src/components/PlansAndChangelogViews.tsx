import React, { useState } from 'react';
import { Check, Copy, Lock, LockOpen, Monitor, ShieldCheck } from 'lucide-react';
import { Entitlement, Language, Office, PlanTier, RegionItem } from '../types';
import { APP_VERSION, CHANGELOG, PLAN_LABELS } from '../lib/i18n';
import { isRegionAllowed } from '../lib/utils';

const WINDOWS_BUILD_CMD = 'npm install -D electron electron-builder && npm run electron:build:win -- --x64';

export function PlansView({
  lang,
  office,
  entitlement,
  regions,
  ownListingCount,
}: {
  lang: Language;
  office: Office;
  entitlement: Entitlement | null;
  regions: RegionItem[];
  ownListingCount: number;
}) {
  const ar = lang === 'ar';
  const currentTier: PlanTier = entitlement?.planTier || 'trial';
  const status = entitlement?.status || 'active';
  const maxListings = entitlement?.maxListings ?? PLAN_LABELS[currentTier].maxListings;
  const pct = Math.min(100, Math.round((ownListingCount / Math.max(1, maxListings)) * 100));

  return (
    <div className="space-y-6">
      {/* Current Entitlement Summary */}
      <div className="bg-surface border border-line rounded-lg p-6 grid md:grid-cols-3 gap-6">
        <div className="space-y-1">
          <span className="text-xs text-subtle">{ar ? 'الباقة الحالية للمكتب' : 'Current Office Plan'}</span>
          <div className="text-2xl font-bold text-ink">{PLAN_LABELS[currentTier][lang]}</div>
          <div className="text-xs text-brand font-mono" dir="ltr">{office.handle}</div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-subtle">{ar ? 'سعة العقارات المستخدمة' : 'Listing Quota'}</span>
            <span className="font-mono font-semibold text-ink tabular-nums" dir="ltr">
              {ownListingCount} / {maxListings}
            </span>
          </div>
          <div className="h-2 bg-surface-muted rounded-full overflow-hidden">
            <div
              className="h-full bg-brand transition-all"
              style={{ width: `${pct}%` }}
            />
          </div>
          <p className="text-xs text-muted">
            {status === 'active'
              ? ar
                ? 'الاشتراك مفعّل — جاهز للنشر والتعاون.'
                : 'Subscription active — publishing enabled.'
              : ar
                ? 'تم تعليق أو انتهاء الاشتراك من الإدارة.'
                : 'Subscription suspended or expired by admin.'}
          </p>
        </div>

        <div className="flex items-start gap-2.5 text-xs text-muted bg-canvas border border-line rounded-md p-3.5">
          <ShieldCheck className="w-4 h-4 text-brand shrink-0 mt-0.5" />
          <div className="space-y-1 leading-relaxed">
            <div className="font-semibold text-ink">
              {ar ? 'صلاحية للقراءة فقط' : 'Read-only Entitlement'}
            </div>
            <p>
              {ar
                ? 'إدارة الباقات وقفل أو فتح المناطق محمية بقاعدة البيانات ولا يمكن تعديلها إلا من تطبيق الإدارة (Admin App).'
                : 'Plan tiers and region locks are enforced read-only in Firestore and managed exclusively by the Admin app.'}
            </p>
          </div>
        </div>
      </div>

      {/* Region Access Matrix */}
      <div className="bg-surface border border-line rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-line">
          <h3 className="text-sm font-bold text-ink">
            {ar ? 'مصفوفة صلاحية المناطق' : 'Region Access Matrix'}
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line text-xs text-subtle bg-surface-muted">
                <th className="text-start font-medium px-6 py-3">{ar ? 'المنطقة' : 'Region'}</th>
                <th className="text-start font-medium px-6 py-3">{ar ? 'الحد الأدنى للباقة' : 'Minimum Tier'}</th>
                <th className="text-start font-medium px-6 py-3">{ar ? 'الحالة' : 'Access'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {regions.map((region) => {
                const allowed = isRegionAllowed(region, entitlement);
                return (
                  <tr key={region.id} className="hover:bg-canvas">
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
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Plan Comparison (Read-only, no self-service upgrade buttons) */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {(['trial', 'basic', 'pro', 'enterprise'] as PlanTier[]).map((tier) => {
          const active = currentTier === tier;
          return (
            <div
              key={tier}
              className={`bg-surface border rounded-lg p-5 space-y-3 ${
                active ? 'border-brand' : 'border-line'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <h4 className="font-bold text-ink">{PLAN_LABELS[tier][lang]}</h4>
                {active && (
                  <span className="text-[11px] font-semibold text-on-brand-surface bg-brand-surface px-2 py-0.5 rounded">
                    {ar ? 'باقتك' : 'Current'}
                  </span>
                )}
              </div>
              <div className="text-xs text-muted tabular-nums space-y-1.5 pt-2 border-t border-line">
                <div className="font-semibold text-ink">
                  {ar
                    ? `حتى ${PLAN_LABELS[tier].maxListings} عقار`
                    : `Up to ${PLAN_LABELS[tier].maxListings} listings`}
                </div>
                <div>
                  {tier === 'trial' || tier === 'basic'
                    ? ar
                      ? 'منطقة الإطلاق: عربين'
                      : 'Launch zone: Arbin'
                    : tier === 'pro'
                      ? ar
                        ? 'عربين + بلدات الغوطة القريبة'
                        : 'Arbin + neighboring Rif Dimashq towns'
                      : ar
                        ? 'جميع محافظات سوريا عند الإطلاق'
                        : 'All Syrian governorates as rolled out'}
                </div>
              </div>
            </div>
          );
        })}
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
    <div className="space-y-6 max-w-5xl">
      {/* Header Summary */}
      <div className="bg-surface border border-line rounded-lg p-6 flex flex-wrap items-center justify-between gap-4">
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
      <div className="bg-surface border border-line rounded-lg p-6 space-y-4">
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
          <article key={entry.version} className="bg-surface border border-line rounded-lg p-6 space-y-4">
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
