import React, { useMemo, useState } from 'react';
import { CheckSquare, Copy, FileText, MessageCircle, Square, X } from 'lucide-react';
import { Language, Office, Property, RegionItem } from '../types';
import { buildGroupDigestText } from '../lib/marketTools';
import { formatUsd, openExternalSafe } from '../lib/utils';

interface DigestModalProps {
  open: boolean;
  listings: Property[];
  office: Office;
  lang: Language;
  regions: RegionItem[];
  showSyp: boolean;
  sypRate: number;
  onNotify: (msg: string) => void;
  onClose: () => void;
}

export function DigestModal({
  open,
  listings,
  office,
  lang,
  regions,
  showSyp,
  sypRate,
  onNotify,
  onClose,
}: DigestModalProps) {
  const ar = lang === 'ar';
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    listings.slice(0, 6).map((p) => p.id),
  );
  const [headerNote, setHeaderNote] = useState('');

  const chosenListings = useMemo(
    () => listings.filter((p) => selectedIds.includes(p.id)),
    [listings, selectedIds],
  );

  const digestText = useMemo(
    () =>
      buildGroupDigestText({
        listings: chosenListings.length > 0 ? chosenListings : listings.slice(0, 5),
        office,
        lang,
        regions,
        showSyp,
        sypRate,
        headerNote,
      }),
    [chosenListings, listings, office, lang, regions, showSyp, sypRate, headerNote],
  );

  if (!open) return null;

  const toggleItem = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(digestText);
      onNotify(
        ar
          ? `تم نسخ نشرة الواتساب (${(chosenListings.length || Math.min(5, listings.length))} عروض).`
          : 'Group digest copied for WhatsApp.',
      );
    } catch {
      onNotify(ar ? 'تعذر النسخ التلقائي.' : 'Could not copy automatically.');
    }
  };

  const handleSendWhatsapp = () => {
    openExternalSafe(`https://wa.me/?text=${encodeURIComponent(digestText)}`);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-[2px] animate-backdrop-in"
      role="dialog"
      aria-modal="true"
    >
      <div className="absolute inset-0" onClick={onClose} aria-hidden="true" />
      <div className="relative z-10 w-full max-w-4xl bg-surface border border-line rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-modal-in">
        <div className="px-6 py-4 border-b border-line flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-brand-surface border border-brand/25 flex items-center justify-center shrink-0">
              <FileText className="w-4 h-4 text-brand" />
            </div>
            <div>
              <h2 className="text-base font-bold text-ink">
                {ar ? 'مولّد نشرة مجموعات الواتساب اليومية' : 'Daily WhatsApp Group Digest'}
              </h2>
              <p className="text-xs text-subtle">
                {ar
                  ? 'اختر العروض ليتم تنسيقها في رسالة واحدة جاهزة لمجموعات الوسطاء'
                  : 'Select listings to compile a single formatted broadcast for broker groups'}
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

        <div className="p-6 overflow-y-auto grid md:grid-cols-12 gap-5 flex-1">
          {/* Picker List */}
          <div className="md:col-span-5 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-ink">
                {ar ? `العروض المختارة (${selectedIds.length})` : `Selected (${selectedIds.length})`}
              </span>
              <button
                type="button"
                onClick={() =>
                  setSelectedIds(
                    selectedIds.length === Math.min(10, listings.length)
                      ? []
                      : listings.slice(0, 10).map((p) => p.id),
                  )
                }
                className="text-brand hover:underline cursor-pointer"
              >
                {selectedIds.length === Math.min(10, listings.length)
                  ? ar
                    ? 'إلغاء التحديد'
                    : 'Clear'
                  : ar
                    ? 'تحديد أول 10'
                    : 'Select top 10'}
              </button>
            </div>

            <div className="space-y-2 max-h-[340px] overflow-y-auto pe-1">
              {listings.length === 0 ? (
                <p className="text-xs text-subtle">{ar ? 'لا توجد عروض حالياً.' : 'No listings available.'}</p>
              ) : (
                listings.slice(0, 30).map((p) => {
                  const checked = selectedIds.includes(p.id);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => toggleItem(p.id)}
                      className={`w-full text-start p-2.5 rounded-lg border flex items-start gap-2.5 transition-colors cursor-pointer ${
                        checked
                          ? 'bg-brand-surface border-brand/35 text-on-brand-surface'
                          : 'bg-canvas border-line text-ink hover:border-brand/30'
                      }`}
                    >
                      {checked ? (
                        <CheckSquare className="w-4 h-4 text-brand shrink-0 mt-0.5" />
                      ) : (
                        <Square className="w-4 h-4 text-subtle shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0">
                        <div className="text-xs font-semibold truncate">{p.title}</div>
                        <div className="font-mono text-[10px] text-subtle tabular-nums" dir="ltr">
                          {p.refCode} · {formatUsd(p.priceUsd)}
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-ink mb-1">
                {ar ? 'ملاحظة افتتاحية (اختياري)' : 'Opening Note (optional)'}
              </label>
              <input
                value={headerNote}
                onChange={(e) => setHeaderNote(e.target.value)}
                placeholder={ar ? 'مثال: عروض اليوم الجاهزة للمعاينة الفورية' : 'e.g. Verified listings ready for viewing today'}
                className="w-full px-3 py-2 text-xs bg-canvas border border-line rounded-md focus:border-brand focus:outline-none"
              />
            </div>
          </div>

          {/* Formatted Output */}
          <div className="md:col-span-7 flex flex-col gap-2">
            <div className="text-xs font-semibold text-ink">
              {ar ? 'معاينة النشرة المنسّقة' : 'Formatted WhatsApp Broadcast'}
            </div>
            <pre className="flex-1 p-4 rounded-lg bg-canvas border border-line text-xs text-ink font-sans whitespace-pre-wrap leading-relaxed overflow-y-auto max-h-[420px]">
              {digestText}
            </pre>
          </div>
        </div>

        <div className="px-6 py-3.5 border-t border-line bg-surface-muted/40 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md border border-brand/35 bg-brand-surface hover:bg-brand hover:text-on-brand text-xs font-bold text-on-brand-surface transition-colors cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
            {ar ? 'نسخ النشرة' : 'Copy Digest'}
          </button>
          <button
            type="button"
            onClick={handleSendWhatsapp}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-whatsapp hover:bg-whatsapp-hover text-on-whatsapp text-xs font-bold cursor-pointer"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            {ar ? 'إرسال عبر واتساب' : 'Open WhatsApp'}
          </button>
        </div>
      </div>
    </div>
  );
}
