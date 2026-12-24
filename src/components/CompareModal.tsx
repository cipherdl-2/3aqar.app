import React from 'react';
import { Columns3, MessageCircle, Sun, Trash2, X } from 'lucide-react';
import { Language, Office, Property, RegionItem } from '../types';
import {
  CATEGORY_LABELS,
  DEED_LABELS,
  STATUS_LABELS,
  TRANSACTION_LABELS,
} from '../lib/i18n';
import { getRegionLabel } from '../lib/regions';
import { getCategoryFallbackImage } from '../lib/media';
import { buildWhatsappUrl, formatSyp, formatUsd, openExternalSafe } from '../lib/utils';
import { computeOffGridReadiness, getPricePerSqm } from '../lib/marketTools';

interface CompareModalProps {
  open: boolean;
  items: Property[];
  lang: Language;
  currentOffice: Office;
  regions: RegionItem[];
  showSyp: boolean;
  sypRate: number;
  onRemove: (propertyId: string) => void;
  onClearAll: () => void;
  onSelectProperty: (property: Property) => void;
  onClose: () => void;
}

export function CompareModal({
  open,
  items,
  lang,
  currentOffice,
  regions,
  showSyp,
  sypRate,
  onRemove,
  onClearAll,
  onSelectProperty,
  onClose,
}: CompareModalProps) {
  if (!open) return null;
  const ar = lang === 'ar';

  const bestPrice = items.length > 1 ? Math.min(...items.map((p) => p.priceUsd)) : null;
  const psmList = items.map((p) => getPricePerSqm(p)).filter((v): v is number => v !== null);
  const bestPsm = psmList.length > 1 ? Math.min(...psmList) : null;
  const bestArea = items.length > 1 ? Math.max(...items.map((p) => p.areaSqm)) : null;
  const bestOffGrid =
    items.length > 1 ? Math.max(...items.map((p) => computeOffGridReadiness(p).score)) : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-[2px] animate-backdrop-in"
      role="dialog"
      aria-modal="true"
    >
      <div className="absolute inset-0" onClick={onClose} aria-hidden="true" />
      <div className="relative z-10 w-full max-w-5xl bg-surface border border-line rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-modal-in">
        <div className="px-6 py-4 border-b border-line flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-brand-surface border border-brand/25 flex items-center justify-center shrink-0">
              <Columns3 className="w-4 h-4 text-brand" />
            </div>
            <div>
              <h2 className="text-base font-bold text-ink">
                {ar ? 'مقارنة العقارات جنباً إلى جنب' : 'Side-by-Side Listing Comparison'}
              </h2>
              <p className="text-xs text-subtle">
                {ar
                  ? `يتم تمييز أفضل قيمة لكل معيار (${items.length}/3)`
                  : `Best value per metric highlighted (${items.length}/3)`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {items.length > 0 && (
              <button
                type="button"
                onClick={onClearAll}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs text-danger hover:bg-danger-surface cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {ar ? 'مسح الكل' : 'Clear'}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-md border border-line hover:bg-surface-muted flex items-center justify-center text-muted cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="overflow-auto flex-1">
          {items.length === 0 ? (
            <div className="p-10 text-center text-sm text-subtle">
              {ar ? 'أضف عقارين أو ثلاثة من السوق لبدء المقارنة.' : 'Add 2–3 listings from the Market Feed to compare.'}
            </div>
          ) : (
            <table className="w-full text-xs border-collapse min-w-[600px]">
              <thead>
                <tr className="border-b border-line bg-surface-muted/40">
                  <th className="text-start p-4 text-subtle font-medium w-[150px]">
                    {ar ? 'المعيار' : 'Metric'}
                  </th>
                  {items.map((p) => {
                    const cover = p.images?.[0] || getCategoryFallbackImage(p.category);
                    return (
                      <th key={p.id} className="p-4 text-start align-top border-s border-line">
                        <div className="space-y-2">
                          <div className="relative h-28 rounded-lg overflow-hidden border border-line bg-surface-muted">
                            <img
                              src={cover}
                              alt={p.title}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                            <button
                              type="button"
                              onClick={() => onRemove(p.id)}
                              className="absolute top-1.5 end-1.5 w-6 h-6 rounded bg-black/75 text-white flex items-center justify-center hover:bg-danger cursor-pointer"
                              aria-label={ar ? 'إزالة من المقارنة' : 'Remove'}
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <div>
                            <div className="font-mono text-[10px] text-subtle" dir="ltr">{p.refCode}</div>
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onSelectProperty(p);
                              }}
                              className="text-sm font-bold text-ink hover:text-brand line-clamp-2 text-start cursor-pointer mt-0.5"
                            >
                              {p.title}
                            </button>
                          </div>
                        </div>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                <tr>
                  <td className="p-3.5 font-semibold text-muted">{ar ? 'السعر (USD)' : 'Price (USD)'}</td>
                  {items.map((p) => {
                    const win = bestPrice !== null && p.priceUsd === bestPrice;
                    return (
                      <td key={p.id} className="p-3.5 border-s border-line font-mono tabular-nums" dir="ltr">
                        <div className={`text-sm font-bold ${win ? 'text-whatsapp' : 'text-ink'}`}>
                          {formatUsd(p.priceUsd)}
                        </div>
                        {showSyp && (
                          <div className="text-[10px] text-subtle">≈ {formatSyp(p.priceUsd, sypRate)} SYP</div>
                        )}
                      </td>
                    );
                  })}
                </tr>
                <tr>
                  <td className="p-3.5 font-semibold text-muted">{ar ? 'سعر المتر ($/م²)' : 'Price / m²'}</td>
                  {items.map((p) => {
                    const psm = getPricePerSqm(p);
                    const win = bestPsm !== null && psm !== null && psm === bestPsm;
                    return (
                      <td key={p.id} className="p-3.5 border-s border-line font-mono tabular-nums" dir="ltr">
                        <span className={`font-bold ${win ? 'text-brand' : 'text-ink'}`}>
                          {psm ? `${formatUsd(Math.round(psm))}/m²` : '—'}
                        </span>
                      </td>
                    );
                  })}
                </tr>
                <tr>
                  <td className="p-3.5 font-semibold text-muted">{ar ? 'المساحة' : 'Area'}</td>
                  {items.map((p) => {
                    const win = bestArea !== null && p.areaSqm === bestArea;
                    return (
                      <td key={p.id} className={`p-3.5 border-s border-line font-mono tabular-nums ${win ? 'text-brand font-bold' : 'text-ink'}`}>
                        {p.areaSqm} {ar ? 'م²' : 'm²'}
                      </td>
                    );
                  })}
                </tr>
                <tr>
                  <td className="p-3.5 font-semibold text-muted">{ar ? 'النوع / الصفقة' : 'Category / Deal'}</td>
                  {items.map((p) => (
                    <td key={p.id} className="p-3.5 border-s border-line text-ink">
                      {CATEGORY_LABELS[p.category][lang]} · {TRANSACTION_LABELS[p.transactionType][lang]}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3.5 font-semibold text-muted">{ar ? 'المنطقة والحي' : 'Zone'}</td>
                  {items.map((p) => (
                    <td key={p.id} className="p-3.5 border-s border-line text-ink">
                      {getRegionLabel(regions, p.regionId, lang)} — {p.zoneLabel}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3.5 font-semibold text-muted">{ar ? 'الغرف / الطابق' : 'Rooms / Floor'}</td>
                  {items.map((p) => (
                    <td key={p.id} className="p-3.5 border-s border-line text-ink tabular-nums">
                      {p.rooms ? `${p.rooms} ${ar ? 'غرف' : 'rm'}` : '—'}
                      {p.floor ? ` · ${p.floor}` : ''}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3.5 font-semibold text-muted">{ar ? 'نوع الطابو' : 'Deed Type'}</td>
                  {items.map((p) => (
                    <td key={p.id} className="p-3.5 border-s border-line font-medium text-ink">
                      {DEED_LABELS[p.deedType][lang]}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3.5 font-semibold text-muted">
                    <span className="inline-flex items-center gap-1">
                      <Sun className="w-3.5 h-3.5 text-brand" />
                      {ar ? 'جاهزية الطاقة والمياه' : 'Off-Grid Score'}
                    </span>
                  </td>
                  {items.map((p) => {
                    const og = computeOffGridReadiness(p);
                    const win = bestOffGrid !== null && og.score === bestOffGrid;
                    return (
                      <td key={p.id} className="p-3.5 border-s border-line space-y-1">
                        <div className={`font-mono font-bold tabular-nums ${win ? 'text-brand' : 'text-ink'}`}>
                          {og.score}%
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-surface-muted overflow-hidden">
                          <div className="h-full bg-brand rounded-full" style={{ width: `${og.score}%` }} />
                        </div>
                      </td>
                    );
                  })}
                </tr>
                <tr>
                  <td className="p-3.5 font-semibold text-muted">{ar ? 'الحالة والمكتب' : 'Status / Office'}</td>
                  {items.map((p) => (
                    <td key={p.id} className="p-3.5 border-s border-line space-y-0.5">
                      <div className="font-semibold text-ink">{STATUS_LABELS[p.status][lang]}</div>
                      <div className="text-[11px] text-subtle truncate">{p.ownerOfficeName}</div>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3.5 font-semibold text-muted">{ar ? 'تواصل سريع' : 'Quick Action'}</td>
                  {items.map((p) => (
                    <td key={p.id} className="p-3.5 border-s border-line">
                      <button
                        type="button"
                        onClick={() => openExternalSafe(buildWhatsappUrl(p, currentOffice, lang, regions))}
                        className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md bg-whatsapp hover:bg-whatsapp-hover text-on-whatsapp text-xs font-semibold cursor-pointer"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        {ar ? 'واتساب' : 'WhatsApp'}
                      </button>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
