import { Language, Office, Property, RegionItem, Entitlement } from '../types';
import { TRANSACTION_LABELS } from './i18n';
import { getRegionLabel } from './regions';

export function formatUsd(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatSyp(amountUsd: number, rate: number): string {
  const syp = Math.round(amountUsd * rate);
  return `${new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(syp)}`;
}

export function normalizeSlug(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/@3aqar\.app$/i, '')
    .replace(/[^a-z0-9._-]/g, '');
}

export function isValidHandleSlug(slug: string): boolean {
  return /^[a-z0-9][a-z0-9._-]{1,30}[a-z0-9]$/.test(slug);
}

export function normalizeWhatsappPhone(raw: string): string {
  let digits = raw.replace(/[^\d+]/g, '');
  if (digits.startsWith('00')) {
    digits = '+' + digits.slice(2);
  } else if (digits.startsWith('09') && digits.length === 10) {
    digits = '+963' + digits.slice(1);
  } else if (!digits.startsWith('+') && digits.length >= 9 && digits.startsWith('963')) {
    digits = '+' + digits;
  }
  return digits;
}

export function isValidWhatsappPhone(raw: string): boolean {
  const cleaned = normalizeWhatsappPhone(raw);
  return /^\+?[0-9]{8,16}$/.test(cleaned);
}

export function buildWhatsappUrl(
  property: Property,
  callerOffice: Office | null,
  lang: Language,
  regions: RegionItem[],
): string {
  const digits = property.ownerWhatsapp.replace(/\D/g, '');
  const regionName = getRegionLabel(regions, property.regionId, lang);
  const tx = TRANSACTION_LABELS[property.transactionType][lang];
  const caller = callerOffice ? `${callerOffice.officeName} (${callerOffice.handle})` : '';

  const message =
    lang === 'ar'
      ? `مرحباً ${property.ownerOfficeName}، أتواصل معكم عبر منصة عقاري عندك بخصوص العقار:\n` +
        `الرمز: ${property.refCode}\n` +
        `العنوان: ${property.title}\n` +
        `النوع: ${tx} — ${regionName} (${property.zoneLabel})\n` +
        `السعر: ${formatUsd(property.priceUsd)}\n` +
        (caller ? `المكتب السائل: ${caller}` : '')
      : `Hello ${property.ownerOfficeName}, contacting you via 3aqar.app regarding:\n` +
        `Ref: ${property.refCode}\n` +
        `Listing: ${property.title}\n` +
        `Deal: ${tx} — ${regionName} (${property.zoneLabel})\n` +
        `Price: ${formatUsd(property.priceUsd)}\n` +
        (caller ? `Inquiring office: ${caller}` : '');

  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function buildExternalMapSearchUrl(property: Property, regions: RegionItem[]): string {
  if (property.coordinates) {
    return `https://www.openstreetmap.org/?mlat=${property.coordinates.lat}&mlon=${property.coordinates.lng}#map=16/${property.coordinates.lat}/${property.coordinates.lng}`;
  }
  const regionName = getRegionLabel(regions, property.regionId, 'ar');
  const query = `${regionName} ${property.zoneLabel} ريف دمشق سوريا`;
  return `https://www.openstreetmap.org/search?query=${encodeURIComponent(query)}`;
}

export function openExternalSafe(url: string): void {
  if (window.aqarDesktop?.openExternal) {
    void window.aqarDesktop.openExternal(url);
    return;
  }
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.target = '_blank';
  anchor.rel = 'noopener noreferrer';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
}

export function generateRefCode(regionId: string): string {
  const prefix = regionId.slice(0, 3).toUpperCase();
  const suffix = Math.floor(1000 + Math.random() * 9000);
  return `AQ-${prefix}-${suffix}`;
}

export function isRegionAllowed(
  region: RegionItem,
  entitlement: Entitlement | null,
): boolean {
  if (entitlement) {
    if (entitlement.status !== 'active') return false;
    return entitlement.allowedRegionIds.includes(region.id);
  }
  return !region.isLocked;
}

export async function compressImageToDataUrl(file: File, maxWidth = 860, quality = 0.65): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable'));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function getTimestampMs(val: unknown): number {
  if (!val) return 0;
  if (typeof val === 'object' && val !== null && 'toMillis' in val && typeof (val as { toMillis: () => number }).toMillis === 'function') {
    return (val as { toMillis: () => number }).toMillis();
  }
  if (typeof val === 'string' || typeof val === 'number') {
    return new Date(val).getTime() || 0;
  }
  return 0;
}

export function formatDateShort(val: unknown, lang: Language): string {
  const ms = getTimestampMs(val);
  if (!ms) return '';
  try {
    return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-SY' : 'en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(new Date(ms));
  } catch {
    return new Date(ms).toISOString().slice(0, 10);
  }
}

export function buildAdminWhatsappUrl(
  adminWhatsapp: string,
  callerOffice: Office | null,
  subject: string,
  message: string,
  lang: Language,
): string {
  const digits = adminWhatsapp.replace(/\D/g, '');
  if (!digits) return '';
  const officeLine = callerOffice
    ? lang === 'ar'
      ? `المكتب: ${callerOffice.officeName} (${callerOffice.handle})\nرقم التواصل: ${callerOffice.whatsappNumber}`
      : `Office: ${callerOffice.officeName} (${callerOffice.handle})\nPhone: ${callerOffice.whatsappNumber}`
    : '';

  const text =
    lang === 'ar'
      ? `مرحباً إدارة عقاري عندك،\nالموضوع: ${subject}\n${officeLine}\n\n${message}`.trim()
      : `Hello 3aqar.app Admin,\nSubject: ${subject}\n${officeLine}\n\n${message}`.trim();

  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

