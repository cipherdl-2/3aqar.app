import { FormEvent, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  Headphones,
  Loader2,
  Mail,
  MessageCircle,
  Send,
  X,
  AlertCircle,
  History,
} from 'lucide-react';
import {
  ContactAdminContext,
  Language,
  Office,
  PlanDefinition,
  PlanTier,
  PlatformSettings,
  RegionItem,
  SupportRequest,
  SupportRequestType,
} from '../types';
import {
  REQUEST_STATUS_LABELS,
  REQUEST_TYPE_LABELS,
} from '../lib/i18n';
import { getRegionLabel } from '../lib/regions';
import { createSupportRequest } from '../lib/store';
import { buildAdminWhatsappUrl, formatDateShort, openExternalSafe } from '../lib/utils';
import { MEDIA } from '../lib/media';

interface ContactAdminModalProps {
  open: boolean;
  onClose: () => void;
  lang: Language;
  office: Office;
  plans: PlanDefinition[];
  regions: RegionItem[];
  settings: PlatformSettings | null;
  context: ContactAdminContext | null;
  requests: SupportRequest[];
  loadingRequests: boolean;
  onRequestCreated: (req: SupportRequest) => void;
  onRefreshRequests: () => Promise<void>;
}

const REQUEST_TYPES: SupportRequestType[] = [
  'plan_upgrade',
  'region_unlock',
  'duplicate_report',
  'support',
];

export function ContactAdminModal({
  open,
  onClose,
  lang,
  office,
  plans,
  regions,
  settings,
  context,
  requests,
  loadingRequests,
  onRequestCreated,
  onRefreshRequests,
}: ContactAdminModalProps) {
  const isAr = lang === 'ar';
  const [tab, setTab] = useState<'new' | 'history'>('new');
  const [type, setType] = useState<SupportRequestType>('support');
  const [targetTier, setTargetTier] = useState<PlanTier>('pro');
  const [targetRegionId, setTargetRegionId] = useState<string>('harasta');
  const [propertyId, setPropertyId] = useState<string>('');
  const [duplicatePropertyId, setDuplicatePropertyId] = useState<string>('');
  const [message, setMessage] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    setSubmitted(false);
    setTab(context?.initialTab || 'new');
    const nextType = context?.type || 'support';
    setType(nextType);
    setTargetTier(context?.targetTier || 'pro');
    setTargetRegionId(
      context?.targetRegionId ||
        regions.find((r) => r.isLocked)?.id ||
        regions[0]?.id ||
        'harasta',
    );
    setPropertyId(context?.propertyId || '');
    setDuplicatePropertyId(context?.duplicatePropertyId || '');

    if (context?.prefillMessage) {
      setMessage(context.prefillMessage);
    } else if (nextType === 'plan_upgrade' && context?.targetTier) {
      const plan = plans.find((p) => p.id === context.targetTier);
      const planName = plan ? (isAr ? plan.nameAr : plan.nameEn) : context.targetTier;
      setMessage(
        isAr
          ? `نرغب في ترقية باقة مكتبنا إلى باقة ${planName} وتوسيع حد العقارات الظاهرة في السوق.`
          : `We would like to upgrade our office plan to ${planName} and expand our visible Market Feed quota.`,
      );
    } else if (nextType === 'region_unlock' && context?.targetRegionId) {
      const rName = getRegionLabel(regions, context.targetRegionId, lang);
      setMessage(
        isAr
          ? `نرغب في تفعيل منطقة (${rName}) ضمن اشتراك مكتبنا.`
          : `We would like to request access to (${rName}) for our office subscription.`,
      );
    } else if (nextType === 'duplicate_report' && context?.propertyRefCode) {
      setMessage(
        isAr
          ? `نود الإبلاغ عن احتمال تكرار العقار (${context.propertyRefCode}${context.propertyTitle ? ` — ${context.propertyTitle}` : ''}) مع عرض مكتب آخر.`
          : `Reporting a potential duplicate listing for (${context.propertyRefCode}${context.propertyTitle ? ` — ${context.propertyTitle}` : ''}) published by another office.`,
      );
    } else {
      setMessage('');
    }
  }, [open, context, isAr, lang, plans, regions]);

  if (!open) return null;

  const adminWhatsapp = settings?.adminWhatsapp?.trim() || '';
  const supportEmail = settings?.supportEmail?.trim() || '';
  const supportHours = isAr ? settings?.supportHoursAr : settings?.supportHoursEn;
  const currentTypeLabel = REQUEST_TYPE_LABELS[type][lang];

  const handleOpenWhatsapp = () => {
    if (!adminWhatsapp) return;
    const extraLines: string[] = [];
    if (type === 'plan_upgrade') extraLines.push(`${isAr ? 'الباقة المطلوبة' : 'Target plan'}: ${targetTier}`);
    if (type === 'region_unlock') extraLines.push(`${isAr ? 'المنطقة' : 'Region'}: ${getRegionLabel(regions, targetRegionId, lang)}`);
    if (type === 'duplicate_report' && (context?.propertyRefCode || propertyId)) {
      extraLines.push(`${isAr ? 'رمز العقار' : 'Property'}: ${context?.propertyRefCode || propertyId}`);
    }
    if (type === 'duplicate_report' && duplicatePropertyId.trim()) {
      extraLines.push(`${isAr ? 'العقار المكرر' : 'Duplicate ref'}: ${duplicatePropertyId.trim()}`);
    }
    const body = [...extraLines, message.trim()].filter(Boolean).join('\n');
    const url = buildAdminWhatsappUrl(adminWhatsapp, office, currentTypeLabel, body, lang);
    if (url) openExternalSafe(url);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (message.trim().length < 5) {
      setError(
        isAr
          ? 'يرجى كتابة تفاصيل الطلب (5 أحرف على الأقل).'
          : 'Please describe your request (at least 5 characters).',
      );
      return;
    }

    setSubmitting(true);
    try {
      const created = await createSupportRequest(office, {
        type,
        targetTier: type === 'plan_upgrade' ? targetTier : undefined,
        targetRegionId: type === 'region_unlock' ? targetRegionId : undefined,
        propertyId:
          type === 'duplicate_report' || context?.propertyId
            ? propertyId.trim() || undefined
            : undefined,
        duplicatePropertyId:
          type === 'duplicate_report' ? duplicatePropertyId.trim() || undefined : undefined,
        message: message.trim(),
      });
      onRequestCreated(created);
      setSubmitted(true);
      setMessage('');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isAr
            ? 'تعذّر إرسال الطلب، يرجى المحاولة لاحقاً.'
            : 'Could not submit request. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const statusTone = (status: SupportRequest['status']) => {
    if (status === 'resolved') return 'bg-brand-surface text-on-brand-surface border-brand/20';
    if (status === 'in_review') return 'bg-lock-surface text-on-lock-surface border-lock/20';
    if (status === 'rejected') return 'bg-danger-surface text-on-danger-surface border-danger/20';
    return 'bg-surface-muted text-muted border-line';
  };

  const lockedRegions = regions.filter((r) => r.level !== 'governorate');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-[2px] animate-backdrop-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="contact-admin-title"
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] bg-surface border border-line rounded-xl shadow-xl flex flex-col overflow-hidden animate-modal-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-line bg-surface shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-brand-surface text-brand flex items-center justify-center shrink-0">
              <Headphones className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 id="contact-admin-title" className="text-base font-bold text-ink truncate">
                {isAr ? 'التواصل مع إدارة عقاري عندك' : 'Contact 3aqar.app Admin'}
              </h2>
              <p className="text-xs text-muted truncate">
                {supportHours
                  ? supportHours
                  : isAr
                    ? 'ترقية الباقات، فتح المناطق، بلاغات التكرار والدعم الفني'
                    : 'Plan upgrades, region unlocks, duplicate reports & support'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg border border-line text-muted hover:text-ink hover:bg-surface-muted flex items-center justify-center shrink-0 transition-colors cursor-pointer"
            aria-label={isAr ? 'إغلاق' : 'Close'}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Direct WhatsApp Quick Banner */}
        <div className="px-6 py-3 bg-surface-muted border-b border-line flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 text-xs text-muted min-w-0">
            <MessageCircle className="w-4 h-4 text-whatsapp shrink-0" />
            {adminWhatsapp ? (
              <span className="truncate">
                {isAr ? 'تواصل مباشر مع الإدارة عبر واتساب:' : 'Direct Admin WhatsApp:'}{' '}
                <span className="font-mono text-ink font-medium" dir="ltr">
                  {adminWhatsapp}
                </span>
              </span>
            ) : (
              <span>
                {isAr
                  ? 'أرسل طلبك عبر النموذج بالأسفل وسيتواصل معك فريق الإدارة.'
                  : 'Submit your request below and our admin team will follow up.'}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {supportEmail && (
              <button
                type="button"
                onClick={() => openExternalSafe(`mailto:${supportEmail}`)}
                className="h-8 px-2.5 rounded-lg border border-line bg-surface hover:bg-surface-muted text-xs font-medium text-ink inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Mail className="w-3.5 h-3.5 text-muted" />
                <span className="hidden sm:inline font-mono" dir="ltr">{supportEmail}</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleOpenWhatsapp}
              disabled={!adminWhatsapp}
              className="h-8 px-3 rounded-lg bg-whatsapp hover:bg-whatsapp-hover disabled:opacity-45 disabled:cursor-not-allowed text-on-whatsapp text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              title={
                adminWhatsapp
                  ? isAr ? 'فتح محادثة واتساب مع الإدارة' : 'Open WhatsApp chat with Admin'
                  : isAr ? 'لم يتم ضبط رقم واتساب الإدارة بعد' : 'Admin WhatsApp not configured yet'
              }
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>{isAr ? 'واتساب الإدارة' : 'WhatsApp Admin'}</span>
              <ExternalLink className="w-3 h-3 opacity-80" />
            </button>
          </div>
        </div>

        {/* Segmented Tabs */}
        <div className="px-6 pt-3 pb-0 border-b border-line flex items-center justify-between gap-3 shrink-0 bg-surface">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => {
                setTab('new');
                setSubmitted(false);
              }}
              className={`pb-3 text-xs font-semibold border-b-2 transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap ${
                tab === 'new'
                  ? 'border-brand text-brand'
                  : 'border-transparent text-muted hover:text-ink'
              }`}
            >
              <Send className="w-3.5 h-3.5" />
              {isAr ? 'طلب جديد' : 'New Request'}
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('history');
                void onRefreshRequests();
              }}
              className={`pb-3 text-xs font-semibold border-b-2 transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap ${
                tab === 'history'
                  ? 'border-brand text-brand'
                  : 'border-transparent text-muted hover:text-ink'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              {isAr ? 'طلباتي السابقة' : 'My Requests'}
              {requests.length > 0 && (
                <span className="font-mono tabular-nums px-1.5 py-0.5 rounded bg-surface-muted text-muted text-[10px]">
                  {requests.length}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {tab === 'new' ? (
            submitted ? (
              <div className="py-8 flex flex-col items-center text-center animate-view-in">
                <div className="w-12 h-12 rounded-full bg-brand-surface text-brand flex items-center justify-center mb-3">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-ink mb-1">
                  {isAr ? 'تم استلام طلبك بنجاح' : 'Your request has been sent'}
                </h3>
                <p className="text-sm text-muted max-w-md mb-5">
                  {isAr
                    ? 'يمكنك متابعة حالة الطلب ورد الإدارة في تبويب «طلباتي السابقة».'
                    : 'You can track request status and admin replies in the My Requests tab.'}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setTab('history')}
                    className="h-9 px-4 rounded-lg bg-brand hover:bg-brand-hover text-on-brand text-xs font-semibold transition-colors cursor-pointer"
                  >
                    {isAr ? 'عرض طلباتي' : 'View My Requests'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSubmitted(false)}
                    className="h-9 px-4 rounded-lg border border-line bg-surface hover:bg-surface-muted text-ink text-xs font-semibold transition-colors cursor-pointer"
                  >
                    {isAr ? 'إرسال طلب آخر' : 'Send Another Request'}
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Request type selector */}
                <div>
                  <label className="block text-xs font-semibold text-ink mb-2">
                    {isAr ? 'نوع الطلب' : 'Request Type'}
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {REQUEST_TYPES.map((rt) => (
                      <button
                        key={rt}
                        type="button"
                        onClick={() => setType(rt)}
                        className={`h-9 px-2.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap truncate ${
                          type === rt
                            ? 'bg-brand-surface border-brand text-on-brand-surface font-semibold'
                            : 'bg-surface border-line text-muted hover:text-ink hover:bg-surface-muted'
                        }`}
                      >
                        {REQUEST_TYPE_LABELS[rt][lang]}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Conditional contextual fields */}
                {type === 'plan_upgrade' && (
                  <div>
                    <label className="block text-xs font-semibold text-ink mb-1.5">
                      {isAr ? 'الباقة المطلوبة' : 'Target Plan'}
                    </label>
                    <select
                      value={targetTier}
                      onChange={(e) => setTargetTier(e.target.value as PlanTier)}
                      className="w-full h-10 px-3 rounded-lg border border-line bg-surface text-sm text-ink"
                    >
                      {plans.map((p) => (
                        <option key={p.id} value={p.id}>
                          {isAr ? p.nameAr : p.nameEn} — ${p.monthlyPriceUsd}
                          {isAr ? '/شهر' : '/mo'}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {type === 'region_unlock' && (
                  <div>
                    <label className="block text-xs font-semibold text-ink mb-1.5">
                      {isAr ? 'المنطقة المطلوب تفعيلها' : 'Region to Unlock'}
                    </label>
                    <select
                      value={targetRegionId}
                      onChange={(e) => setTargetRegionId(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg border border-line bg-surface text-sm text-ink"
                    >
                      {lockedRegions.map((r) => (
                        <option key={r.id} value={r.id}>
                          {isAr ? r.nameAr : r.nameEn}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {type === 'duplicate_report' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-ink mb-1.5">
                        {isAr ? 'رمز أو معرّف العقار المُبلّغ عنه' : 'Reported Property ID / Code'}
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        value={propertyId}
                        onChange={(e) => setPropertyId(e.target.value)}
                        placeholder={context?.propertyRefCode || 'AQ-ARB-1024'}
                        className="w-full h-10 px-3 rounded-lg border border-line bg-surface text-sm font-mono text-ink"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-ink mb-1.5">
                        {isAr ? 'رمز العقار المكرر (اختياري)' : 'Duplicate Property Ref (optional)'}
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        value={duplicatePropertyId}
                        onChange={(e) => setDuplicatePropertyId(e.target.value)}
                        placeholder="AQ-ARB-2048"
                        className="w-full h-10 px-3 rounded-lg border border-line bg-surface text-sm font-mono text-ink"
                      />
                    </div>
                  </div>
                )}

                {/* Message */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-semibold text-ink">
                      {isAr ? 'تفاصيل الطلب' : 'Request Details'}
                    </label>
                    <span className="text-[11px] font-mono tabular-nums text-subtle">
                      {message.length}/1500
                    </span>
                  </div>
                  <textarea
                    rows={4}
                    maxLength={1500}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={
                      isAr
                        ? 'اكتب تفاصيل طلبك أو استفسارك لإدارة المنصة...'
                        : 'Describe your upgrade request, region inquiry, or support issue...'
                    }
                    className="w-full p-3 rounded-lg border border-line bg-surface text-sm text-ink resize-none leading-relaxed"
                  />
                </div>

                {error && (
                  <div className="flex items-start gap-2 p-3 rounded-lg bg-danger-surface border border-danger/20 text-on-danger-surface text-xs">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-line">
                  <div className="text-[11px] text-subtle">
                    {isAr ? 'سيُرسل الطلب باسم:' : 'Sent as:'}{' '}
                    <span className="text-ink font-medium">{office.officeName}</span>{' '}
                    <span className="font-mono" dir="ltr">({office.handle})</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={onClose}
                      className="h-9 px-3.5 rounded-lg border border-line bg-surface hover:bg-surface-muted text-xs font-medium text-muted hover:text-ink transition-colors cursor-pointer"
                    >
                      {isAr ? 'إلغاء' : 'Cancel'}
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="h-9 px-4 rounded-lg bg-brand hover:bg-brand-hover disabled:opacity-60 text-on-brand text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      {submitting ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Send className="w-3.5 h-3.5" />
                      )}
                      <span>{isAr ? 'إرسال الطلب للإدارة' : 'Submit Request'}</span>
                    </button>
                  </div>
                </div>
              </form>
            )
          ) : loadingRequests ? (
            <div className="space-y-3 py-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-24 rounded-lg bg-surface-muted animate-pulse border border-line" />
              ))}
            </div>
          ) : requests.length === 0 ? (
            <div className="flex flex-col items-center text-center py-6">
              <img
                src={MEDIA.emptyCourtyard}
                alt={isAr ? 'لا توجد طلبات بعد' : 'No support requests yet'}
                referrerPolicy="no-referrer"
                className="w-48 h-32 object-cover rounded-lg border border-line mb-4 opacity-90"
              />
              <h3 className="text-sm font-bold text-ink mb-1">
                {isAr ? 'لا توجد طلبات سابقة لمكتبك' : 'No submitted requests yet'}
              </h3>
              <p className="text-xs text-muted max-w-sm mb-4">
                {isAr
                  ? 'أي طلب ترقية باقة أو فتح منطقة أو بلاغ تكرار سيظهر هنا مع رد الإدارة.'
                  : 'Plan upgrades, region unlock inquiries, and duplicate reports will appear here with admin replies.'}
              </p>
              <button
                type="button"
                onClick={() => setTab('new')}
                className="h-9 px-4 rounded-lg bg-brand hover:bg-brand-hover text-on-brand text-xs font-semibold transition-colors cursor-pointer"
              >
                {isAr ? 'إرسال أول طلب' : 'Submit First Request'}
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {requests.map((req) => (
                <div
                  key={req.id}
                  className="p-4 rounded-lg border border-line bg-surface space-y-2.5 animate-view-in"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold text-ink">
                        {REQUEST_TYPE_LABELS[req.type]?.[lang] || req.type}
                      </span>
                      {req.targetTier && (
                        <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-surface-muted text-muted border border-line">
                          {req.targetTier.toUpperCase()}
                        </span>
                      )}
                      {req.targetRegionId && (
                        <span className="text-[11px] px-1.5 py-0.5 rounded bg-surface-muted text-muted border border-line">
                          {getRegionLabel(regions, req.targetRegionId, lang)}
                        </span>
                      )}
                      {req.propertyId && (
                        <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-surface-muted text-muted border border-line" dir="ltr">
                          {req.propertyId}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`text-[11px] font-semibold px-2 py-0.5 rounded border ${statusTone(req.status)}`}>
                        {REQUEST_STATUS_LABELS[req.status]?.[lang] || req.status}
                      </span>
                    </div>
                  </div>

                  <p className="text-xs text-muted leading-relaxed whitespace-pre-wrap">
                    {req.message}
                  </p>

                  {req.adminReply && (
                    <div className="p-3 rounded-lg bg-brand-surface border border-brand/20 text-xs space-y-1">
                      <div className="font-semibold text-on-brand-surface">
                        {isAr ? 'رد الإدارة:' : 'Admin Reply:'}
                      </div>
                      <p className="text-ink leading-relaxed whitespace-pre-wrap">
                        {req.adminReply}
                      </p>
                    </div>
                  )}

                  <div className="flex items-center gap-1.5 text-[11px] text-subtle">
                    <Clock className="w-3 h-3" />
                    <span className="tabular-nums">
                      {formatDateShort(req.createdAt, lang) || (isAr ? 'الآن' : 'Just now')}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
