import React, { useMemo, useState } from 'react';
import { Copy, MessageCircle, Printer, Share2, X } from 'lucide-react';
import { Language, Office, Property, RegionItem } from '../types';
import {
  CATEGORY_LABELS,
  DEED_LABELS,
  TRANSACTION_LABELS,
} from '../lib/i18n';
import { getRegionLabel } from '../lib/regions';
import { getCategoryFallbackImage } from '../lib/media';
import { formatSyp, formatUsd, openExternalSafe } from '../lib/utils';
import { buildBrochureText, getPricePerSqm } from '../lib/marketTools';

interface BrochureModalProps {
  open: boolean;
  property: Property | null;
  currentOffice: Office;
  lang: Language;
  regions: RegionItem[];
  showSyp: boolean;
  sypRate: number;
  onNotify: (msg: string) => void;
  onClose: () => void;
}

export function BrochureModal({
  open,
  property,
  currentOffice,
  lang,
  regions,
  showSyp,
  sypRate,
  onNotify,
  onClose,
}: BrochureModalProps) {
  const [useOriginalOffice, setUseOriginalOffice] = useState(false);
  const [includePrice, setIncludePrice] = useState(true);

  const pitchText = useMemo(() => {
    if (!property) return '';
    return buildBrochureText({
      property,
      lang,
      regions,
      showSyp,
      sypRate,
      includePrice,
      brandingOffice: currentOffice,
      useOriginalOffice,
    });
  }, [property, lang, regions, showSyp, sypRate, includePrice, currentOffice, useOriginalOffice]);

  if (!open || !property) return null;
  const ar = lang === 'ar';
  const isOwner = property.ownerUid === currentOffice.ownerUid;
  const contactName = useOriginalOffice ? property.ownerOfficeName : currentOffice.officeName;
  const contactPhone = useOriginalOffice ? property.ownerWhatsapp : currentOffice.whatsappNumber;
  const contactHandle = useOriginalOffice ? property.ownerHandle : currentOffice.handle;
  const coverSrc = property.images?.[0] || getCategoryFallbackImage(property.category);
  const psm = getPricePerSqm(property);
  const regionName = getRegionLabel(regions, property.regionId, lang);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(pitchText);
      onNotify(ar ? 'تم نسخ بروشور الواتساب بنجاح.' : 'WhatsApp brochure copied.');
    } catch {
      onNotify(ar ? 'تعذر النسخ التلقائي.' : 'Could not copy automatically.');
    }
  };

  const handleShareWhatsapp = () => {
    openExternalSafe(`https://wa.me/?text=${encodeURIComponent(pitchText)}`);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/65 backdrop-blur-[2px] animate-backdrop-in"
      role="dialog"
      aria-modal="true"
    >
      <div className="absolute inset-0 no-print" onClick={onClose} aria-hidden="true" />
      <div className="relative z-10 w-full max-w-3xl bg-surface border border-line rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh] animate-modal-in print-brochure-sheet">
        <div className="px-6 py-4 border-b border-line flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-brand-surface border border-brand/25 flex items-center justify-center shrink-0">
              <Share2 className="w-4 h-4 text-brand" />
            </div>
            <div>
              <h2 className="text-base font-bold text-ink">
                {ar ? 'مشاركة بروشور واتساب قابل للطباعة' : 'Shareable WhatsApp & Print Brochure'}
              </h2>
              <p className="text-xs text-subtle">
                {ar
                  ? 'أعد وسم العرض باسم مكتبك لحماية زبائنك عند التسويق المشترك'
                  : 'Re-brand with your office contact to protect client relationships'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-md border border-line hover:bg-surface-muted flex items-center justify-center text-muted cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5">
          {/* Controls */}
          <div className="grid sm:grid-cols-2 gap-3 no-print">
            <label className="flex items-center justify-between gap-3 p-3 rounded-lg bg-canvas border border-line text-xs cursor-pointer">
              <div>
                <div className="font-semibold text-ink">
                  {ar ? 'إظهار بيانات مكتبي (إعادة وسم)' : 'Brand with My Office'}
                </div>
                <div className="text-[11px] text-subtle">
                  {isOwner
                    ? ar
                      ? 'أنت مالك هذا العقار'
                      : 'You own this listing'
                    : ar
                      ? 'يستبدل رقم الشريك برقم مكتبك للتسويق'
                      : 'Shows your office phone instead of partner phone'}
                </div>
              </div>
              <input
                type="checkbox"
                checked={!useOriginalOffice}
                onChange={(e) => setUseOriginalOffice(!e.target.checked)}
                className="accent-brand w-4 h-4 shrink-0 cursor-pointer"
              />
            </label>

            <label className="flex items-center justify-between gap-3 p-3 rounded-lg bg-canvas border border-line text-xs cursor-pointer">
              <div>
                <div className="font-semibold text-ink">
                  {ar ? 'تضمين السعر المطلوب' : 'Include Asking Price'}
                </div>
                <div className="text-[11px] text-subtle">
                  {ar ? 'أخفِهِ إذا كنت ترغب في إرسال السعر عند الطلب' : 'Hide to share price upon inquiry'}
                </div>
              </div>
              <input
                type="checkbox"
                checked={includePrice}
                onChange={(e) => setIncludePrice(e.target.checked)}
                className="accent-brand w-4 h-4 shrink-0 cursor-pointer"
              />
            </label>
          </div>

          {/* Printable Visual Card */}
          <div className="rounded-xl border border-line bg-canvas overflow-hidden">
            <div className="grid sm:grid-cols-12">
              <div className="sm:col-span-5 aspect-[4/3] sm:aspect-auto bg-surface-muted">
                <img
                  src={coverSrc}
                  alt={property.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="sm:col-span-7 p-5 flex flex-col justify-between gap-3">
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-subtle">
                    <span className="font-mono" dir="ltr">{property.refCode}</span>
                    <span>
                      {CATEGORY_LABELS[property.category][lang]} · {TRANSACTION_LABELS[property.transactionType][lang]}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-ink leading-snug">{property.title}</h3>
                  <div className="text-xs text-muted">
                    {regionName} — {property.zoneLabel} · {property.areaSqm} {ar ? 'م²' : 'm²'} ·{' '}
                    {DEED_LABELS[property.deedType][lang]}
                  </div>
                  {includePrice && (
                    <div className="pt-1 flex flex-wrap items-baseline gap-2.5">
                      <span className="font-mono text-xl font-bold text-brand tabular-nums" dir="ltr">
                        {formatUsd(property.priceUsd)}
                      </span>
                      {psm && (
                        <span className="font-mono text-[11px] text-muted tabular-nums" dir="ltr">
                          ({formatUsd(Math.round(psm))}/m²)
                        </span>
                      )}
                      {showSyp && (
                        <span className="font-mono text-[11px] text-subtle tabular-nums" dir="ltr">
                          ≈ {formatSyp(property.priceUsd, sypRate)} SYP
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-line flex items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-ink truncate">{contactName}</span>
                  <span className="font-mono text-muted shrink-0" dir="ltr">{contactPhone}</span>
                </div>
                <div className="font-mono text-[10px] text-subtle" dir="ltr">{contactHandle}</div>
              </div>
            </div>
          </div>

          {/* WhatsApp Text Preview */}
          <div className="space-y-1.5 no-print">
            <div className="text-xs font-semibold text-ink">
              {ar ? 'معاينة نص رسالة الواتساب' : 'WhatsApp Message Preview'}
            </div>
            <pre className="p-4 rounded-lg bg-canvas border border-line text-xs text-ink font-sans whitespace-pre-wrap leading-relaxed">
              {pitchText}
            </pre>
          </div>
        </div>

        <div className="px-6 py-3.5 border-t border-line bg-surface-muted/40 flex flex-wrap items-center justify-end gap-2.5 no-print">
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-line bg-surface hover:bg-surface-muted text-xs font-semibold text-ink cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            {ar ? 'طباعة / حفظ PDF' : 'Print / Save PDF'}
          </button>
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-brand/35 bg-brand-surface hover:bg-brand hover:text-on-brand text-xs font-bold text-on-brand-surface transition-colors cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
            {ar ? 'نسخ النص' : 'Copy Pitch'}
          </button>
          <button
            type="button"
            onClick={handleShareWhatsapp}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-whatsapp hover:bg-whatsapp-hover text-on-whatsapp text-xs font-bold cursor-pointer"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            {ar ? 'إرسال عبر واتساب' : 'Send on WhatsApp'}
          </button>
        </div>
      </div>
    </div>
  );
}
