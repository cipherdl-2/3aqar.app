import React, { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import { Building2, Check, Globe, Lock, LogOut, Palette, ShieldCheck, X } from 'lucide-react';
import { Language, Office, RegionItem } from '../types';
import { MEDIA } from '../lib/media';
import { APP_VERSION } from '../lib/i18n';
import { LAUNCH_GOVERNORATE_ID, LAUNCH_TOWN_ID } from '../lib/regions';
import { isValidHandleSlug, isValidWhatsappPhone, normalizeSlug, normalizeWhatsappPhone } from '../lib/utils';
import { checkHandleAvailable, registerOfficeAtomic } from '../lib/store';
import { parseFirestoreErrorMessage } from '../lib/firebase';

interface AuthGateProps {
  lang: Language;
  onToggleLang: () => void;
  onOpenAppearance: () => void;
  user: User | null;
  authLoading: boolean;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onOfficeCreated: (office: Office) => void;
  regions: RegionItem[];
}

export function AuthGate({
  lang,
  onToggleLang,
  onOpenAppearance,
  user,
  authLoading,
  onSignIn,
  onSignOut,
  onOfficeCreated,
  regions,
}: AuthGateProps) {
  const ar = lang === 'ar';
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Onboarding fields for newly signed-in office
  const [officeName, setOfficeName] = useState('');
  const [ownerName, setOwnerName] = useState(user?.displayName || '');
  const [rawSlug, setRawSlug] = useState('');
  const [whatsapp, setWhatsapp] = useState('+963');
  const [addressText, setAddressText] = useState('');
  const [townId, setTownId] = useState(LAUNCH_TOWN_ID);
  const [slugStatus, setSlugStatus] = useState<'idle' | 'checking' | 'available' | 'taken' | 'invalid'>('idle');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (user?.displayName && !ownerName) {
      setOwnerName(user.displayName);
    }
  }, [user, ownerName]);

  useEffect(() => {
    const slug = normalizeSlug(rawSlug);
    if (!slug) {
      setSlugStatus('idle');
      return;
    }
    if (!isValidHandleSlug(slug)) {
      setSlugStatus('invalid');
      return;
    }
    setSlugStatus('checking');
    const timer = window.setTimeout(async () => {
      try {
        const available = await checkHandleAvailable(slug);
        setSlugStatus(available ? 'available' : 'taken');
      } catch {
        setSlugStatus('idle');
      }
    }, 350);
    return () => window.clearTimeout(timer);
  }, [rawSlug]);

  const handleGoogleLogin = async () => {
    setAuthError(null);
    setSigningIn(true);
    try {
      await onSignIn();
    } catch (err) {
      setAuthError(parseFirestoreErrorMessage(err));
    } finally {
      setSigningIn(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setFormError(null);

    const slug = normalizeSlug(rawSlug);
    if (officeName.trim().length < 2) {
      setFormError(ar ? 'يرجى إدخال اسم المكتب العقاري.' : 'Please enter your office name.');
      return;
    }
    if (ownerName.trim().length < 2) {
      setFormError(ar ? 'يرجى إدخال اسم صاحب المكتب أو المسؤول.' : 'Please enter the contact person name.');
      return;
    }
    if (!isValidHandleSlug(slug)) {
      setFormError(
        ar
          ? 'معرّف @3aqar.app يجب أن يكون 3 إلى 32 حرفاً إنجليزياً أو رقماً بدون مسافات.'
          : 'The @3aqar.app username must be 3–32 lowercase letters, digits, dots, or hyphens.',
      );
      return;
    }
    if (slugStatus === 'taken') {
      setFormError(ar ? 'هذا المعرّف محجوز مسبقاً، اختر اسماً آخر.' : 'This handle is already claimed.');
      return;
    }
    if (!isValidWhatsappPhone(whatsapp)) {
      setFormError(
        ar
          ? 'يرجى إدخال رقم واتساب صحيح مع رمز الدولة (مثال: 963912345678+).'
          : 'Please enter a valid WhatsApp number with country code (e.g. +963912345678).',
      );
      return;
    }

    setSubmitting(true);
    try {
      const office = await registerOfficeAtomic({
        uid: user.uid,
        email: user.email || '',
        officeName,
        ownerName,
        handleSlug: slug,
        whatsappNumber: normalizeWhatsappPhone(whatsapp),
        governorateId: LAUNCH_GOVERNORATE_ID,
        townId,
        addressText,
        photoUrl: user.photoURL || undefined,
      });
      onOfficeCreated(office);
    } catch (err) {
      setFormError(parseFirestoreErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const launchTowns = regions.filter((r) => r.level === 'town' && !r.isLocked);

  const phoneLocalPart = whatsapp.startsWith('+963')
    ? whatsapp.slice(4)
    : whatsapp.replace(/^\+?963?/, '');

  const handlePhoneChange = (raw: string) => {
    const cleaned = raw.replace(/\s+/g, '');
    if (cleaned.startsWith('+963')) {
      setWhatsapp(`+963${cleaned.slice(4).replace(/\D/g, '')}`);
    } else if (cleaned.startsWith('00963')) {
      setWhatsapp(`+963${cleaned.slice(5).replace(/\D/g, '')}`);
    } else {
      setWhatsapp(`+963${cleaned.replace(/\D/g, '')}`);
    }
  };

  return (
    <div className="min-h-screen bg-canvas text-on-canvas flex flex-col">
      {/* Clean 3-zone top bar */}
      <header className="h-16 px-6 lg:px-10 bg-surface border-b border-line flex items-center justify-between gap-8 shrink-0">
        <div className="flex items-center gap-2.5 shrink-0">
          <img
            src={MEDIA.brandEmblem}
            alt={ar ? 'شعار عقاري عندك' : '3aqar.app icon'}
            className="w-8 h-8 rounded-md object-cover border border-ink/15 shrink-0"
          />
          <div className="leading-tight">
            <div className="text-base font-bold text-ink whitespace-nowrap font-[var(--font-display)]">
              {ar ? 'عقاري عندك' : '3aqar.app'}
            </div>
            <div className="text-[10px] font-mono text-subtle tracking-tight whitespace-nowrap" dir="ltr">
              3aqar.app
            </div>
          </div>
        </div>

        <nav className="hidden md:flex items-center gap-4 text-sm text-muted">
          <span className="whitespace-nowrap shrink-0">
            {ar ? 'إطلاق عربين — ريف دمشق' : 'Arbin Launch · Rif Dimashq'}
          </span>
          <span aria-hidden="true" className="text-line">|</span>
          <span className="font-mono text-xs tabular-nums text-subtle whitespace-nowrap shrink-0" dir="ltr">
            v{APP_VERSION}
          </span>
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenAppearance}
            title={ar ? 'المظهر والألوان' : 'Appearance & Accent'}
            aria-label={ar ? 'المظهر والألوان' : 'Appearance & Accent'}
            className="w-9 h-9 inline-flex items-center justify-center text-ink bg-surface border border-line rounded-md hover:bg-surface-muted hover:border-brand/50 transition-colors cursor-pointer"
          >
            <Palette className="w-4 h-4 text-brand" />
          </button>
          <button
            onClick={onToggleLang}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 h-9 text-xs font-medium text-ink bg-surface border border-line rounded-md hover:bg-surface-muted transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Globe className="w-3.5 h-3.5 text-muted" />
            {ar ? 'English' : 'العربية'}
          </button>
        </div>
      </header>

      <main className="flex-1 grid lg:grid-cols-12 items-stretch">
        {/* Visual Architectural Side */}
        <section className="lg:col-span-7 relative min-h-[300px] lg:min-h-[calc(100vh-4rem)] overflow-hidden bg-neutral-950 flex flex-col justify-between p-8 lg:p-14">
          <img
            src={MEDIA.heroArbin}
            alt={ar ? 'واجهة معمارية سكنية وتجارية حديثة في ريف دمشق' : 'Modern residential and commercial limestone street in Rif Dimashq'}
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-center opacity-80"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/55 to-black/30" />

          {/* Top hero bar */}
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2.5">
              <img
                src={MEDIA.brandEmblem}
                alt={ar ? 'شعار عقاري عندك' : '3aqar.app icon'}
                className="w-10 h-10 rounded-lg object-cover border border-white/25 shrink-0 shadow-sm"
              />
              <div className="text-white leading-tight">
                <div className="text-base font-bold font-[var(--font-display)]">
                  {ar ? 'عقاري عندك' : '3aqar.app'}
                </div>
                <div className="font-mono text-[11px] text-white/75" dir="ltr">
                  3aqar.app · v{APP_VERSION}
                </div>
              </div>
            </div>

            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/15 backdrop-blur-sm border border-white/20 text-xs font-medium text-white whitespace-nowrap shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-300" aria-hidden="true" />
              {ar ? 'إطلاق عربين · ريف دمشق' : 'Arbin Launch · Rif Dimashq'}
            </div>
          </div>

          {/* Bottom hero copy & pillars */}
          <div className="relative z-10 max-w-2xl text-white pt-10">
            <p className="text-xs font-medium tracking-wide text-emerald-200 mb-3">
              {ar ? 'شبكة تعاون المكاتب العقارية في سوريا' : 'Syrian Real Estate Office Collaboration Network'}
            </p>
            <h1 className="text-3xl lg:text-[42px] font-bold leading-[1.2] mb-4">
              {ar
                ? 'عقارات مكتبك محفوظة ومقفلة باسمك، وسوق عربين كله بين يديك.'
                : 'Your inventory stays locked to your office. The whole Arbin market in one workspace.'}
            </h1>
            <p className="text-sm lg:text-base text-slate-200 leading-relaxed mb-8">
              {ar
                ? 'اربط عقاراتك السكنية والتجارية والأراضي بمعرّف مكتبك @3aqar.app، ابحث في عروض المكاتب الشريكة بالدولار والليرة السورية، وتواصل مباشرة عبر واتساب.'
                : 'Publish residential, commercial, and land listings linked to your @3aqar.app handle, filter partner offers in USD or SYP, and connect instantly via WhatsApp.'}
            </p>
            <div className="grid sm:grid-cols-3 gap-6 pt-6 border-t border-white/20 text-xs text-slate-200">
              <div className="flex items-start gap-2.5">
                <div className="w-7 h-7 rounded-md bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
                  <Lock className="w-3.5 h-3.5 text-emerald-300" />
                </div>
                <div>
                  <div className="font-semibold text-white mb-0.5">
                    {ar ? 'قفل الملكية العقارية' : 'Locked Ownership'}
                  </div>
                  <span className="leading-relaxed">
                    {ar ? 'لا يمكن لأي مكتب تعديل عقار مكتب آخر.' : 'Only the owning office can edit or close a listing.'}
                  </span>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <div className="w-7 h-7 rounded-md bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
                </div>
                <div>
                  <div className="font-semibold text-white mb-0.5">
                    {ar ? 'هوية @3aqar.app' : '@3aqar.app Identity'}
                  </div>
                  <span className="leading-relaxed">
                    {ar ? 'معرّف مهني فريد لكل مكتب مشترك.' : 'Unique verified directory handle per office.'}
                  </span>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <div className="w-7 h-7 rounded-md bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
                  <Building2 className="w-3.5 h-3.5 text-emerald-300" />
                </div>
                <div>
                  <div className="font-semibold text-white mb-0.5">
                    {ar ? 'توسع مدروس' : 'Phased Rollout'}
                  </div>
                  <span className="leading-relaxed">
                    {ar ? 'البداية من عربين ثم التوسع لدمشق وريفها.' : 'Launching in Arbin, ready to expand across Syria.'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Auth / Onboarding Action Column */}
        <section className="lg:col-span-5 flex items-center justify-center p-6 sm:p-10 lg:p-12 bg-surface border-s border-line">
          <div className="w-full max-w-md">
            {authLoading ? (
              <div className="space-y-4 animate-pulse">
                <div className="h-7 bg-surface-muted rounded w-1/2" />
                <div className="h-4 bg-surface-muted rounded w-4/5" />
                <div className="h-12 bg-surface-muted rounded w-full mt-6" />
              </div>
            ) : !user ? (
              <div className="space-y-6">
                <div className="flex items-center gap-4 pb-5 border-b border-line">
                  <img
                    src={MEDIA.brandLogoFull}
                    alt={ar ? 'عقاري عندك — 3aqar.app' : '3aqar.app full logo'}
                    className="w-24 h-24 rounded-xl object-cover border border-line shadow-sm shrink-0"
                  />
                  <div className="space-y-1 min-w-0">
                    <div className="text-lg font-bold text-ink font-[var(--font-display)]">
                      {ar ? 'عقاري عندك' : '3aqar.app'}
                    </div>
                    <div className="font-mono text-xs text-brand tabular-nums" dir="ltr">
                      3aqar.app · v{APP_VERSION}
                    </div>
                    <div className="text-xs text-subtle">
                      {ar ? 'تطبيق المكاتب العقارية' : 'Real Estate Office Network'}
                    </div>
                  </div>
                </div>
                <div className="space-y-2">
                  <h2 className="text-2xl font-bold text-ink">
                    {ar ? 'تسجيل دخول المكتب' : 'Office Sign In'}
                  </h2>
                  <p className="text-sm text-muted leading-relaxed">
                    {ar
                      ? 'استخدم حساب Google الخاص بمكتبك للدخول إلى السوق المشترك أو إنشاء حساب جديد وحجز معرّف @3aqar.app.'
                      : 'Sign in with your office Google account to access the shared market or register your unique @3aqar.app handle.'}
                  </p>
                </div>

                {authError && (
                  <div className="p-3 rounded-md bg-danger-surface border border-danger/25 text-xs text-on-danger-surface leading-relaxed">
                    {authError}
                  </div>
                )}

                <button
                  onClick={handleGoogleLogin}
                  disabled={signingIn}
                  className="w-full min-h-[48px] px-5 py-3 bg-brand hover:bg-brand-hover disabled:opacity-60 text-on-brand text-sm font-semibold rounded-md transition-colors flex items-center justify-center gap-3 cursor-pointer"
                >
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="currentColor"
                      d="M21.805 10.023H12v3.955h5.614c-.242 1.298-.97 2.4-2.068 3.136v2.605h3.346c1.958-1.804 3.088-4.462 3.088-7.614 0-.69-.062-1.355-.175-2.082z"
                    />
                    <path
                      fill="currentColor"
                      d="M12 22c2.79 0 5.13-.925 6.84-2.507l-3.346-2.605c-.925.62-2.108.988-3.494.988-2.688 0-4.963-1.815-5.776-4.253H2.77v2.686C4.47 19.687 7.962 22 12 22z"
                    />
                    <path
                      fill="currentColor"
                      d="M6.224 13.623A6.012 6.012 0 0 1 5.91 12c0-.563.11-1.109.314-1.623V7.69H2.77A9.99 9.99 0 0 0 2 12c0 1.61.386 3.132 1.07 4.49l3.154-2.867z"
                    />
                    <path
                      fill="currentColor"
                      d="M12 6.124c1.517 0 2.878.522 3.95 1.547l2.963-2.963C17.125 3.035 14.786 2 12 2 7.962 2 4.47 4.313 2.77 7.69l3.454 2.687C7.037 7.939 9.312 6.124 12 6.124z"
                    />
                  </svg>
                  {signingIn
                    ? ar
                      ? 'جارٍ تسجيل الدخول...'
                      : 'Signing in...'
                    : ar
                      ? 'المتابعة باستخدام Google'
                      : 'Continue with Google'}
                </button>

                <div className="p-4 rounded-lg bg-canvas border border-line flex items-start gap-3">
                  <ShieldCheck className="w-4 h-4 text-brand shrink-0 mt-0.5" />
                  <div className="space-y-1 text-xs text-muted leading-relaxed">
                    <div className="font-semibold text-ink">
                      {ar ? 'خصوصية حساب المكتب' : 'Account Privacy'}
                    </div>
                    <p>
                      {ar
                        ? 'حساب واحد مشترك لكل مكتب عقاري. يتم حفظ بريد Google بشكل خاص ومنفصل عن دليل المكاتب.'
                        : 'One shared account per real estate office. Your Google email is stored privately, separate from the partner directory.'}
                    </p>
                  </div>
                </div>

                <div className="pt-4 border-t border-line flex items-center justify-between text-[11px] font-mono text-subtle" dir="ltr">
                  <span>3aqar.app · Arbin, Rif Dimashq</span>
                  <span>v{APP_VERSION}</span>
                </div>
              </div>
            ) : (
              <form onSubmit={handleRegister} className="space-y-4">
                <div className="flex items-start justify-between gap-4 pb-3 border-b border-line">
                  <div>
                    <h2 className="text-xl font-bold text-ink">
                      {ar ? 'إكمال بيانات المكتب العقاري' : 'Complete Office Profile'}
                    </h2>
                    <p className="text-xs text-muted mt-1">
                      {ar
                        ? 'احجز معرّف مكتبك الفريد @3aqar.app للبدء بنشر العقارات.'
                        : 'Claim your unique @3aqar.app username to start collaborating.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void onSignOut()}
                    className="inline-flex items-center gap-1 text-xs text-subtle hover:text-danger whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    {ar ? 'خروج' : 'Sign out'}
                  </button>
                </div>

                {formError && (
                  <div className="p-3 rounded-md bg-danger-surface border border-danger/25 text-xs text-on-danger-surface">
                    {formError}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-ink mb-1">
                    {ar ? 'اسم المكتب العقاري *' : 'Real Estate Office Name *'}
                  </label>
                  <input
                    required
                    value={officeName}
                    onChange={(e) => setOfficeName(e.target.value)}
                    placeholder={ar ? 'مثال: مكتب النور العقاري' : 'e.g. Al-Noor Real Estate'}
                    maxLength={100}
                    className="w-full px-3 py-2.5 text-sm bg-surface border border-line rounded-md focus:border-brand focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-ink mb-1">
                    {ar ? 'اسم المسؤول / صاحب المكتب *' : 'Owner / Contact Name *'}
                  </label>
                  <input
                    required
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    maxLength={80}
                    className="w-full px-3 py-2.5 text-sm bg-surface border border-line rounded-md focus:border-brand focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-ink mb-1">
                    {ar ? 'معرّف المكتب الفريد (@3aqar.app) *' : 'Dedicated @3aqar.app Handle *'}
                  </label>
                  <div className="flex items-stretch border border-line rounded-md overflow-hidden focus-within:border-brand bg-surface" dir="ltr">
                    <input
                      required
                      value={rawSlug}
                      onChange={(e) => setRawSlug(e.target.value.toLowerCase().replace(/[^a-z0-9._-]/g, ''))}
                      placeholder="alnoor.arbin"
                      maxLength={32}
                      className="flex-1 px-3 py-2.5 text-sm font-mono bg-surface focus:outline-none"
                    />
                    <span className="px-3 py-2.5 bg-surface-muted text-on-surface-muted text-xs font-mono flex items-center border-s border-line whitespace-nowrap shrink-0">
                      @3aqar.app
                    </span>
                  </div>
                  <div className="mt-1 text-xs flex items-center gap-1.5 min-h-[18px]">
                    {slugStatus === 'checking' && (
                      <span className="text-subtle">{ar ? 'جارٍ التحقق من التوفر...' : 'Checking availability...'}</span>
                    )}
                    {slugStatus === 'available' && (
                      <span className="text-whatsapp inline-flex items-center gap-1">
                        <Check className="w-3.5 h-3.5" />
                        {ar ? 'المعرّف متاح للحجز' : 'Handle is available'}
                      </span>
                    )}
                    {slugStatus === 'taken' && (
                      <span className="text-danger inline-flex items-center gap-1">
                        <X className="w-3.5 h-3.5" />
                        {ar ? 'هذا المعرّف محجوز بالفعل' : 'Already taken'}
                      </span>
                    )}
                    {slugStatus === 'invalid' && (
                      <span className="text-lock">
                        {ar
                          ? '3–32 حرفاً إنجليزياً صغيراً أو أرقاماً (a-z, 0-9, ., _, -)'
                          : 'Use 3–32 lowercase letters, numbers, dot, underscore, or hyphen'}
                      </span>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-ink mb-1">
                    {ar ? 'رقم واتساب المكتب *' : 'Office WhatsApp Number *'}
                  </label>
                  <div className="flex items-stretch border border-line rounded-md overflow-hidden focus-within:border-brand bg-surface" dir="ltr">
                    <span className="px-3 py-2.5 bg-surface-muted text-on-surface-muted text-xs font-mono flex items-center border-e border-line whitespace-nowrap shrink-0">
                      +963
                    </span>
                    <input
                      required
                      type="tel"
                      value={phoneLocalPart}
                      onChange={(e) => handlePhoneChange(e.target.value)}
                      placeholder="912345678"
                      maxLength={16}
                      className="flex-1 px-3 py-2.5 text-sm font-mono bg-surface focus:outline-none text-start"
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-ink mb-1">
                      {ar ? 'منطقة الإطلاق' : 'Launch Zone'}
                    </label>
                    <select
                      value={townId}
                      onChange={(e) => setTownId(e.target.value)}
                      className="w-full px-3 py-2.5 text-sm bg-surface border border-line rounded-md focus:border-brand focus:outline-none"
                    >
                      {launchTowns.map((t) => (
                        <option key={t.id} value={t.id}>
                          {ar ? `${t.nameAr} — ريف دمشق` : `${t.nameEn} — Rif Dimashq`}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-ink mb-1">
                      {ar ? 'العنوان / المعلم الأقرب' : 'Street / Landmark'}
                    </label>
                    <input
                      value={addressText}
                      onChange={(e) => setAddressText(e.target.value)}
                      maxLength={240}
                      placeholder={ar ? 'مثال: الشارع الرئيسي...' : 'e.g. Main Street...'}
                      className="w-full px-3 py-2.5 text-sm bg-surface border border-line rounded-md focus:border-brand focus:outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting || slugStatus === 'taken' || slugStatus === 'invalid'}
                  className="w-full min-h-[44px] mt-2 px-5 py-2.5 bg-brand hover:bg-brand-hover disabled:opacity-50 text-on-brand text-sm font-semibold rounded-md transition-colors cursor-pointer"
                >
                  {submitting
                    ? ar
                      ? 'جارٍ إنشاء حساب المكتب...'
                      : 'Registering office...'
                    : ar
                      ? 'حجز المعرّف والدخول إلى المنصة'
                      : 'Claim Handle & Enter Workspace'}
                </button>
              </form>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
