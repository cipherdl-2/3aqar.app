import {
  BuyerRequest,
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
  FEATURE_LABELS,
  STATUS_LABELS,
  TRANSACTION_LABELS,
} from './i18n';
import { getRegionLabel } from './regions';
import { formatSyp, formatUsd, normalizeWhatsappPhone } from './utils';

/* ============================================================
   1. Price-per-sqm & Live Zone Benchmark (100% real data)
   ============================================================ */

export function getPricePerSqm(property: Property): number | null {
  if (!property.areaSqm || property.areaSqm <= 0 || property.priceUsd <= 0) return null;
  return property.priceUsd / property.areaSqm;
}

export interface ZoneBenchmarkRow {
  regionId: string;
  regionName: string;
  count: number;
  medianPerSqm: number | null;
  avgPerSqm: number | null;
  minPerSqm: number | null;
  maxPerSqm: number | null;
}

export interface FairValueComparison {
  listingPerSqm: number;
  zoneMedianPerSqm: number;
  sampleCount: number;
  diffPct: number;
  band: 'below' | 'fair' | 'above';
}

function calcMedian(sorted: number[]): number {
  const n = sorted.length;
  if (n === 0) return 0;
  const mid = Math.floor(n / 2);
  return n % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

export function computeZoneBenchmarks(
  properties: Property[],
  regions: RegionItem[],
  lang: Language,
  opts: {
    category: 'all' | PropertyCategory;
    transactionType: 'all' | TransactionType;
    deedType: 'all' | DeedType;
  },
): ZoneBenchmarkRow[] {
  const filtered = properties.filter((p) => {
    if (p.moderationStatus === 'hidden') return false;
    if (opts.category !== 'all' && p.category !== opts.category) return false;
    if (opts.transactionType !== 'all' && p.transactionType !== opts.transactionType) return false;
    if (opts.deedType !== 'all' && p.deedType !== opts.deedType) return false;
    return getPricePerSqm(p) !== null;
  });

  const grouped = new Map<string, number[]>();
  for (const prop of filtered) {
    const psm = getPricePerSqm(prop);
    if (psm === null) continue;
    const arr = grouped.get(prop.regionId) || [];
    arr.push(psm);
    grouped.set(prop.regionId, arr);
  }

  const rows: ZoneBenchmarkRow[] = [];
  for (const [regionId, values] of grouped.entries()) {
    values.sort((a, b) => a - b);
    const count = values.length;
    const avg = values.reduce((acc, v) => acc + v, 0) / count;
    rows.push({
      regionId,
      regionName: getRegionLabel(regions, regionId, lang),
      count,
      medianPerSqm: count >= 2 ? calcMedian(values) : null,
      avgPerSqm: count >= 2 ? avg : null,
      minPerSqm: values[0],
      maxPerSqm: values[values.length - 1],
    });
  }

  rows.sort((a, b) => b.count - a.count || (b.medianPerSqm ?? 0) - (a.medianPerSqm ?? 0));
  return rows;
}

export function computeFairValue(
  property: Property,
  allProperties: Property[],
): FairValueComparison | null {
  const listingPerSqm = getPricePerSqm(property);
  if (listingPerSqm === null) return null;

  const peers = allProperties
    .filter(
      (p) =>
        p.moderationStatus !== 'hidden' &&
        p.regionId === property.regionId &&
        p.category === property.category &&
        p.transactionType === property.transactionType &&
        getPricePerSqm(p) !== null,
    )
    .map((p) => getPricePerSqm(p) as number)
    .sort((a, b) => a - b);

  // Need at least 2 peers in the same zone/category/deal type for an honest median
  if (peers.length < 2) return null;

  const zoneMedianPerSqm = calcMedian(peers);
  if (zoneMedianPerSqm <= 0) return null;

  const diffPct = ((listingPerSqm - zoneMedianPerSqm) / zoneMedianPerSqm) * 100;
  const band: FairValueComparison['band'] =
    diffPct <= -8 ? 'below' : diffPct >= 8 ? 'above' : 'fair';

  return {
    listingPerSqm,
    zoneMedianPerSqm,
    sampleCount: peers.length,
    diffPct,
    band,
  };
}

/* ============================================================
   2. Buyer Demand Auto-Matching Engine
   ============================================================ */

export interface DemandMatchResult {
  property: Property;
  score: number;
  matchedCriteria: string[];
  missingCriteria: string[];
}

export function matchListingsToDemand(
  demand: BuyerRequest,
  listings: Property[],
  lang: Language,
): DemandMatchResult[] {
  const ar = lang === 'ar';
  const results: DemandMatchResult[] = [];

  for (const p of listings) {
    if (p.moderationStatus === 'hidden') continue;
    if (p.status === 'closed') continue;
    // Hard match on category & deal type so results are genuinely relevant
    if (p.category !== demand.category || p.transactionType !== demand.transactionType) {
      continue;
    }

    let points = 0;
    let totalWeight = 0;
    const matchedCriteria: string[] = [];
    const missingCriteria: string[] = [];

    // Region (25 pts)
    totalWeight += 25;
    if (p.regionId === demand.regionId) {
      points += 25;
      matchedCriteria.push(ar ? 'المنطقة مطابقة' : 'Zone match');
    } else {
      missingCriteria.push(ar ? 'منطقة مختلفة' : 'Different zone');
    }

    // Budget (30 pts — partial if within +15% of max)
    totalWeight += 30;
    if (p.priceUsd >= demand.minPriceUsd && p.priceUsd <= demand.maxPriceUsd) {
      points += 30;
      matchedCriteria.push(ar ? 'ضمن الميزانية' : 'In budget');
    } else if (demand.maxPriceUsd > 0 && p.priceUsd <= demand.maxPriceUsd * 1.15 && p.priceUsd >= demand.minPriceUsd * 0.85) {
      points += 15;
      missingCriteria.push(ar ? 'قريب من الميزانية (±15%)' : 'Near budget (±15%)');
    } else {
      missingCriteria.push(ar ? 'خارج الميزانية' : 'Outside budget');
    }

    // Area (15 pts)
    if (demand.minAreaSqm > 0) {
      totalWeight += 15;
      if (p.areaSqm >= demand.minAreaSqm) {
        points += 15;
        matchedCriteria.push(ar ? `مساحة ≥ ${demand.minAreaSqm} م²` : `Area ≥ ${demand.minAreaSqm} m²`);
      } else if (p.areaSqm >= demand.minAreaSqm * 0.88) {
        points += 7;
        missingCriteria.push(ar ? `أقل بقليل من ${demand.minAreaSqm} م²` : `Slightly under ${demand.minAreaSqm} m²`);
      } else {
        missingCriteria.push(ar ? `المساحة أقل من ${demand.minAreaSqm} م²` : `Area under ${demand.minAreaSqm} m²`);
      }
    }

    // Rooms (10 pts)
    if (typeof demand.minRooms === 'number' && demand.minRooms > 0) {
      totalWeight += 10;
      if ((p.rooms || 0) >= demand.minRooms) {
        points += 10;
        matchedCriteria.push(ar ? `${demand.minRooms}+ غرف` : `${demand.minRooms}+ rooms`);
      } else {
        missingCriteria.push(ar ? `أقل من ${demand.minRooms} غرف` : `Fewer than ${demand.minRooms} rooms`);
      }
    }

    // Preferred deed (10 pts)
    if (demand.preferredDeeds && demand.preferredDeeds.length > 0) {
      totalWeight += 10;
      if (demand.preferredDeeds.includes(p.deedType)) {
        points += 10;
        matchedCriteria.push(DEED_LABELS[p.deedType][lang]);
      } else {
        missingCriteria.push(
          ar ? `الطابو: ${DEED_LABELS[p.deedType].ar}` : `Deed: ${DEED_LABELS[p.deedType].en}`,
        );
      }
    }

    // Required utilities / features (10 pts proportional)
    if (demand.requiredFeatures && demand.requiredFeatures.length > 0) {
      totalWeight += 10;
      const pFeats = p.features || [];
      const hit = demand.requiredFeatures.filter((f) => pFeats.includes(f));
      const miss = demand.requiredFeatures.filter((f) => !pFeats.includes(f));
      points += (hit.length / demand.requiredFeatures.length) * 10;
      for (const f of hit) {
        matchedCriteria.push(FEATURE_LABELS[f][lang]);
      }
      for (const f of miss) {
        missingCriteria.push(FEATURE_LABELS[f][lang]);
      }
    }

    const score = totalWeight > 0 ? Math.round((points / totalWeight) * 100) : 0;
    if (score >= 45) {
      results.push({
        property: p,
        score,
        matchedCriteria,
        missingCriteria,
      });
    }
  }

  results.sort((a, b) => b.score - a.score || a.property.priceUsd - b.property.priceUsd);
  return results.slice(0, 12);
}

/* ============================================================
   3. Syrian Off-Grid Utility Readiness Indicator
   ============================================================ */

export interface OffGridReadiness {
  score: number; // 0..100
  level: 'high' | 'medium' | 'basic';
  present: PropertyFeatureKey[];
  missing: PropertyFeatureKey[];
}

const OFF_GRID_WEIGHTS: Record<PropertyCategory, { key: PropertyFeatureKey; weight: number }[]> = {
  residential: [
    { key: 'solar_power', weight: 30 },
    { key: 'inverter', weight: 25 },
    { key: 'water_tank', weight: 20 },
    { key: 'heating', weight: 15 },
    { key: 'elevator', weight: 10 },
  ],
  commercial: [
    { key: 'three_phase', weight: 30 },
    { key: 'solar_power', weight: 25 },
    { key: 'inverter', weight: 20 },
    { key: 'water_tank', weight: 15 },
    { key: 'ready_license', weight: 10 },
  ],
  land: [
    { key: 'paved_road', weight: 30 },
    { key: 'well', weight: 25 },
    { key: 'three_phase', weight: 20 },
    { key: 'fenced', weight: 15 },
    { key: 'ready_license', weight: 10 },
  ],
};

export function computeOffGridReadiness(property: Property): OffGridReadiness {
  const specs = OFF_GRID_WEIGHTS[property.category];
  const feats = new Set(property.features || []);
  let total = 0;
  const present: PropertyFeatureKey[] = [];
  const missing: PropertyFeatureKey[] = [];

  for (const item of specs) {
    if (feats.has(item.key)) {
      total += item.weight;
      present.push(item.key);
    } else {
      missing.push(item.key);
    }
  }

  const level: OffGridReadiness['level'] =
    total >= 70 ? 'high' : total >= 35 ? 'medium' : 'basic';

  return { score: total, level, present, missing };
}

/* ============================================================
   4. Syrian Legal Deed Verification Checklists
   ============================================================ */

export interface DeedCheckItem {
  id: string;
  labelAr: string;
  labelEn: string;
}

export const DEED_CHECKLISTS: Record<DeedType, DeedCheckItem[]> = {
  green_tabu: [
    {
      id: 'tabu_extract',
      labelAr: 'بيان قيد عقاري حديث (لا يتجاوز 15 يوماً) من المصالح العقارية',
      labelEn: 'Recent Land Registry extract (within 15 days)',
    },
    {
      id: 'encumbrance',
      labelAr: 'خلو الصحيفة العقارية من الرهون أو الحجوزات أو إشارات الدعاوى',
      labelEn: 'Clear record free of liens, freezes, or litigation notices',
    },
    {
      id: 'tax_clearance',
      labelAr: 'براءة ذمة مالية وضريبة بيوع عقارية مسددة',
      labelEn: 'Tax clearance and transfer fee assessment verified',
    },
    {
      id: 'id_match',
      labelAr: 'مطابقة هوية المالك الحقيقي أو الوكالة الخاصة غير القابلة للعزل',
      labelEn: 'Verify owner ID or notarized irrevocable Power of Attorney',
    },
    {
      id: 'boundary_check',
      labelAr: 'مطابقة المخطط المساحي والأمتار الفعلية على أرض الواقع',
      labelEn: 'Match cadastral floor plan with physical dimensions on site',
    },
  ],
  court_ruling: [
    {
      id: 'final_degree',
      labelAr: 'اكتساب الحكم الدرجة القطعية (مذيل بعبارة قطعي)',
      labelEn: 'Confirm ruling is final and non-appealable',
    },
    {
      id: 'exec_file',
      labelAr: 'التحقق من رقم القرار والسجل لدى دائرة التنفيذ المختصة',
      labelEn: 'Verify decision number in the competent Execution Office',
    },
    {
      id: 'prev_transfers',
      labelAr: 'مراجعة تسلسل التنازلات السابقة وإثبات عدم تكرار البيع',
      labelEn: 'Audit prior transfer chain to rule out duplicate sales',
    },
    {
      id: 'lawyer_review',
      labelAr: 'مراجعة محامٍ عقاري قبل دفع أي عربون',
      labelEn: 'Independent real estate lawyer review before deposit',
    },
    {
      id: 'utility_bills',
      labelAr: 'تصفية فواتير الكهرباء والمياه والبلدية',
      labelEn: 'Settle electricity, water, and municipality dues',
    },
  ],
  notary: [
    {
      id: 'poa_registry',
      labelAr: 'التحقق من سريان الوكالة لدى الكاتب بالعدل وعدم عزلها',
      labelEn: 'Verify Notary POA is active and unrevoked',
    },
    {
      id: 'base_deed',
      labelAr: 'مطابقة الوكالة مع أصل سند الملكية (طابو / حكم محكمة)',
      labelEn: 'Cross-check POA against the underlying title deed',
    },
    {
      id: 'seller_consent',
      labelAr: 'التثبت من صفة الموقعين وموافقة الورثة إن وجدوا',
      labelEn: 'Confirm signatory authority and heirs consent if applicable',
    },
    {
      id: 'witnesses',
      labelAr: 'توثيق العقد وتحديد آلية التسليم وموعد نقل الملكية',
      labelEn: 'Specify handover date and title transfer milestone',
    },
  ],
  share_deed: [
    {
      id: 'exact_shares',
      labelAr: 'حساب دقيق لعدد الأسهم من أصل 2400 سهم ومقابلتها بالمساحة',
      labelEn: 'Confirm exact share count out of 2400 and equivalent m²',
    },
    {
      id: 'partition_map',
      labelAr: 'مخطط إفراز/تقسيم واضح يحدد الشقة أو المحل المتفق عليه',
      labelEn: 'Clear partition agreement identifying the exact unit',
    },
    {
      id: 'co_owner_check',
      labelAr: 'التحقق من عدم وجود إشارة دعوى إزالة شيوع أو اعتراض شركاء',
      labelEn: 'Verify no partition lawsuits or co-owner objections',
    },
    {
      id: 'utility_meter',
      labelAr: 'التثبت من وجود عداد كهرباء ومياه مستقل للعقار',
      labelEn: 'Confirm independent electricity and water meters',
    },
  ],
  agricultural: [
    {
      id: 'zoning_status',
      labelAr: 'مراجعة المخطط التنظيمي للبلدية ومعرفة الصفة الزراعية/السكنية',
      labelEn: 'Check municipal master plan and zoning restrictions',
    },
    {
      id: 'building_permit',
      labelAr: 'التحقق من إمكانية التسوير أو الترخيص وأحكام التراجع',
      labelEn: 'Confirm fencing/building allowance and setback rules',
    },
    {
      id: 'water_rights',
      labelAr: 'إثبات ترخيص البئر أو حقوق الري وموسمية المياه',
      labelEn: 'Verify well permit or irrigation water rights',
    },
    {
      id: 'road_easement',
      labelAr: 'التأكد من طريق قانوني معبد أو حق مرور مسجل',
      labelEn: 'Confirm legal road access or recorded easement',
    },
  ],
  other: [
    {
      id: 'origin_doc',
      labelAr: 'فحص أصل الوثيقة لدى محامٍ عقاري مختص',
      labelEn: 'Inspect original document with a qualified property lawyer',
    },
    {
      id: 'identity_check',
      labelAr: 'التحقق من هوية البائع وتسلسل الحيازة الفعلية',
      labelEn: 'Verify seller identity and continuous possession chain',
    },
    {
      id: 'dues_check',
      labelAr: 'تصفية كافة المستحقات المالية والخدمية قبل التسليم',
      labelEn: 'Clear all outstanding utility and local dues before handover',
    },
  ],
};

/* ============================================================
   5. WhatsApp Brochure & Daily Group Digest Formatters
   ============================================================ */

export function buildBrochureText(params: {
  property: Property;
  lang: Language;
  regions: RegionItem[];
  showSyp: boolean;
  sypRate: number;
  includePrice: boolean;
  brandingOffice: Office;
  useOriginalOffice: boolean;
}): string {
  const {
    property,
    lang,
    regions,
    showSyp,
    sypRate,
    includePrice,
    brandingOffice,
    useOriginalOffice,
  } = params;
  const ar = lang === 'ar';
  const regionName = getRegionLabel(regions, property.regionId, lang);
  const contactName = useOriginalOffice ? property.ownerOfficeName : brandingOffice.officeName;
  const contactHandle = useOriginalOffice ? property.ownerHandle : brandingOffice.handle;
  const contactPhone = useOriginalOffice ? property.ownerWhatsapp : brandingOffice.whatsappNumber;
  const psm = getPricePerSqm(property);
  const featText = (property.features || [])
    .slice(0, 6)
    .map((f) => FEATURE_LABELS[f as PropertyFeatureKey]?.[lang] || f)
    .join(ar ? ' · ' : ' · ');

  if (ar) {
    const lines = [
      `🏢 *${property.title}*`,
      `🔖 الرمز: ${property.refCode} | ${CATEGORY_LABELS[property.category].ar} (${TRANSACTION_LABELS[property.transactionType].ar})`,
      `📍 الموقع: ${regionName} — ${property.zoneLabel}`,
      `📐 المساحة: ${property.areaSqm} م²${property.rooms ? ` | ${property.rooms} غرف` : ''}${property.bathrooms ? ` | ${property.bathrooms} حمام` : ''}${property.floor ? ` | ${property.floor}` : ''}`,
      `📜 الملكية: ${DEED_LABELS[property.deedType].ar}`,
      `📌 الحالة: ${STATUS_LABELS[property.status].ar}`,
    ];
    if (includePrice) {
      lines.push(
        `💰 السعر: ${formatUsd(property.priceUsd)}${psm ? ` (${formatUsd(Math.round(psm))}/م²)` : ''}`,
      );
      if (showSyp) {
        lines.push(`≈ ${formatSyp(property.priceUsd, sypRate)} ل.س`);
      }
    }
    if (featText) {
      lines.push(`⚡ المزايا: ${featText}`);
    }
    if (property.description) {
      lines.push('', property.description.slice(0, 260));
    }
    lines.push(
      '',
      `━━━━━━━━━━━━━━━`,
      `📞 للتواصل والمعاينة: *${contactName}*`,
      `واتساب: ${contactPhone}`,
      `معرّف الشبكة: ${contactHandle}`,
    );
    return lines.join('\n');
  }

  const lines = [
    `🏢 *${property.title}*`,
    `🔖 Ref: ${property.refCode} | ${CATEGORY_LABELS[property.category].en} (${TRANSACTION_LABELS[property.transactionType].en})`,
    `📍 Location: ${regionName} — ${property.zoneLabel}`,
    `📐 Area: ${property.areaSqm} m²${property.rooms ? ` | ${property.rooms} rooms` : ''}${property.bathrooms ? ` | ${property.bathrooms} baths` : ''}${property.floor ? ` | Floor: ${property.floor}` : ''}`,
    `📜 Deed: ${DEED_LABELS[property.deedType].en}`,
    `📌 Status: ${STATUS_LABELS[property.status].en}`,
  ];
  if (includePrice) {
    lines.push(
      `💰 Price: ${formatUsd(property.priceUsd)}${psm ? ` (${formatUsd(Math.round(psm))}/m²)` : ''}`,
    );
    if (showSyp) {
      lines.push(`≈ ${formatSyp(property.priceUsd, sypRate)} SYP`);
    }
  }
  if (featText) {
    lines.push(`⚡ Utilities: ${featText}`);
  }
  if (property.description) {
    lines.push('', property.description.slice(0, 260));
  }
  lines.push(
    '',
    `━━━━━━━━━━━━━━━`,
    `📞 Contact & Viewing: *${contactName}*`,
    `WhatsApp: ${contactPhone}`,
    `Network Handle: ${contactHandle}`,
  );
  return lines.join('\n');
}

export function buildGroupDigestText(params: {
  listings: Property[];
  office: Office;
  lang: Language;
  regions: RegionItem[];
  showSyp: boolean;
  sypRate: number;
  headerNote?: string;
}): string {
  const { listings, office, lang, regions, showSyp, sypRate, headerNote } = params;
  const ar = lang === 'ar';
  const today = new Date().toLocaleDateString(ar ? 'ar-SY' : 'en-GB');
  const lines: string[] = [];

  if (ar) {
    lines.push(`📋 *نشرة عقاري عندك اليومية — ${today}*`);
    if (headerNote?.trim()) lines.push(headerNote.trim());
    lines.push(`مشاركة: *${office.officeName}* (${office.handle})`, '');
    listings.forEach((p, idx) => {
      const regionName = getRegionLabel(regions, p.regionId, lang);
      const psm = getPricePerSqm(p);
      lines.push(
        `${idx + 1}. *${p.title}* (${p.refCode})`,
        `   ${CATEGORY_LABELS[p.category].ar} · ${TRANSACTION_LABELS[p.transactionType].ar} · ${regionName} — ${p.zoneLabel}`,
        `   ${p.areaSqm} م² · ${DEED_LABELS[p.deedType].ar} · *${formatUsd(p.priceUsd)}*${psm ? ` (${formatUsd(Math.round(psm))}/م²)` : ''}${showSyp ? ` ≈ ${formatSyp(p.priceUsd, sypRate)} ل.س` : ''}`,
        '',
      );
    });
    lines.push(`━━━━━━━━━━━━━━━`, `📞 للاستفسار والتنسيق عبر واتساب: ${office.whatsappNumber}`);
    return lines.join('\n');
  }

  lines.push(`📋 *3aqar.app Daily Digest — ${today}*`);
  if (headerNote?.trim()) lines.push(headerNote.trim());
  lines.push(`Shared by: *${office.officeName}* (${office.handle})`, '');
  listings.forEach((p, idx) => {
    const regionName = getRegionLabel(regions, p.regionId, lang);
    const psm = getPricePerSqm(p);
    lines.push(
      `${idx + 1}. *${p.title}* (${p.refCode})`,
      `   ${CATEGORY_LABELS[p.category].en} · ${TRANSACTION_LABELS[p.transactionType].en} · ${regionName} — ${p.zoneLabel}`,
      `   ${p.areaSqm} m² · ${DEED_LABELS[p.deedType].en} · *${formatUsd(p.priceUsd)}*${psm ? ` (${formatUsd(Math.round(psm))}/m²)` : ''}${showSyp ? ` ≈ ${formatSyp(p.priceUsd, sypRate)} SYP` : ''}`,
      '',
    );
  });
  lines.push(`━━━━━━━━━━━━━━━`, `📞 Inquire via WhatsApp: ${office.whatsappNumber}`);
  return lines.join('\n');
}

export function buildDemandWhatsappUrl(
  demand: BuyerRequest,
  callingOffice: Office,
  lang: Language,
  regions: RegionItem[],
): string {
  const phone = normalizeWhatsappPhone(demand.ownerWhatsapp).replace(/^\+/, '');
  const regionName = getRegionLabel(regions, demand.regionId, lang);
  const msg =
    lang === 'ar'
      ? `مرحباً ${demand.ownerOfficeName}، نتواصل معكم من مكتب ${callingOffice.officeName} (${callingOffice.handle}) عبر منصة عقاري عندك بخصوص طلب المشتري (${demand.refCode}) — ${CATEGORY_LABELS[demand.category].ar} (${TRANSACTION_LABELS[demand.transactionType].ar}) في ${regionName} بميزانية ${formatUsd(demand.minPriceUsd)} - ${formatUsd(demand.maxPriceUsd)}. لدينا عرض مطابق نود التنسيق حوله.`
      : `Hello ${demand.ownerOfficeName}, contacting you from ${callingOffice.officeName} (${callingOffice.handle}) via 3aqar.app regarding buyer demand (${demand.refCode}) — ${CATEGORY_LABELS[demand.category].en} (${TRANSACTION_LABELS[demand.transactionType].en}) in ${regionName}, budget ${formatUsd(demand.minPriceUsd)}–${formatUsd(demand.maxPriceUsd)}. We have a matching option to coordinate.`;
  return `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;
}
