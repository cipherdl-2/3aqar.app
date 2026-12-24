import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eye,
  Lock,
  MessageCircle,
  Plus,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  BuyerRequest,
  BuyerRequestStatus,
  BuyerRequestVisibility,
  DeedType,
  Language,
  Office,
  Property,
  PropertyCategory,
  PropertyFeatureKey,
  RegionItem,
  TransactionType,
} from '../types';
import {
  CATEGORY_LABELS,
  DEED_LABELS,
  FEATURE_BY_CATEGORY,
  FEATURE_LABELS,
  TRANSACTION_LABELS,
} from '../lib/i18n';
import { getRegionLabel, LAUNCH_TOWN_ID } from '../lib/regions';
import { formatSyp, formatUsd, openExternalSafe } from '../lib/utils';
import { buildDemandWhatsappUrl, matchListingsToDemand } from '../lib/marketTools';
import {
  createBuyerRequest,
  deleteBuyerRequest,
  SaveBuyerRequestInput,
  updateBuyerRequestStatus,
} from '../lib/store';
import { parseFirestoreErrorMessage } from '../lib/firebase';
import { MEDIA } from '../lib/media';

interface BuyerDemandsViewProps {
  lang: Language;
  office: Office;
  regions: RegionItem[];
  networkRequests: BuyerRequest[];
  myRequests: BuyerRequest[];
  allAccessibleListings: Property[];
  showSyp: boolean;
  sypRate: number;
  onSelectProperty: (property: Property) => void;
  onRefresh: () => Promise<void>;
  onNotify: (message: string) => void;
}

const STATUS_META: Record<BuyerRequestStatus, { ar: string; en: string; cls: string }> = {
  open: {
    ar: 'مفتوح',
    en: 'Open',
    cls: 'bg-brand-surface text-on-brand-surface border-brand/25',
  },
  matched: {
    ar: 'تم التوافق',
    en: 'Matched',
    cls: 'bg-whatsapp/15 text-whatsapp border-whatsapp/30',
  },
  closed: {
    ar: 'مغلق',
    en: 'Closed',
    cls: 'bg-surface-muted text-subtle border-line',
  },
};

export function BuyerDemandsView({
  lang,
  office,
  regions,
  networkRequests,
  myRequests,
  allAccessibleListings,
  showSyp,
  sypRate,
  onSelectProperty,
  onRefresh,
  onNotify,
}: BuyerDemandsViewProps) {
  const ar = lang === 'ar';
  const [tab, setTab] = useState<'all' | 'mine' | 'matched'>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [composerOpen, setComposerOpen] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Composer form state
  const [visibility, setVisibility] = useState<BuyerRequestVisibility>('network');
  const [category, setCategory] = useState<PropertyCategory>('residential');
  const [transactionType, setTransactionType] = useState<TransactionType>('sale');
  const [regionId, setRegionId] = useState<string>(office.townId || LAUNCH_TOWN_ID);
  const [zoneNotes, setZoneNotes] = useState('');
  const [minPriceUsd, setMinPriceUsd] = useState('30000');
  const [maxPriceUsd, setMaxPriceUsd] = useState('90000');
  const [minAreaSqm, setMinAreaSqm] = useState('100');
  const [minRooms, setMinRooms] = useState('3');
  const [preferredDeeds, setPreferredDeeds] = useState<DeedType[]>(['green_tabu']);
  const [requiredFeatures, setRequiredFeatures] = useState<PropertyFeatureKey[]>([]);
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const selectableTowns = regions.filter((r) => r.level === 'town' || r.id === 'damascus');

  const combinedRequests = useMemo(() => {
    const map = new Map<string, BuyerRequest>();
    for (const r of myRequests) map.set(r.id, r);
    for (const r of networkRequests) {
      if (!map.has(r.id)) map.set(r.id, r);
    }
    return Array.from(map.values());
  }, [myRequests, networkRequests]);

  const matchesByDemandId = useMemo(() => {
    const cache = new Map<string, ReturnType<typeof matchListingsToDemand>>();
    for (const req of combinedRequests) {
      cache.set(req.id, matchListingsToDemand(req, allAccessibleListings, lang));
    }
    return cache;
  }, [combinedRequests, allAccessibleListings, lang]);

  const visibleRequests = useMemo(() => {
    let base: BuyerRequest[];
    if (tab === 'mine') {
      base = myRequests;
    } else if (tab === 'matched') {
      base = combinedRequests.filter((r) => (matchesByDemandId.get(r.id)?.length || 0) > 0);
    } else {
      base = combinedRequests;
    }
    return base;
  }, [tab, myRequests, combinedRequests, matchesByDemandId]);

  const totalMatchedDemands = useMemo(
    () => combinedRequests.filter((r) => (matchesByDemandId.get(r.id)?.length || 0) > 0).length,
    [combinedRequests, matchesByDemandId],
  );

  const toggleDeed = (deed: DeedType) => {
    setPreferredDeeds((prev) =>
      prev.includes(deed) ? prev.filter((d) => d !== deed) : [...prev, deed].slice(0, 6),
    );
  };

  const toggleFeature = (feat: PropertyFeatureKey) => {
    setRequiredFeatures((prev) =>
      prev.includes(feat) ? prev.filter((f) => f !== feat) : [...prev, feat].slice(0, 12),
    );
  };

  const resetForm = () => {
    setVisibility('network');
    setCategory('residential');
    setTransactionType('sale');
    setRegionId(office.townId || LAUNCH_TOWN_ID);
    setZoneNotes('');
    setMinPriceUsd('30000');
    setMaxPriceUsd('90000');
    setMinAreaSqm('100');
    setMinRooms('3');
    setPreferredDeeds(['green_tabu']);
    setRequiredFeatures([]);
    setNotes('');
    setFormError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const minP = Number(minPriceUsd);
    const maxP = Number(maxPriceUsd);
    const minA = Number(minAreaSqm);
    const minR = minRooms.trim() ? Number(minRooms) : undefined;

    if (!Number.isFinite(minP) || minP < 0 || !Number.isFinite(maxP) || maxP <= 0) {
      setFormError(ar ? 'يرجى إدخال ميزانية صحيحة بالدولار.' : 'Enter a valid USD budget range.');
      return;
    }
    if (maxP < minP) {
      setFormError(
        ar ? 'الحد الأعلى للميزانية يجب أن يكون أكبر أو مساوياً للحد الأدنى.' : 'Max budget must be >= min budget.',
      );
      return;
    }
    if (!Number.isFinite(minA) || minA < 0) {
      setFormError(ar ? 'المساحة المطلوبة غير صالحة.' : 'Enter a valid minimum area.');
      return;
    }

    const input: SaveBuyerRequestInput = {
      visibility,
      status: 'open',
      category,
      transactionType,
      regionId,
      zoneNotes,
      minPriceUsd: minP,
      maxPriceUsd: maxP,
      minAreaSqm: minA,
      minRooms: category === 'residential' && minR && Number.isFinite(minR) ? minR : undefined,
      preferredDeeds,
      requiredFeatures,
      notes,
    };

    setSaving(true);
    try {
      const created = await createBuyerRequest(office, input);
      onNotify(
        ar
          ? `تم نشر طلب المشتري (${created.refCode}) وتفعيل المطابقة التلقائية.`
          : `Buyer demand (${created.refCode}) posted with live auto-matching.`,
      );
      setComposerOpen(false);
      resetForm();
      await onRefresh();
      setExpandedId(created.id);
    } catch (err) {
      setFormError(parseFirestoreErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (id: string, status: BuyerRequestStatus) => {
    setBusyId(id);
    try {
      await updateBuyerRequestStatus(id, status);
      onNotify(ar ? 'تم تحديث حالة الطلب.' : 'Request status updated.');
      await onRefresh();
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string) => {
    setBusyId(id);
    try {
      await deleteBuyerRequest(id);
      setConfirmDeleteId(null);
      if (expandedId === id) setExpandedId(null);
      onNotify(ar ? 'تم حذف طلب المشتري.' : 'Buyer demand deleted.');
      await onRefresh();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6 animate-view-in">
      {/* Header Banner */}
      <section className="bg-surface border border-line rounded-xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand">
            <Sparkles className="w-4 h-4" />
            <span>{ar ? 'مطابقة فورية بالذكاء الإحصائي مع عروض الشبكة' : 'Live Auto-Matching Against Network Stock'}</span>
          </div>
          <h2 className="text-xl font-bold text-ink">
            {ar ? 'لوحة طلبات المشترين والمستأجرين' : 'Buyer & Tenant Demand Board'}
          </h2>
          <p className="text-xs sm:text-sm text-muted leading-relaxed">
            {ar
              ? 'سجّل طلبات زبائنك (عام للشبكة أو خاص بمكتبك) ليقارنها النظام تلقائياً بكل عقار متاح حسب المنطقة، الميزانية، المساحة، الطابو، والخدمات.'
              : 'Post buyer or tenant criteria (network-shared or office-private) and instantly score matching listings by zone, budget, area, deed, and utilities.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setComposerOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-brand hover:bg-brand-hover text-on-brand text-xs sm:text-sm font-bold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          {ar ? 'إضافة طلب مشتري' : 'Post Buyer Demand'}
        </button>
      </section>

      {/* KPI Row */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-surface border border-line rounded-lg px-4 py-3.5">
          <div className="text-xs text-subtle">{ar ? 'إجمالي الطلبات' : 'Total Demands'}</div>
          <div className="font-mono text-2xl font-bold text-ink tabular-nums mt-0.5">{combinedRequests.length}</div>
        </div>
        <div className="bg-surface border border-line rounded-lg px-4 py-3.5">
          <div className="text-xs text-subtle">{ar ? 'طلبات بمطابقات فورية' : 'With Live Matches'}</div>
          <div className="font-mono text-2xl font-bold text-brand tabular-nums mt-0.5">{totalMatchedDemands}</div>
        </div>
        <div className="bg-surface border border-line rounded-lg px-4 py-3.5">
          <div className="text-xs text-subtle">{ar ? 'طلبات مكتبي' : 'My Office Demands'}</div>
          <div className="font-mono text-2xl font-bold text-ink tabular-nums mt-0.5">{myRequests.length}</div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-1 p-1 bg-surface border border-line rounded-lg w-fit">
        {(
          [
            { id: 'all', ar: 'كل الطلبات المتاحة', en: 'All Accessible', count: combinedRequests.length },
            { id: 'matched', ar: 'لها مطابقات فورية', en: 'Auto-Matched', count: totalMatchedDemands },
            { id: 'mine', ar: 'طلبات مكتبي', en: 'My Demands', count: myRequests.length },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3.5 py-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap inline-flex items-center gap-2 cursor-pointer ${
              tab === t.id
                ? 'bg-brand text-on-brand'
                : 'text-muted hover:text-ink hover:bg-surface-muted'
            }`}
          >
            <span>{ar ? t.ar : t.en}</span>
            <span className={`font-mono text-[11px] tabular-nums ${tab === t.id ? 'opacity-90' : 'text-subtle'}`}>
              {t.count}
            </span>
          </button>
        ))}
      </div>

      {/* Demand Cards */}
      {visibleRequests.length === 0 ? (
        <div className="bg-surface border border-line rounded-xl p-10 text-center space-y-4">
          <img
            src={MEDIA.emptyCourtyard}
            alt={ar ? 'لا توجد طلبات مسجلة' : 'No buyer demands yet'}
            referrerPolicy="no-referrer"
            className="w-52 h-32 object-cover rounded-lg border border-line mx-auto opacity-85"
          />
          <div className="space-y-1">
            <h3 className="text-base font-bold text-ink">
              {tab === 'matched'
                ? ar
                  ? 'لا توجد طلبات مطابقة للعروض الحالية بعد'
                  : 'No demands currently match live listings'
                : ar
                  ? 'لا توجد طلبات مشترين مسجلة بعد'
                  : 'No buyer demands posted yet'}
            </h3>
            <p className="text-xs sm:text-sm text-subtle max-w-md mx-auto">
              {ar
                ? 'أضف أول طلب لزبونك ليقوم النظام بالبحث التلقائي في عروض الشبكة وترتيب أفضل النتائج حسب نسبة التوافق.'
                : 'Post your first client brief to let the network automatically rank the best matching listings.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setComposerOpen(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-brand hover:bg-brand-hover text-on-brand text-xs sm:text-sm font-bold rounded-md cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {ar ? 'إضافة طلب مشتري الآن' : 'Post First Demand'}
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {visibleRequests.map((req) => {
            const isOwn = req.ownerUid === office.ownerUid;
            const matches = matchesByDemandId.get(req.id) || [];
            const topScore = matches[0]?.score ?? 0;
            const isExpanded = expandedId === req.id;
            const regionName = getRegionLabel(regions, req.regionId, lang);
            const statusMeta = STATUS_META[req.status];

            return (
              <article
                key={req.id}
                className="bg-surface border border-line rounded-xl overflow-hidden transition-colors hover:border-brand/40"
              >
                <div className="p-5 flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-2 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono font-semibold text-ink tabular-nums" dir="ltr">
                        {req.refCode}
                      </span>
                      <span className={`px-2 py-0.5 rounded border text-[11px] font-semibold ${statusMeta.cls}`}>
                        {ar ? statusMeta.ar : statusMeta.en}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] text-subtle">
                        {req.visibility === 'private' ? (
                          <>
                            <Lock className="w-3 h-3 text-lock" />
                            {ar ? 'خاص بمكتبك' : 'Private'}
                          </>
                        ) : (
                          <>
                            <Users className="w-3 h-3 text-brand" />
                            {ar ? 'مشترك في الشبكة' : 'Network'}
                          </>
                        )}
                      </span>
                      <span className="text-subtle">·</span>
                      <span className="text-muted font-medium">
                        {CATEGORY_LABELS[req.category][lang]} · {TRANSACTION_LABELS[req.transactionType][lang]}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                      <div className="text-base font-bold text-ink">
                        {regionName}
                        {req.zoneNotes ? ` — ${req.zoneNotes}` : ''}
                      </div>
                      <div className="font-mono text-sm font-bold text-brand tabular-nums" dir="ltr">
                        {formatUsd(req.minPriceUsd)} – {formatUsd(req.maxPriceUsd)}
                      </div>
                      {showSyp && (
                        <div className="font-mono text-[11px] text-subtle tabular-nums" dir="ltr">
                          ≈ {formatSyp(req.maxPriceUsd, sypRate)} SYP
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
                      {req.minAreaSqm > 0 && (
                        <span className="tabular-nums">
                          {ar ? `مساحة ≥ ${req.minAreaSqm} م²` : `Area ≥ ${req.minAreaSqm} m²`}
                        </span>
                      )}
                      {typeof req.minRooms === 'number' && req.minRooms > 0 && (
                        <span className="tabular-nums">
                          {ar ? `${req.minRooms}+ غرف` : `${req.minRooms}+ rooms`}
                        </span>
                      )}
                      {req.preferredDeeds.length > 0 && (
                        <span>
                          {req.preferredDeeds.map((d) => DEED_LABELS[d][lang]).join(' · ')}
                        </span>
                      )}
                    </div>

                    {req.requiredFeatures.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                        {req.requiredFeatures.map((f) => (
                          <span
                            key={f}
                            className="px-2 py-0.5 text-[11px] rounded bg-surface-muted border border-line text-muted"
                          >
                            {FEATURE_LABELS[f]?.[lang] || f}
                          </span>
                        ))}
                      </div>
                    )}

                    {req.notes && (
                      <p className="text-xs text-muted leading-relaxed pt-1">{req.notes}</p>
                    )}

                    <div className="text-[11px] text-subtle pt-1 flex flex-wrap items-center gap-2">
                      <span>{isOwn ? (ar ? 'مكتبك' : 'Your office') : req.ownerOfficeName}</span>
                      <span>·</span>
                      <span className="font-mono" dir="ltr">{req.ownerHandle}</span>
                    </div>
                  </div>

                  {/* Match Score + Actions */}
                  <div className="flex flex-col items-end gap-2.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : req.id)}
                      className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                        matches.length > 0
                          ? 'bg-brand-surface border-brand/30 text-on-brand-surface hover:bg-brand/15'
                          : 'bg-surface-muted border-line text-subtle'
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5 text-brand" />
                      <span className="tabular-nums">
                        {matches.length > 0
                          ? ar
                            ? `${matches.length} مطابقة (أعلى ${topScore}%)`
                            : `${matches.length} match${matches.length > 1 ? 'es' : ''} (${topScore}%)`
                          : ar
                            ? '0 مطابقات حالياً'
                            : '0 matches'}
                      </span>
                      {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>

                    <div className="flex flex-wrap items-center justify-end gap-2">
                      {!isOwn ? (
                        <button
                          type="button"
                          onClick={() =>
                            openExternalSafe(buildDemandWhatsappUrl(req, office, lang, regions))
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-whatsapp hover:bg-whatsapp-hover text-on-whatsapp text-xs font-semibold cursor-pointer whitespace-nowrap"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          {ar ? 'مراسلة المكتب' : 'WhatsApp Office'}
                        </button>
                      ) : (
                        <>
                          <select
                            disabled={busyId === req.id}
                            value={req.status}
                            onChange={(e) =>
                              void handleStatusChange(req.id, e.target.value as BuyerRequestStatus)
                            }
                            className="px-2.5 py-1.5 text-xs bg-canvas border border-line rounded-md focus:border-brand focus:outline-none cursor-pointer"
                          >
                            <option value="open">{ar ? 'مفتوح' : 'Open'}</option>
                            <option value="matched">{ar ? 'تم التوافق' : 'Matched'}</option>
                            <option value="closed">{ar ? 'مغلق' : 'Closed'}</option>
                          </select>
                          {confirmDeleteId === req.id ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={busyId === req.id}
                                onClick={() => void handleDelete(req.id)}
                                className="px-2.5 py-1.5 rounded bg-danger text-on-danger text-[11px] font-semibold cursor-pointer"
                              >
                                {ar ? 'تأكيد' : 'Confirm'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-2 py-1.5 text-[11px] text-subtle hover:text-ink cursor-pointer"
                              >
                                {ar ? 'إلغاء' : 'Cancel'}
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(req.id)}
                              className="p-1.5 rounded-md border border-line text-subtle hover:text-danger hover:border-danger/40 cursor-pointer"
                              aria-label={ar ? 'حذف الطلب' : 'Delete demand'}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Expandable Auto-Match Drawer */}
                {isExpanded && (
                  <div className="border-t border-line bg-canvas/70 p-5 space-y-3 animate-view-in">
                    <div className="text-xs font-bold text-ink flex items-center justify-between gap-2">
                      <span>
                        {ar
                          ? 'العقارات المطابقة تلقائياً في السوق'
                          : 'Auto-Matched Network Listings'}
                      </span>
                      <span className="text-[11px] font-normal text-subtle">
                        {ar ? 'مرتبة حسب نسبة التوافق' : 'Sorted by compatibility score'}
                      </span>
                    </div>

                    {matches.length === 0 ? (
                      <p className="text-xs text-subtle py-2">
                        {ar
                          ? 'لا توجد حالياً عروض مفتوحة في نفس الفئة ونوع الصفقة تطابق 45% أو أكثر من هذا الطلب.'
                          : 'No active listings in this category and deal type currently score 45% or higher.'}
                      </p>
                    ) : (
                      <div className="grid md:grid-cols-2 gap-3">
                        {matches.map((m) => (
                          <div
                            key={m.property.id}
                            className="bg-surface border border-line rounded-lg p-3.5 flex flex-col gap-2.5"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <div className="font-mono text-[11px] text-subtle" dir="ltr">
                                  {m.property.refCode} · {m.property.ownerOfficeName}
                                </div>
                                <div className="text-sm font-bold text-ink truncate mt-0.5">
                                  {m.property.title}
                                </div>
                                <div className="font-mono text-xs font-bold text-brand tabular-nums mt-0.5" dir="ltr">
                                  {formatUsd(m.property.priceUsd)} · {m.property.areaSqm} m²
                                </div>
                              </div>
                              <div className="shrink-0 text-center px-2.5 py-1.5 rounded-md bg-brand-surface border border-brand/25">
                                <div className="font-mono text-sm font-bold text-on-brand-surface tabular-nums">
                                  {m.score}%
                                </div>
                                <div className="text-[9px] text-on-brand-surface/80">
                                  {ar ? 'توافق' : 'match'}
                                </div>
                              </div>
                            </div>

                            {/* Score Bar */}
                            <div className="h-1.5 w-full rounded-full bg-surface-muted overflow-hidden">
                              <div
                                className="h-full bg-brand rounded-full transition-all duration-300"
                                style={{ width: `${m.score}%` }}
                              />
                            </div>

                            <div className="flex flex-wrap gap-1 text-[10px]">
                              {m.matchedCriteria.slice(0, 4).map((c) => (
                                <span
                                  key={c}
                                  className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-whatsapp/10 text-whatsapp"
                                >
                                  <CheckCircle2 className="w-2.5 h-2.5" />
                                  {c}
                                </span>
                              ))}
                              {m.missingCriteria.slice(0, 2).map((c) => (
                                <span
                                  key={c}
                                  className="px-1.5 py-0.5 rounded bg-surface-muted text-subtle"
                                >
                                  {c}
                                </span>
                              ))}
                            </div>

                            <button
                              type="button"
                              onClick={() => onSelectProperty(m.property)}
                              className="mt-auto inline-flex items-center justify-center gap-1.5 h-8 rounded-md bg-surface-muted hover:bg-brand hover:text-on-brand border border-line text-xs font-semibold text-ink transition-colors cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              {ar ? 'عرض تفاصيل العقار والتواصل' : 'Inspect Listing & Contact'}
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* New Buyer Demand Modal */}
      {composerOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-[2px] animate-backdrop-in"
          role="dialog"
          aria-modal="true"
        >
          <div className="absolute inset-0" onClick={() => setComposerOpen(false)} aria-hidden="true" />
          <form
            onSubmit={handleSubmit}
            className="relative z-10 w-full max-w-2xl bg-surface border border-line rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-modal-in"
          >
            <div className="px-6 py-4 border-b border-line flex items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-bold text-ink">
                  {ar ? 'تسجيل طلب مشتري / مستأجر جديد' : 'Post New Buyer / Tenant Demand'}
                </h3>
                <p className="text-xs text-subtle">
                  {ar ? 'سيُطابق الطلب تلقائياً مع العروض الحالية والمستقبلية.' : 'Automatically matched against active listings.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                className="w-8 h-8 rounded-md border border-line hover:bg-surface-muted flex items-center justify-center text-muted cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-5 overflow-y-auto">
              {formError && (
                <div className="p-3 rounded-md bg-danger-surface border border-danger/30 text-xs text-on-danger-surface">
                  {formError}
                </div>
              )}

              {/* Visibility */}
              <div className="grid grid-cols-2 gap-3">
                {(
                  [
                    {
                      id: 'network',
                      ar: 'مشاركة مع الشبكة',
                      en: 'Share with Network',
                      subAr: 'يمكن للمكاتب الشريكة عرض الطلب واقتراح عروضها',
                      subEn: 'Partner offices can pitch matching stock via WhatsApp',
                      icon: Users,
                    },
                    {
                      id: 'private',
                      ar: 'طلب خاص بمكتبي',
                      en: 'Private to My Office',
                      subAr: 'مرئي لك فقط للمطابقة الداخلية مع السوق',
                      subEn: 'Visible only to your office for silent matching',
                      icon: Lock,
                    },
                  ] as const
                ).map((opt) => {
                  const Icon = opt.icon;
                  const active = visibility === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setVisibility(opt.id)}
                      className={`text-start p-3 rounded-lg border transition-colors cursor-pointer ${
                        active
                          ? 'bg-brand-surface border-brand/40 text-on-brand-surface'
                          : 'bg-canvas border-line text-muted hover:border-brand/30'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 text-xs font-bold">
                        <Icon className="w-3.5 h-3.5 shrink-0" />
                        <span>{ar ? opt.ar : opt.en}</span>
                      </div>
                      <p className="text-[11px] opacity-80 mt-1 leading-snug">
                        {ar ? opt.subAr : opt.subEn}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-ink mb-1">
                    {ar ? 'الفئة' : 'Category'}
                  </label>
                  <select
                    value={category}
                    onChange={(e) => {
                      const next = e.target.value as PropertyCategory;
                      setCategory(next);
                      setRequiredFeatures([]);
                    }}
                    className="w-full px-3 py-2 text-xs bg-canvas border border-line rounded-md focus:border-brand focus:outline-none"
                  >
                    {(Object.keys(CATEGORY_LABELS) as PropertyCategory[]).map((c) => (
                      <option key={c} value={c}>{CATEGORY_LABELS[c][lang]}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-ink mb-1">
                    {ar ? 'نوع الصفقة' : 'Deal Type'}
                  </label>
                  <select
                    value={transactionType}
                    onChange={(e) => setTransactionType(e.target.value as TransactionType)}
                    className="w-full px-3 py-2 text-xs bg-canvas border border-line rounded-md focus:border-brand focus:outline-none"
                  >
                    <option value="sale">{TRANSACTION_LABELS.sale[lang]}</option>
                    <option value="lease">{TRANSACTION_LABELS.lease[lang]}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-ink mb-1">
                    {ar ? 'المنطقة المطلوبة' : 'Target Zone'}
                  </label>
                  <select
                    value={regionId}
                    onChange={(e) => setRegionId(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-canvas border border-line rounded-md focus:border-brand focus:outline-none"
                  >
                    {selectableTowns.map((r) => (
                      <option key={r.id} value={r.id}>{ar ? r.nameAr : r.nameEn}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-medium text-ink mb-1">
                    {ar ? 'أقل ميزانية $' : 'Min USD'}
                  </label>
                  <input
                    type="number"
                    min={0}
                    dir="ltr"
                    value={minPriceUsd}
                    onChange={(e) => setMinPriceUsd(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono bg-canvas border border-line rounded-md focus:border-brand focus:outline-none text-start"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-ink mb-1">
                    {ar ? 'أعلى ميزانية $' : 'Max USD'}
                  </label>
                  <input
                    type="number"
                    min={1}
                    dir="ltr"
                    value={maxPriceUsd}
                    onChange={(e) => setMaxPriceUsd(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono bg-canvas border border-line rounded-md focus:border-brand focus:outline-none text-start"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-ink mb-1">
                    {ar ? 'أقل مساحة م²' : 'Min Area m²'}
                  </label>
                  <input
                    type="number"
                    min={0}
                    dir="ltr"
                    value={minAreaSqm}
                    onChange={(e) => setMinAreaSqm(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono bg-canvas border border-line rounded-md focus:border-brand focus:outline-none text-start"
                  />
                </div>
                {category === 'residential' && (
                  <div>
                    <label className="block text-xs font-medium text-ink mb-1">
                      {ar ? 'أقل عدد غرف' : 'Min Rooms'}
                    </label>
                    <input
                      type="number"
                      min={0}
                      dir="ltr"
                      value={minRooms}
                      onChange={(e) => setMinRooms(e.target.value)}
                      className="w-full px-3 py-2 text-xs font-mono bg-canvas border border-line rounded-md focus:border-brand focus:outline-none text-start"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-ink mb-1">
                  {ar ? 'الحي / تفاصيل الموقع المفضل (اختياري)' : 'Preferred Sub-zone / Landmark'}
                </label>
                <input
                  value={zoneNotes}
                  onChange={(e) => setZoneNotes(e.target.value)}
                  maxLength={160}
                  placeholder={ar ? 'مثال: قرب الشارع الرئيسي أو ساحة عربين' : 'e.g. Near main avenue or Arbin square'}
                  className="w-full px-3 py-2 text-xs bg-canvas border border-line rounded-md focus:border-brand focus:outline-none"
                />
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-medium text-ink">
                  {ar ? 'نوع الملكية / الطابو المقبول' : 'Accepted Deed Types'}
                </label>
                <div className="flex flex-wrap gap-2">
                  {(Object.keys(DEED_LABELS) as DeedType[]).map((d) => {
                    const active = preferredDeeds.includes(d);
                    return (
                      <button
                        key={d}
                        type="button"
                        onClick={() => toggleDeed(d)}
                        className={`px-2.5 py-1.5 rounded-md text-xs border transition-colors cursor-pointer ${
                          active
                            ? 'bg-brand-surface border-brand/40 text-on-brand-surface font-semibold'
                            : 'bg-canvas border-line text-muted hover:border-brand/30'
                        }`}
                      >
                        {DEED_LABELS[d][lang]}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-medium text-ink">
                  {ar ? 'الخدمات والمزايا الأساسية المطلوبة' : 'Required Utilities & Features'}
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {FEATURE_BY_CATEGORY[category].map((f) => {
                    const active = requiredFeatures.includes(f);
                    return (
                      <button
                        key={f}
                        type="button"
                        onClick={() => toggleFeature(f)}
                        className={`px-2.5 py-1 rounded text-[11px] border transition-colors cursor-pointer ${
                          active
                            ? 'bg-brand-surface border-brand/40 text-on-brand-surface font-semibold'
                            : 'bg-canvas border-line text-muted hover:border-brand/30'
                        }`}
                      >
                        {FEATURE_LABELS[f][lang]}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-ink mb-1">
                  {ar ? 'ملاحظات إضافية (دفع نقدي، طابق، جاهزية...)' : 'Extra Notes (payment terms, floor, etc.)'}
                </label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  maxLength={1000}
                  placeholder={ar ? 'مثال: مشتري جاد جاهز نقداً، يفضل طابق أول أو ثاني مع طاقة شمسية...' : 'e.g. Serious cash buyer, prefers floor 1-2 with solar backup...'}
                  className="w-full px-3 py-2 text-xs bg-canvas border border-line rounded-md focus:border-brand focus:outline-none resize-none"
                />
              </div>
            </div>

            <div className="px-6 py-4 border-t border-line bg-surface-muted/40 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                className="px-4 py-2 text-xs font-medium text-muted hover:text-ink cursor-pointer"
              >
                {ar ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-md bg-brand hover:bg-brand-hover disabled:opacity-50 text-on-brand text-xs font-bold cursor-pointer"
              >
                {saving ? (ar ? 'جارٍ الحفظ...' : 'Saving...') : ar ? 'نشر الطلب وتفعيل المطابقة' : 'Post & Auto-Match'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
