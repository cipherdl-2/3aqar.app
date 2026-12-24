import React, { useEffect, useState } from 'react';
import { ImagePlus, Lock, Plus, Trash2, X } from 'lucide-react';
import {
  DeedType,
  Entitlement,
  Language,
  Property,
  PropertyCategory,
  PropertyFeatureKey,
  PropertyStatus,
  PropertyVisibility,
  RegionItem,
  TransactionType,
} from '../types';
import {
  CATEGORY_LABELS,
  DEED_LABELS,
  FEATURE_BY_CATEGORY,
  FEATURE_LABELS,
  STATUS_LABELS,
  TRANSACTION_LABELS,
} from '../lib/i18n';
import { LAUNCH_GOVERNORATE_ID, LAUNCH_TOWN_ID } from '../lib/regions';
import { SavePropertyInput } from '../lib/store';
import { compressImageToDataUrl, formatSyp, isRegionAllowed } from '../lib/utils';
import { parseFirestoreErrorMessage } from '../lib/firebase';

interface PropertyFormModalProps {
  open: boolean;
  editing: Property | null;
  lang: Language;
  regions: RegionItem[];
  entitlement: Entitlement | null;
  sypRate: number;
  onClose: () => void;
  onSave: (input: SavePropertyInput, editing: Property | null) => Promise<void>;
}

export function PropertyFormModal({
  open,
  editing,
  lang,
  regions,
  entitlement,
  sypRate,
  onClose,
  onSave,
}: PropertyFormModalProps) {
  const ar = lang === 'ar';
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<PropertyCategory>('residential');
  const [transactionType, setTransactionType] = useState<TransactionType>('sale');
  const [status, setStatus] = useState<PropertyStatus>('available');
  const [visibility, setVisibility] = useState<PropertyVisibility>('network');
  const [priceUsd, setPriceUsd] = useState('');
  const [areaSqm, setAreaSqm] = useState('');
  const [rooms, setRooms] = useState('');
  const [bathrooms, setBathrooms] = useState('');
  const [floor, setFloor] = useState('');
  const [frontageMeters, setFrontageMeters] = useState('');
  const [deedType, setDeedType] = useState<DeedType>('green_tabu');
  const [regionId, setRegionId] = useState(LAUNCH_TOWN_ID);
  const [zoneLabel, setZoneLabel] = useState('');
  const [addressText, setAddressText] = useState('');
  const [lat, setLat] = useState('');
  const [lng, setLng] = useState('');
  const [description, setDescription] = useState('');
  const [features, setFeatures] = useState<PropertyFeatureKey[]>([]);
  const [images, setImages] = useState<string[]>([]);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editing) {
      setTitle(editing.title);
      setCategory(editing.category);
      setTransactionType(editing.transactionType);
      setStatus(editing.status);
      setVisibility(editing.visibility);
      setPriceUsd(String(editing.priceUsd));
      setAreaSqm(String(editing.areaSqm));
      setRooms(editing.rooms !== undefined ? String(editing.rooms) : '');
      setBathrooms(editing.bathrooms !== undefined ? String(editing.bathrooms) : '');
      setFloor(editing.floor || '');
      setFrontageMeters(editing.frontageMeters !== undefined ? String(editing.frontageMeters) : '');
      setDeedType(editing.deedType);
      setRegionId(editing.regionId);
      setZoneLabel(editing.zoneLabel);
      setAddressText(editing.addressText);
      setLat(editing.coordinates ? String(editing.coordinates.lat) : '');
      setLng(editing.coordinates ? String(editing.coordinates.lng) : '');
      setDescription(editing.description);
      setFeatures((editing.features || []) as PropertyFeatureKey[]);
      setImages(editing.images || []);
    } else {
      setTitle('');
      setCategory('residential');
      setTransactionType('sale');
      setStatus('available');
      setVisibility('network');
      setPriceUsd('');
      setAreaSqm('');
      setRooms('');
      setBathrooms('');
      setFloor('');
      setFrontageMeters('');
      setDeedType('green_tabu');
      setRegionId(LAUNCH_TOWN_ID);
      setZoneLabel('');
      setAddressText('');
      setLat('');
      setLng('');
      setDescription('');
      setFeatures([]);
      setImages([]);
    }
    setImageUrlInput('');
  }, [open, editing]);

  if (!open) return null;

  const selectableRegions = regions.filter((r) => r.level === 'town');

  const toggleFeature = (key: PropertyFeatureKey) => {
    setFeatures((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
    );
  };

  const handleAddImageUrl = () => {
    const url = imageUrlInput.trim();
    if (!url) return;
    if (images.length >= 6) {
      setError(ar ? 'الحد الأقصى 6 صور لكل عقار.' : 'Maximum 6 images per listing.');
      return;
    }
    if (!/^https?:\/\//i.test(url)) {
      setError(ar ? 'يرجى إدخال رابط صورة يبدأ بـ https://' : 'Image URL must start with https://');
      return;
    }
    setImages((prev) => [...prev, url]);
    setImageUrlInput('');
    setError(null);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setError(null);
    const remaining = 6 - images.length;
    if (remaining <= 0) {
      setError(ar ? 'الحد الأقصى 6 صور لكل عقار.' : 'Maximum 6 images per listing.');
      return;
    }
    try {
      const next: string[] = [];
      for (let i = 0; i < Math.min(files.length, remaining); i++) {
        const compressed = await compressImageToDataUrl(files[i], 780, 0.62);
        next.push(compressed);
      }
      setImages((prev) => [...prev, ...next]);
    } catch {
      setError(ar ? 'تعذرت قراءة الصورة المختارة.' : 'Could not process the selected image.');
    }
    e.target.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (title.trim().length < 3) {
      setError(ar ? 'عنوان العقار يجب أن يكون 3 أحرف على الأقل.' : 'Title must be at least 3 characters.');
      return;
    }
    const priceNum = Number(priceUsd);
    const areaNum = Number(areaSqm);
    if (!Number.isFinite(priceNum) || priceNum < 0) {
      setError(ar ? 'يرجى إدخال سعر صحيح بالدولار.' : 'Enter a valid USD price.');
      return;
    }
    if (!Number.isFinite(areaNum) || areaNum <= 0) {
      setError(ar ? 'يرجى إدخال مساحة صحيحة بالمتر المربع.' : 'Enter a valid area in square meters.');
      return;
    }
    if (zoneLabel.trim().length < 2) {
      setError(ar ? 'يرجى تحديد الحي أو الشارع الفرعي.' : 'Please enter the neighborhood or street label.');
      return;
    }

    const chosenRegion = regions.find((r) => r.id === regionId);
    if (chosenRegion && !isRegionAllowed(chosenRegion, entitlement)) {
      setError(
        ar
          ? 'هذه المنطقة مقفلة ضمن باقتك الحالية. اختر عربين أو راجع الإدارة.'
          : 'This region is locked by your current plan. Select Arbin or contact admin.',
      );
      return;
    }

    let coordinates: { lat: number; lng: number } | undefined;
    if (lat.trim() && lng.trim()) {
      const latNum = Number(lat);
      const lngNum = Number(lng);
      if (
        Number.isFinite(latNum) &&
        Number.isFinite(lngNum) &&
        latNum >= 32 &&
        latNum <= 37.5 &&
        lngNum >= 35.5 &&
        lngNum <= 42.5
      ) {
        coordinates = { lat: latNum, lng: lngNum };
      } else {
        setError(
          ar
            ? 'الإحداثيات يجب أن تقع داخل حدود سوريا (خط عرض 32–37.5 وخط طول 35.5–42.5).'
            : 'Coordinates must fall within Syria bounds (lat 32–37.5, lng 35.5–42.5).',
        );
        return;
      }
    }

    setSaving(true);
    try {
      await onSave(
        {
          visibility,
          title,
          description,
          category,
          transactionType,
          status,
          priceUsd: priceNum,
          areaSqm: areaNum,
          rooms: rooms.trim() ? Number(rooms) : undefined,
          bathrooms: bathrooms.trim() ? Number(bathrooms) : undefined,
          floor: floor.trim() || undefined,
          frontageMeters: frontageMeters.trim() ? Number(frontageMeters) : undefined,
          deedType,
          features,
          governorateId: LAUNCH_GOVERNORATE_ID,
          regionId,
          zoneLabel,
          addressText,
          coordinates,
          images,
        },
        editing,
      );
      onClose();
    } catch (err) {
      setError(parseFirestoreErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const pricePreview = Number(priceUsd);
  const categoryFeatures = FEATURE_BY_CATEGORY[category];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-[2px] p-4 animate-backdrop-in">
      <div className="absolute inset-0" onClick={onClose} aria-hidden="true" />
      <div className="relative z-10 w-full max-w-3xl max-h-[92vh] bg-surface rounded-xl border border-line shadow-xl flex flex-col overflow-hidden animate-modal-in">
        <div className="px-6 py-4 border-b border-line flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-ink">
              {editing
                ? ar
                  ? 'تعديل بيانات العقار'
                  : 'Edit Listing'
                : ar
                  ? 'إضافة عقار جديد لمكتبك'
                  : 'Add New Office Listing'}
            </h2>
            <p className="text-xs text-subtle mt-0.5 flex items-center gap-1">
              <Lock className="w-3 h-3 text-lock" />
              {ar
                ? 'سيتم ربط وقفل هذا العقار باسم مكتبك تلقائياً.'
                : 'This listing will be automatically locked to your office.'}
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label={ar ? 'إغلاق' : 'Close'}
            className="w-9 h-9 rounded-md border border-line hover:bg-surface-muted flex items-center justify-center text-muted cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto p-6 space-y-6 flex-1">
          {error && (
            <div className="p-3 rounded-md bg-danger-surface border border-danger/25 text-xs text-on-danger-surface">
              {error}
            </div>
          )}

          {/* Category & Transaction Segmented Controls */}
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-ink mb-1.5">
                {ar ? 'نوع العقار *' : 'Property Category *'}
              </label>
              <div className="grid grid-cols-3 gap-1 p-1 bg-surface-muted rounded-md">
                {(['residential', 'commercial', 'land'] as PropertyCategory[]).map((cat) => (
                  <button
                    type="button"
                    key={cat}
                    onClick={() => setCategory(cat)}
                    className={`py-2 text-xs font-medium rounded transition-colors cursor-pointer ${
                      category === cat
                        ? 'bg-surface text-ink border border-line shadow-sm'
                        : 'text-muted hover:text-ink'
                    }`}
                  >
                    {CATEGORY_LABELS[cat][lang]}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-ink mb-1.5">
                {ar ? 'نوع العرض *' : 'Transaction Type *'}
              </label>
              <div className="grid grid-cols-2 gap-1 p-1 bg-surface-muted rounded-md">
                {(['sale', 'lease'] as TransactionType[]).map((tx) => (
                  <button
                    type="button"
                    key={tx}
                    onClick={() => setTransactionType(tx)}
                    className={`py-2 text-xs font-medium rounded transition-colors cursor-pointer ${
                      transactionType === tx
                        ? 'bg-surface text-ink border border-line shadow-sm'
                        : 'text-muted hover:text-ink'
                    }`}
                  >
                    {TRANSACTION_LABELS[tx][lang]}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Title & Price */}
          <div className="grid sm:grid-cols-12 gap-4">
            <div className="sm:col-span-7">
              <label className="block text-xs font-medium text-ink mb-1">
                {ar ? 'عنوان العقار *' : 'Listing Title *'}
              </label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={140}
                placeholder={
                  category === 'commercial'
                    ? ar
                      ? 'محل تجاري بواجهة عريضة على الشارع العام'
                      : 'Ground-floor showroom on main street'
                    : category === 'land'
                      ? ar
                        ? 'أرض سكنية مفرزة صالحة للبناء'
                        : 'Serviced residential land parcel'
                      : ar
                        ? 'شقة مشمسة 3 غرف وصالون مع طاقة شمسية'
                        : 'Sunlit 3-bedroom apartment with solar power'
                }
                className="w-full px-3 py-2.5 text-sm bg-surface border border-line rounded-md focus:border-brand focus:outline-none"
              />
            </div>

            <div className="sm:col-span-5">
              <div className="flex items-center justify-between gap-2 mb-1">
                <label className="block text-xs font-medium text-ink">
                  {ar ? 'السعر (USD) *' : 'Price (USD) *'}
                </label>
                {Number.isFinite(pricePreview) && pricePreview > 0 && (
                  <span className="font-mono text-[11px] text-on-brand-surface tabular-nums" dir="ltr">
                    ≈ {formatSyp(pricePreview, sypRate)} SYP
                  </span>
                )}
              </div>
              <input
                required
                type="number"
                min={0}
                dir="ltr"
                value={priceUsd}
                onChange={(e) => setPriceUsd(e.target.value)}
                placeholder="45000"
                className="w-full px-3 py-2.5 text-sm font-mono bg-surface border border-line rounded-md focus:border-brand focus:outline-none text-start"
              />
            </div>
          </div>

          {/* Numeric Specs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-medium text-ink mb-1">
                {ar ? 'المساحة (م²) *' : 'Area (m²) *'}
              </label>
              <input
                required
                type="number"
                min={1}
                dir="ltr"
                value={areaSqm}
                onChange={(e) => setAreaSqm(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-surface border border-line rounded-md focus:border-brand focus:outline-none text-start"
              />
            </div>

            {category !== 'land' && (
              <>
                <div>
                  <label className="block text-xs font-medium text-ink mb-1">
                    {ar ? 'الغرف' : 'Rooms'}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    dir="ltr"
                    value={rooms}
                    onChange={(e) => setRooms(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono bg-surface border border-line rounded-md focus:border-brand focus:outline-none text-start"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-ink mb-1">
                    {ar ? 'الحمامات' : 'Bathrooms'}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    dir="ltr"
                    value={bathrooms}
                    onChange={(e) => setBathrooms(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono bg-surface border border-line rounded-md focus:border-brand focus:outline-none text-start"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-ink mb-1">
                    {ar ? 'الطابق' : 'Floor'}
                  </label>
                  <input
                    value={floor}
                    onChange={(e) => setFloor(e.target.value)}
                    maxLength={40}
                    placeholder={ar ? 'الثاني / أرضي' : '2nd / Ground'}
                    className="w-full px-3 py-2 text-sm bg-surface border border-line rounded-md focus:border-brand focus:outline-none"
                  />
                </div>
              </>
            )}

            {category !== 'residential' && (
              <div>
                <label className="block text-xs font-medium text-ink mb-1">
                  {ar ? 'الواجهة (م)' : 'Frontage (m)'}
                </label>
                <input
                  type="number"
                  min={0}
                  dir="ltr"
                  value={frontageMeters}
                  onChange={(e) => setFrontageMeters(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono bg-surface border border-line rounded-md focus:border-brand focus:outline-none text-start"
                />
              </div>
            )}
          </div>

          {/* Deed, Status, Visibility */}
          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-ink mb-1">
                {ar ? 'نوع الملكية / الوثيقة' : 'Deed Type'}
              </label>
              <select
                value={deedType}
                onChange={(e) => setDeedType(e.target.value as DeedType)}
                className="w-full px-3 py-2 text-sm bg-surface border border-line rounded-md focus:border-brand focus:outline-none"
              >
                {(Object.keys(DEED_LABELS) as DeedType[]).map((d) => (
                  <option key={d} value={d}>
                    {DEED_LABELS[d][lang]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-ink mb-1">
                {ar ? 'الحالة' : 'Status'}
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as PropertyStatus)}
                className="w-full px-3 py-2 text-sm bg-surface border border-line rounded-md focus:border-brand focus:outline-none"
              >
                {(['available', 'reserved', 'closed'] as PropertyStatus[]).map((s) => (
                  <option key={s} value={s}>
                    {STATUS_LABELS[s][lang]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-ink mb-1">
                {ar ? 'الظهور للشبكة' : 'Visibility'}
              </label>
              <select
                value={visibility}
                onChange={(e) => setVisibility(e.target.value as PropertyVisibility)}
                className="w-full px-3 py-2 text-sm bg-surface border border-line rounded-md focus:border-brand focus:outline-none"
              >
                <option value="network">{ar ? 'منشور لجميع المكاتب' : 'Shared with network'}</option>
                <option value="draft">{ar ? 'مسودة خاصة بمكتبي' : 'Private office draft'}</option>
              </select>
            </div>
          </div>

          {/* Location Panel */}
          <div className="bg-canvas border border-line rounded-lg p-4 space-y-3">
            <h3 className="text-sm font-bold text-ink">
              {ar ? 'الموقع والمنطقة' : 'Location & Zone'}
            </h3>
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-ink mb-1">
                  {ar ? 'البلدة / المنطقة *' : 'Town / Region *'}
                </label>
                <select
                  value={regionId}
                  onChange={(e) => setRegionId(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-surface border border-line rounded-md focus:border-brand focus:outline-none"
                >
                  {selectableRegions.map((reg) => {
                    const allowed = isRegionAllowed(reg, entitlement);
                    return (
                      <option key={reg.id} value={reg.id} disabled={!allowed}>
                        {ar ? reg.nameAr : reg.nameEn}
                        {!allowed ? (ar ? ' (مقفلة بالباقة)' : ' (Plan Locked)') : ''}
                      </option>
                    );
                  })}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-ink mb-1">
                  {ar ? 'الحي / الشارع *' : 'Neighborhood / Street *'}
                </label>
                <input
                  required
                  value={zoneLabel}
                  onChange={(e) => setZoneLabel(e.target.value)}
                  maxLength={120}
                  placeholder={ar ? 'مثال: قرب الساحة / الشارع العام' : 'e.g. Near main square'}
                  className="w-full px-3 py-2 text-sm bg-surface border border-line rounded-md focus:border-brand focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-ink mb-1">
                {ar ? 'تفاصيل الوصول والمعالم القريبة' : 'Directions & Nearby Landmarks'}
              </label>
              <input
                value={addressText}
                onChange={(e) => setAddressText(e.target.value)}
                maxLength={280}
                className="w-full px-3 py-2 text-sm bg-surface border border-line rounded-md focus:border-brand focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-subtle mb-1">
                  {ar ? 'خط العرض (اختياري)' : 'Latitude (optional)'}
                </label>
                <input
                  dir="ltr"
                  value={lat}
                  onChange={(e) => setLat(e.target.value)}
                  placeholder="33.53"
                  className="w-full px-3 py-2 text-xs font-mono bg-surface border border-line rounded-md focus:border-brand focus:outline-none text-start"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-subtle mb-1">
                  {ar ? 'خط الطول (اختياري)' : 'Longitude (optional)'}
                </label>
                <input
                  dir="ltr"
                  value={lng}
                  onChange={(e) => setLng(e.target.value)}
                  placeholder="36.36"
                  className="w-full px-3 py-2 text-xs font-mono bg-surface border border-line rounded-md focus:border-brand focus:outline-none text-start"
                />
              </div>
            </div>
          </div>

          {/* Features */}
          <div className="pt-2">
            <h3 className="text-sm font-bold text-ink mb-2.5">
              {ar ? 'المزايا والمرافق' : 'Features & Utilities'}
            </h3>
            <div className="flex flex-wrap gap-2">
              {categoryFeatures.map((key) => {
                const active = features.includes(key);
                return (
                  <button
                    type="button"
                    key={key}
                    onClick={() => toggleFeature(key)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                      active
                        ? 'bg-brand-surface text-on-brand-surface border-brand/40'
                        : 'bg-surface text-muted border-line hover:border-brand/40'
                    }`}
                  >
                    {FEATURE_LABELS[key][lang]}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-medium text-ink mb-1">
              {ar ? 'وصف تفصيلي للعقار' : 'Detailed Description'}
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={2000}
              className="w-full px-3 py-2 text-sm bg-surface border border-line rounded-md focus:border-brand focus:outline-none resize-none"
            />
          </div>

          {/* Images */}
          <div className="pt-4 border-t border-line space-y-3">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-sm font-bold text-ink">
                {ar ? `صور العقار (${images.length}/6)` : `Photos (${images.length}/6)`}
              </h3>
              <span className="text-[11px] text-subtle">
                {ar ? 'يتم ضغط الصور تلقائياً قبل الحفظ' : 'Images are compressed before upload'}
              </span>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <label className="flex flex-col items-center justify-center gap-1.5 px-4 py-4 text-xs font-medium border border-dashed border-line hover:border-brand bg-canvas rounded-lg cursor-pointer text-ink transition-colors text-center">
                <ImagePlus className="w-5 h-5 text-brand" />
                <span>{ar ? 'رفع صورة من الجهاز' : 'Upload from device'}</span>
                <span className="text-[11px] text-subtle font-normal">
                  {ar ? 'حتى 6 صور · JPG / PNG / WebP' : 'Up to 6 photos · JPG / PNG / WebP'}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(e) => void handleFileUpload(e)}
                  className="hidden"
                />
              </label>

              <div className="bg-canvas border border-line rounded-lg p-3.5 flex flex-col justify-center gap-2">
                <span className="text-xs font-medium text-ink">
                  {ar ? 'أو أضف رابط صورة (HTTPS)' : 'Or paste HTTPS image URL'}
                </span>
                <div className="flex gap-2">
                  <input
                    dir="ltr"
                    value={imageUrlInput}
                    onChange={(e) => setImageUrlInput(e.target.value)}
                    placeholder="https://..."
                    className="flex-1 min-w-0 px-3 py-2 text-xs font-mono bg-surface border border-line rounded-md focus:border-brand focus:outline-none text-start"
                  />
                  <button
                    type="button"
                    onClick={handleAddImageUrl}
                    className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium bg-surface-muted hover:bg-line text-ink rounded-md whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    {ar ? 'إضافة' : 'Add'}
                  </button>
                </div>
              </div>
            </div>

            {images.length > 0 && (
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {images.map((src, i) => (
                  <div key={`${i}-${src.slice(0, 16)}`} className="relative aspect-square rounded-md overflow-hidden border border-line group">
                    <img src={src} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setImages((prev) => prev.filter((_, idx) => idx !== i))}
                      aria-label={ar ? 'حذف الصورة' : 'Remove photo'}
                      className="absolute top-1 end-1 w-6 h-6 bg-black/80 text-white rounded flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="sticky bottom-0 -mx-6 -mb-6 px-6 py-4 bg-surface border-t border-line flex flex-wrap items-center justify-between gap-3">
            <span className="text-[11px] text-subtle flex items-center gap-1.5">
              <Lock className="w-3 h-3 text-lock shrink-0" />
              {ar ? 'السعر يُحفظ بالدولار مع قفل الملكية لمكتبك.' : 'Saved in USD & locked to your office.'}
            </span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm text-muted hover:text-ink cursor-pointer"
              >
                {ar ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2.5 bg-brand hover:bg-brand-hover disabled:opacity-55 text-on-brand text-sm font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap"
              >
                {saving
                  ? ar
                    ? 'جارٍ الحفظ...'
                    : 'Saving...'
                  : editing
                    ? ar
                      ? 'حفظ التعديلات'
                      : 'Save Changes'
                    : ar
                      ? 'نشر العقار وربطه بمكتبي'
                      : 'Publish & Lock Listing'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
