import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Calculator,
  CheckSquare,
  Copy,
  FileCheck2,
  RotateCcw,
  Square,
  Sun,
} from 'lucide-react';
import {
  CommissionPrefill,
  DeedType,
  Language,
  Property,
  PropertyCategory,
  RegionItem,
  TransactionType,
} from '../types';
import {
  CATEGORY_LABELS,
  DEED_LABELS,
  TRANSACTION_LABELS,
} from '../lib/i18n';
import { formatSyp, formatUsd } from '../lib/utils';
import {
  computeZoneBenchmarks,
  DEED_CHECKLISTS,
} from '../lib/marketTools';

interface MarketInsightsAndToolsViewProps {
  lang: Language;
  regions: RegionItem[];
  properties: Property[];
  showSyp: boolean;
  sypRate: number;
  prefill: CommissionPrefill | null;
  onClearPrefill: () => void;
  onNotify: (msg: string) => void;
}

export function MarketInsightsAndToolsView({
  lang,
  regions,
  properties,
  showSyp,
  sypRate,
  prefill,
  onClearPrefill,
  onNotify,
}: MarketInsightsAndToolsViewProps) {
  const ar = lang === 'ar';
  const [subTab, setSubTab] = useState<'benchmark' | 'calculator'>(
    prefill ? 'calculator' : 'benchmark',
  );

  // Benchmark filters
  const [bmCategory, setBmCategory] = useState<'all' | PropertyCategory>('all');
  const [bmTx, setBmTx] = useState<'all' | TransactionType>('sale');
  const [bmDeed, setBmDeed] = useState<'all' | DeedType>('all');

  // Commission & Deed Calculator state
  const [dealPriceUsd, setDealPriceUsd] = useState<string>(
    prefill ? String(prefill.priceUsd) : '85000',
  );
  const [txType, setTxType] = useState<TransactionType>(prefill?.transactionType || 'sale');
  const [commissionPct, setCommissionPct] = useState<string>(
    prefill?.transactionType === 'lease' ? '8.33' : '2.0',
  );
  const [chargeSide, setChargeSide] = useState<'both' | 'buyer_only'>('both');
  const [buyerOfficeShare, setBuyerOfficeShare] = useState<number>(50);
  const [deedType, setDeedType] = useState<DeedType>(prefill?.deedType || 'green_tabu');
  const [checkedIds, setCheckedIds] = useState<string[]>([]);

  useEffect(() => {
    if (prefill) {
      setSubTab('calculator');
      setDealPriceUsd(String(prefill.priceUsd));
      setTxType(prefill.transactionType);
      setCommissionPct(prefill.transactionType === 'lease' ? '8.33' : '2.0');
      setDeedType(prefill.deedType);
      setCheckedIds([]);
    }
  }, [prefill]);

  const benchmarkRows = useMemo(
    () =>
      computeZoneBenchmarks(properties, regions, lang, {
        category: bmCategory,
        transactionType: bmTx,
        deedType: bmDeed,
      }),
    [properties, regions, lang, bmCategory, bmTx, bmDeed],
  );

  const maxMedianInSet = useMemo(
    () => Math.max(1, ...benchmarkRows.map((r) => r.medianPerSqm || r.maxPerSqm || 0)),
    [benchmarkRows],
  );

  const priceNum = Math.max(0, Number(dealPriceUsd) || 0);
  const pctNum = Math.max(0, Math.min(100, Number(commissionPct) || 0));
  const singleSideCommission = (priceNum * pctNum) / 100;
  const totalCommissionUsd = chargeSide === 'both' ? singleSideCommission * 2 : singleSideCommission;
  const buyerOfficeUsd = (totalCommissionUsd * buyerOfficeShare) / 100;
  const sellerOfficeUsd = totalCommissionUsd - buyerOfficeUsd;

  const deedItems = DEED_CHECKLISTS[deedType];
  const checkedCount = deedItems.filter((item) => checkedIds.includes(item.id)).length;
  const deedProgressPct = Math.round((checkedCount / Math.max(1, deedItems.length)) * 100);

  const toggleCheck = (id: string) => {
    setCheckedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const copyCommissionSummary = async () => {
    const text = ar
      ? [
          `📊 ملخص عمولة الوساطة العقارية — عقاري عندك`,
          prefill?.refCode ? `العقار: ${prefill.refCode}${prefill.title ? ` (${prefill.title})` : ''}` : null,
          `نوع الصفقة: ${TRANSACTION_LABELS[txType].ar} | نوع الملكية: ${DEED_LABELS[deedType].ar}`,
          `قيمة العقار: ${formatUsd(priceNum)}${showSyp ? ` (≈ ${formatSyp(priceNum, sypRate)} ل.س)` : ''}`,
          `نسبة العمولة: ${pctNum}% (${chargeSide === 'both' ? 'من الطرفين' : 'من طرف واحد'})`,
          `إجمالي العمولة: ${formatUsd(Math.round(totalCommissionUsd))}${showSyp ? ` (≈ ${formatSyp(totalCommissionUsd, sypRate)} ل.س)` : ''}`,
          `حصة مكتب المشتري (${buyerOfficeShare}%): ${formatUsd(Math.round(buyerOfficeUsd))}`,
          `حصة مكتب البائع (${100 - buyerOfficeShare}%): ${formatUsd(Math.round(sellerOfficeUsd))}`,
          `جاهزية فحص الطابو: ${checkedCount}/${deedItems.length} (${deedProgressPct}%)`,
        ]
          .filter(Boolean)
          .join('\n')
      : [
          `📊 Co-Brokerage Commission Summary — 3aqar.app`,
          prefill?.refCode ? `Listing: ${prefill.refCode}${prefill.title ? ` (${prefill.title})` : ''}` : null,
          `Deal: ${TRANSACTION_LABELS[txType].en} | Deed: ${DEED_LABELS[deedType].en}`,
          `Deal Value: ${formatUsd(priceNum)}${showSyp ? ` (≈ ${formatSyp(priceNum, sypRate)} SYP)` : ''}`,
          `Fee Rate: ${pctNum}% (${chargeSide === 'both' ? 'both sides' : 'single side'})`,
          `Total Pool: ${formatUsd(Math.round(totalCommissionUsd))}${showSyp ? ` (≈ ${formatSyp(totalCommissionUsd, sypRate)} SYP)` : ''}`,
          `Buyer Office (${buyerOfficeShare}%): ${formatUsd(Math.round(buyerOfficeUsd))}`,
          `Seller Office (${100 - buyerOfficeShare}%): ${formatUsd(Math.round(sellerOfficeUsd))}`,
          `Deed Check Progress: ${checkedCount}/${deedItems.length} (${deedProgressPct}%)`,
        ]
          .filter(Boolean)
          .join('\n');

    try {
      await navigator.clipboard.writeText(text);
      onNotify(ar ? 'تم نسخ ملخص العمولة والمشاركة.' : 'Commission summary copied.');
    } catch {
      onNotify(ar ? 'تعذر النسخ التلقائي.' : 'Could not copy automatically.');
    }
  };

  return (
    <div className="space-y-6 animate-view-in">
      {/* Sub-navigation Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-surface border border-line rounded-lg">
          <button
            type="button"
            onClick={() => setSubTab('benchmark')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-md text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
              subTab === 'benchmark'
                ? 'bg-brand text-on-brand'
                : 'text-muted hover:text-ink hover:bg-surface-muted'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            {ar ? 'مؤشر سعر المتر الحي (USD/m²)' : 'Live Zone Price/m² Benchmark'}
          </button>
          <button
            type="button"
            onClick={() => setSubTab('calculator')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-md text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
              subTab === 'calculator'
                ? 'bg-brand text-on-brand'
                : 'text-muted hover:text-ink hover:bg-surface-muted'
            }`}
          >
            <Calculator className="w-4 h-4" />
            {ar ? 'حاسبة العمولة وفحص الطابو' : 'Commission & Deed Calculator'}
          </button>
        </div>

        {prefill && subTab === 'calculator' && (
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md bg-brand-surface border border-brand/25 text-xs text-on-brand-surface">
            <span className="font-mono" dir="ltr">{prefill.refCode || 'LISTING'}</span>
            <span className="truncate max-w-[180px]">{prefill.title}</span>
            <button
              type="button"
              onClick={onClearPrefill}
              className="text-on-brand-surface/70 hover:text-on-brand-surface cursor-pointer"
              aria-label="Clear prefill"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* ============================
          TAB 1: Live Price/m² Benchmark
          ============================ */}
      {subTab === 'benchmark' && (
        <div className="space-y-5">
          <div className="bg-surface border border-line rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1 max-w-xl">
              <h2 className="text-lg font-bold text-ink">
                {ar ? 'مؤشر متوسط ووسيط سعر المتر حسب المنطقة' : 'Real-Time Price per m² by Zone'}
              </h2>
              <p className="text-xs text-muted leading-relaxed">
                {ar
                  ? 'محسوب حصرياً من العروض الحقيقية المتاحة حالياً في الشبكة (بدون أي أرقام تقديرية أو وهمية). المناطق بأقل من عرضين توضح ذلك بشفافية.'
                  : 'Computed strictly from live unlocked network listings—zero static guesses. Zones with fewer than 2 samples display an honest insufficient-data notice.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <select
                value={bmCategory}
                onChange={(e) => setBmCategory(e.target.value as 'all' | PropertyCategory)}
                className="px-3 py-2 text-xs bg-canvas border border-line rounded-md focus:border-brand focus:outline-none"
              >
                <option value="all">{ar ? 'جميع الفئات' : 'All Categories'}</option>
                {(Object.keys(CATEGORY_LABELS) as PropertyCategory[]).map((c) => (
                  <option key={c} value={c}>{CATEGORY_LABELS[c][lang]}</option>
                ))}
              </select>

              <select
                value={bmTx}
                onChange={(e) => setBmTx(e.target.value as 'all' | TransactionType)}
                className="px-3 py-2 text-xs bg-canvas border border-line rounded-md focus:border-brand focus:outline-none"
              >
                <option value="all">{ar ? 'بيع وإيجار' : 'Sale & Lease'}</option>
                <option value="sale">{TRANSACTION_LABELS.sale[lang]}</option>
                <option value="lease">{TRANSACTION_LABELS.lease[lang]}</option>
              </select>

              <select
                value={bmDeed}
                onChange={(e) => setBmDeed(e.target.value as 'all' | DeedType)}
                className="px-3 py-2 text-xs bg-canvas border border-line rounded-md focus:border-brand focus:outline-none"
              >
                <option value="all">{ar ? 'جميع أنواع الطابو' : 'All Deeds'}</option>
                {(Object.keys(DEED_LABELS) as DeedType[]).map((d) => (
                  <option key={d} value={d}>{DEED_LABELS[d][lang]}</option>
                ))}
              </select>
            </div>
          </div>

          {benchmarkRows.length === 0 ? (
            <div className="bg-surface border border-line rounded-xl p-10 text-center space-y-2">
              <BarChart3 className="w-8 h-8 text-subtle mx-auto" />
              <h3 className="text-sm font-bold text-ink">
                {ar ? 'لا توجد بيانات كافية للفلاتر المحددة' : 'No live listings match these benchmark filters'}
              </h3>
              <p className="text-xs text-subtle">
                {ar
                  ? 'غيّر الفئة أو نوع الطابو، أو أضف المزيد من العقارات لبدء بناء مؤشر سعر المتر المحلي.'
                  : 'Broaden the category/deed filters or publish more listings to populate zone averages.'}
              </p>
            </div>
          ) : (
            <div className="bg-surface border border-line rounded-xl overflow-hidden">
              <div className="divide-y divide-line">
                {benchmarkRows.map((row) => {
                  const primaryVal = row.medianPerSqm ?? row.minPerSqm ?? 0;
                  const barPct = Math.max(8, Math.round((primaryVal / maxMedianInSet) * 100));
                  const enough = row.count >= 2 && row.medianPerSqm !== null;
                  return (
                    <div key={row.regionId} className="p-5 space-y-3">
                      <div className="flex flex-wrap items-baseline justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                          <h3 className="text-base font-bold text-ink">{row.regionName}</h3>
                          <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-surface-muted border border-line text-subtle tabular-nums">
                            {row.count} {ar ? 'عرض' : row.count === 1 ? 'listing' : 'listings'}
                          </span>
                        </div>

                        {enough ? (
                          <div className="flex flex-wrap items-baseline gap-4 font-mono tabular-nums" dir="ltr">
                            <div>
                              <span className="text-[11px] text-subtle me-1.5">{ar ? 'الوسيط' : 'Median'}</span>
                              <span className="text-lg font-bold text-brand">
                                {formatUsd(Math.round(row.medianPerSqm!))}/m²
                              </span>
                            </div>
                            <div className="text-xs text-muted">
                              <span>{ar ? 'المتوسط' : 'Avg'}: {formatUsd(Math.round(row.avgPerSqm!))}/m²</span>
                            </div>
                            <div className="text-xs text-subtle">
                              {formatUsd(Math.round(row.minPerSqm || 0))} – {formatUsd(Math.round(row.maxPerSqm || 0))}
                            </div>
                          </div>
                        ) : (
                          <span className="text-xs text-lock font-medium">
                            {ar
                              ? `عينة غير كافية (${row.minPerSqm ? `${formatUsd(Math.round(row.minPerSqm))}/م² لعرض واحد` : 'عرض واحد'})`
                              : `Insufficient data (${row.minPerSqm ? `${formatUsd(Math.round(row.minPerSqm))}/m² single listing` : '1 listing'})`}
                          </span>
                        )}
                      </div>

                      <div className="h-2.5 w-full rounded-full bg-surface-muted overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            enough ? 'bg-brand' : 'bg-lock/60'
                          }`}
                          style={{ width: `${barPct}%` }}
                        />
                      </div>

                      {enough && showSyp && (
                        <div className="font-mono text-[11px] text-subtle tabular-nums" dir="ltr">
                          ≈ {formatSyp(row.medianPerSqm!, sypRate)} SYP / m²
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* =========================================
          TAB 2: Co-Broker Commission & Deed Engine
          ========================================= */}
      {subTab === 'calculator' && (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Commission Split Calculator */}
          <section className="lg:col-span-6 bg-surface border border-line rounded-xl p-5 sm:p-6 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-ink">
                  {ar ? 'حاسبة العمولة والتقاسم بين المكتبين' : 'Co-Brokerage Commission Split'}
                </h2>
                <p className="text-xs text-muted mt-0.5">
                  {ar
                    ? 'حساب فوري بالدولار والليرة السورية مع توزيع الحصص بين مكتب البائع ومكتب المشتري.'
                    : 'Instant dual-currency USD & SYP broker split for sale or lease deals.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void copyCommissionSummary()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-surface-muted hover:bg-brand hover:text-on-brand border border-line text-xs font-semibold text-ink transition-colors shrink-0 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                {ar ? 'نسخ الملخص' : 'Copy'}
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-ink mb-1">
                  {ar ? 'قيمة العقار (USD)' : 'Deal Value (USD)'}
                </label>
                <input
                  type="number"
                  min={0}
                  dir="ltr"
                  value={dealPriceUsd}
                  onChange={(e) => setDealPriceUsd(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono bg-canvas border border-line rounded-md focus:border-brand focus:outline-none text-start tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-ink mb-1">
                  {ar ? 'نوع الصفقة' : 'Transaction'}
                </label>
                <div className="grid grid-cols-2 gap-1 p-1 bg-canvas border border-line rounded-md">
                  {(['sale', 'lease'] as TransactionType[]).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => {
                        setTxType(t);
                        setCommissionPct(t === 'lease' ? '8.33' : '2.0');
                      }}
                      className={`py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer ${
                        txType === t ? 'bg-brand text-on-brand' : 'text-muted hover:text-ink'
                      }`}
                    >
                      {TRANSACTION_LABELS[t][lang]}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-ink mb-1">
                  {ar ? 'نسبة العمولة للطرف (%)' : 'Commission Rate (%)'}
                </label>
                <input
                  type="number"
                  step="0.25"
                  min={0}
                  max={100}
                  dir="ltr"
                  value={commissionPct}
                  onChange={(e) => setCommissionPct(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono bg-canvas border border-line rounded-md focus:border-brand focus:outline-none text-start tabular-nums"
                />
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {(txType === 'sale' ? ['1.0', '2.0', '2.5', '3.0'] : ['8.33', '5.0', '10.0']).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setCommissionPct(p)}
                      className={`px-2 py-0.5 text-[11px] font-mono rounded border cursor-pointer ${
                        commissionPct === p
                          ? 'bg-brand-surface border-brand/40 text-on-brand-surface font-semibold'
                          : 'bg-canvas border-line text-subtle hover:text-ink'
                      }`}
                    >
                      {p}%
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-ink mb-1">
                  {ar ? 'احتساب العمولة من' : 'Commission Sides'}
                </label>
                <div className="grid grid-cols-2 gap-1 p-1 bg-canvas border border-line rounded-md">
                  <button
                    type="button"
                    onClick={() => setChargeSide('both')}
                    className={`py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer ${
                      chargeSide === 'both' ? 'bg-brand text-on-brand' : 'text-muted hover:text-ink'
                    }`}
                  >
                    {ar ? 'الطرفين (×2)' : 'Both Sides'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setChargeSide('buyer_only')}
                    className={`py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer ${
                      chargeSide === 'buyer_only' ? 'bg-brand text-on-brand' : 'text-muted hover:text-ink'
                    }`}
                  >
                    {ar ? 'طرف واحد' : 'One Side'}
                  </button>
                </div>
              </div>
            </div>

            {/* Split Slider */}
            <div className="space-y-2 pt-2 border-t border-line">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-ink">
                  {ar ? `مكتب المشتري: ${buyerOfficeShare}%` : `Buyer Office: ${buyerOfficeShare}%`}
                </span>
                <span className="font-semibold text-ink">
                  {ar ? `مكتب البائع: ${100 - buyerOfficeShare}%` : `Seller Office: ${100 - buyerOfficeShare}%`}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={buyerOfficeShare}
                onChange={(e) => setBuyerOfficeShare(Number(e.target.value))}
                className="w-full accent-brand cursor-pointer"
              />
              <div className="flex gap-1.5">
                {[50, 60, 40, 100].map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setBuyerOfficeShare(v)}
                    className="px-2 py-0.5 text-[10px] font-mono rounded border border-line bg-canvas text-subtle hover:text-ink cursor-pointer"
                  >
                    {v}/{100 - v}
                  </button>
                ))}
              </div>
            </div>

            {/* Results Panel */}
            <div className="rounded-lg bg-canvas border border-line p-4 space-y-3">
              <div className="flex items-baseline justify-between gap-2 pb-3 border-b border-line">
                <span className="text-xs font-semibold text-muted">
                  {ar ? 'إجمالي وعاء العمولة' : 'Total Commission Pool'}
                </span>
                <div className="text-end">
                  <div className="font-mono text-2xl font-bold text-brand tabular-nums" dir="ltr">
                    {formatUsd(Math.round(totalCommissionUsd))}
                  </div>
                  {showSyp && (
                    <div className="font-mono text-[11px] text-subtle tabular-nums" dir="ltr">
                      ≈ {formatSyp(totalCommissionUsd, sypRate)} SYP
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-md bg-surface border border-line">
                  <div className="text-subtle">{ar ? 'حصة مكتب المشتري' : 'Buyer Office Share'}</div>
                  <div className="font-mono text-base font-bold text-ink tabular-nums mt-0.5" dir="ltr">
                    {formatUsd(Math.round(buyerOfficeUsd))}
                  </div>
                  {showSyp && (
                    <div className="font-mono text-[10px] text-subtle tabular-nums" dir="ltr">
                      ≈ {formatSyp(buyerOfficeUsd, sypRate)} SYP
                    </div>
                  )}
                </div>
                <div className="p-3 rounded-md bg-surface border border-line">
                  <div className="text-subtle">{ar ? 'حصة مكتب البائع' : 'Seller Office Share'}</div>
                  <div className="font-mono text-base font-bold text-ink tabular-nums mt-0.5" dir="ltr">
                    {formatUsd(Math.round(sellerOfficeUsd))}
                  </div>
                  {showSyp && (
                    <div className="font-mono text-[10px] text-subtle tabular-nums" dir="ltr">
                      ≈ {formatSyp(sellerOfficeUsd, sypRate)} SYP
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* Syrian Legal Deed Verification Checklist */}
          <section className="lg:col-span-6 bg-surface border border-line rounded-xl p-5 sm:p-6 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-ink flex items-center gap-2">
                  <FileCheck2 className="w-5 h-5 text-brand shrink-0" />
                  {ar ? 'قائمة التحقق من الطابو والوثائق السورية' : 'Syrian Deed Verification Checklist'}
                </h2>
                <p className="text-xs text-muted mt-0.5">
                  {ar
                    ? 'اختر نوع السند للتحقق من المستندات الأساسية قبل دفع أي عربون.'
                    : 'Select the title deed type to walk through essential legal checks before any deposit.'}
                </p>
              </div>
              <div className="font-mono text-xs font-bold text-brand tabular-nums shrink-0">
                {deedProgressPct}%
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(DEED_LABELS) as DeedType[]).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => {
                    setDeedType(d);
                    setCheckedIds([]);
                  }}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
                    deedType === d
                      ? 'bg-brand text-on-brand border-brand'
                      : 'bg-canvas text-muted border-line hover:border-brand/40'
                  }`}
                >
                  {DEED_LABELS[d][lang]}
                </button>
              ))}
            </div>

            <div className="h-1.5 w-full rounded-full bg-surface-muted overflow-hidden">
              <div
                className="h-full bg-brand rounded-full transition-all duration-300"
                style={{ width: `${deedProgressPct}%` }}
              />
            </div>

            <div className="space-y-2.5">
              {deedItems.map((item) => {
                const checked = checkedIds.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toggleCheck(item.id)}
                    className={`w-full text-start p-3 rounded-lg border flex items-start gap-3 transition-colors cursor-pointer ${
                      checked
                        ? 'bg-brand-surface border-brand/30 text-on-brand-surface'
                        : 'bg-canvas border-line text-ink hover:border-brand/35'
                    }`}
                  >
                    {checked ? (
                      <CheckSquare className="w-4 h-4 text-brand shrink-0 mt-0.5" />
                    ) : (
                      <Square className="w-4 h-4 text-subtle shrink-0 mt-0.5" />
                    )}
                    <span className={`text-xs leading-relaxed ${checked ? 'line-through opacity-85' : ''}`}>
                      {ar ? item.labelAr : item.labelEn}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Off-Grid Readiness Legend */}
            <div className="p-3.5 rounded-lg bg-canvas border border-line flex items-start gap-2.5 text-xs text-muted leading-relaxed">
              <Sun className="w-4 h-4 text-brand shrink-0 mt-0.5" />
              <span>
                {ar
                  ? 'نصيحة السوق السوري: يظهر مؤشر «جاهزية الطاقة والمياه» تلقائياً داخل كل عقار بالاستناد إلى ميزات الطاقة الشمسية، الإنفرتر، خزان/بئر المياه، التدفئة، والكهرباء 3 فاز المسجلة فعلياً.'
                  : 'Syrian market tip: each listing drawer computes an automatic Off-Grid Readiness meter strictly from its recorded solar, inverter, water tank/well, heating, and 3-phase power features.'}
              </span>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
