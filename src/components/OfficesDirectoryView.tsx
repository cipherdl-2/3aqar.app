import React, { useState } from 'react';
import { Check, Copy, MapPin, MessageCircle, Pencil, ShieldCheck, X } from 'lucide-react';
import { Language, Office, Property, RegionItem } from '../types';
import { getRegionLabel } from '../lib/regions';
import { isValidWhatsappPhone, openExternalSafe } from '../lib/utils';
import { updateOfficeProfile } from '../lib/store';
import { parseFirestoreErrorMessage } from '../lib/firebase';

interface OfficesDirectoryViewProps {
  lang: Language;
  offices: Office[];
  currentOffice: Office;
  networkProperties: Property[];
  regions: RegionItem[];
  onOfficeUpdated: (next: Office) => void;
  onNotify: (msg: string) => void;
}

export function OfficesDirectoryView({
  lang,
  offices,
  currentOffice,
  networkProperties,
  regions,
  onOfficeUpdated,
  onNotify,
}: OfficesDirectoryViewProps) {
  const ar = lang === 'ar';
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [editingSelf, setEditingSelf] = useState(false);
  const [officeName, setOfficeName] = useState(currentOffice.officeName);
  const [ownerName, setOwnerName] = useState(currentOffice.ownerName);
  const [whatsapp, setWhatsapp] = useState(currentOffice.whatsappNumber);
  const [address, setAddress] = useState(currentOffice.addressText);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const handleCopy = async (handle: string, id: string) => {
    try {
      await navigator.clipboard.writeText(handle);
      setCopiedId(id);
      onNotify(ar ? 'تم نسخ معرّف المكتب.' : 'Office handle copied.');
      window.setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleSaveSelf = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    if (!isValidWhatsappPhone(whatsapp)) {
      setErr(ar ? 'رقم واتساب غير صحيح.' : 'Invalid WhatsApp number.');
      return;
    }
    setSaving(true);
    try {
      await updateOfficeProfile(currentOffice, {
        officeName,
        ownerName,
        whatsappNumber: whatsapp,
        addressText: address,
      });
      onOfficeUpdated({
        ...currentOffice,
        officeName: officeName.trim(),
        ownerName: ownerName.trim(),
        whatsappNumber: whatsapp.trim(),
        addressText: address.trim(),
      });
      setEditingSelf(false);
      onNotify(ar ? 'تم تحديث بيانات مكتبك.' : 'Office profile updated.');
    } catch (error) {
      setErr(parseFirestoreErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const sortedOffices = [
    currentOffice,
    ...offices.filter((o) => o.id !== currentOffice.id),
  ];

  return (
    <div className="space-y-6 animate-view-in">
      {/* Editable Current Office Panel */}
      {editingSelf && (
        <form
          onSubmit={handleSaveSelf}
          className="bg-surface border border-brand rounded-lg p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-ink">
              {ar ? 'تحديث بيانات مكتبك' : 'Update Your Office Profile'}
            </h3>
            <button
              type="button"
              onClick={() => setEditingSelf(false)}
              className="p-1 text-subtle hover:text-ink cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          {err && (
            <div className="p-2.5 bg-danger-surface border border-danger/25 text-xs text-on-danger-surface rounded-md">
              {err}
            </div>
          )}
          <div className="grid sm:grid-cols-2 gap-3">
            <input
              required
              value={officeName}
              onChange={(e) => setOfficeName(e.target.value)}
              placeholder={ar ? 'اسم المكتب' : 'Office name'}
              className="px-3 py-2 text-sm bg-surface border border-line rounded-md focus:border-brand focus:outline-none"
            />
            <input
              required
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              placeholder={ar ? 'اسم المسؤول' : 'Owner name'}
              className="px-3 py-2 text-sm bg-surface border border-line rounded-md focus:border-brand focus:outline-none"
            />
            <input
              required
              dir="ltr"
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              placeholder="+963912345678"
              className="px-3 py-2 text-sm font-mono bg-surface border border-line rounded-md focus:border-brand focus:outline-none text-start"
            />
            <input
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder={ar ? 'العنوان التفصيلي' : 'Office address'}
              className="px-3 py-2 text-sm bg-surface border border-line rounded-md focus:border-brand focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditingSelf(false)}
              className="px-3 py-1.5 text-xs text-muted hover:text-ink cursor-pointer"
            >
              {ar ? 'إلغاء' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-1.5 bg-brand hover:bg-brand-hover text-on-brand text-xs font-semibold rounded-md cursor-pointer"
            >
              {saving ? (ar ? 'جارٍ الحفظ...' : 'Saving...') : ar ? 'حفظ' : 'Save'}
            </button>
          </div>
        </form>
      )}

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {sortedOffices.map((office) => {
          const isSelf = office.id === currentOffice.id;
          const count = networkProperties.filter((p) => p.ownerOfficeId === office.id).length;
          const townName = getRegionLabel(regions, office.townId, lang);
          const waDigits = office.whatsappNumber.replace(/\D/g, '');
          const waText = encodeURIComponent(
            ar
              ? `مرحباً ${office.officeName}، أتواصل معكم عبر عقاري عندك (${currentOffice.handle}).`
              : `Hello ${office.officeName}, reaching out via 3aqar.app (${currentOffice.handle}).`,
          );

          return (
            <div
              key={office.id}
              className={`bg-surface border rounded-lg p-5 flex flex-col gap-3 ${
                isSelf ? 'border-brand' : 'border-line'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h3 className="text-base font-bold text-ink truncate">
                      {office.officeName}
                    </h3>
                    {office.verified && (
                      <ShieldCheck className="w-4 h-4 text-brand shrink-0" />
                    )}
                  </div>
                  <p className="text-xs text-subtle mt-0.5">
                    {office.ownerName}
                    {isSelf ? (ar ? ' · مكتبك الحالي' : ' · Your office') : ''}
                  </p>
                </div>

                {isSelf && (
                  <button
                    onClick={() => setEditingSelf(true)}
                    className="p-1.5 text-muted hover:text-brand border border-line hover:bg-canvas rounded-md cursor-pointer shrink-0"
                    title={ar ? 'تعديل بيانات مكتبي' : 'Edit office profile'}
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="flex items-center justify-between gap-2 text-xs bg-surface-muted border border-line rounded-md px-3 py-2">
                <span className="font-mono text-ink truncate" dir="ltr">
                  {office.handle}
                </span>
                <button
                  onClick={() => void handleCopy(office.handle, office.id)}
                  className="text-subtle hover:text-brand shrink-0 cursor-pointer"
                  aria-label="Copy handle"
                >
                  {copiedId === office.id ? (
                    <Check className="w-3.5 h-3.5 text-whatsapp" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>

              <div className="flex items-center justify-between text-xs text-muted">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-subtle" />
                  {townName}
                </span>
                <span className="tabular-nums font-medium">
                  {count} {ar ? 'عقار منشور' : 'listings'}
                </span>
              </div>

              {office.addressText && (
                <p className="text-xs text-subtle line-clamp-2">{office.addressText}</p>
              )}

              <div className="mt-auto pt-3 border-t border-line space-y-2.5">
                <div className="font-mono text-[11px] text-subtle" dir="ltr">
                  {office.whatsappNumber}
                </div>
                {!isSelf && (
                  <button
                    onClick={() => openExternalSafe(`https://wa.me/${waDigits}?text=${waText}`)}
                    className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 bg-whatsapp hover:bg-whatsapp-hover text-on-whatsapp text-xs font-semibold rounded-md transition-colors cursor-pointer"
                  >
                    <MessageCircle className="w-4 h-4" />
                    {ar ? 'مراسلة عبر واتساب' : 'Message on WhatsApp'}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
