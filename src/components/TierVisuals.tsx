import React from 'react';
import { Compass, Crown, Gem, Infinity as InfinityIcon, Shield } from 'lucide-react';
import { Language, PlanTier } from '../types';
import { isUnlimitedCap } from '../lib/plans';

export interface TierVisualMeta {
  id: PlanTier;
  taglineAr: string;
  taglineEn: string;
  icon: React.ComponentType<{ className?: string }>;
  /** Thin top metallic bar gradient */
  topBarClass: string;
  /** Subtle metallic surface wash over semantic bg-surface */
  cardGradientClass: string;
  /** Card border class */
  borderClass: string;
  /** Active/featured ring */
  ringClass: string;
  /** Icon container styling */
  iconBoxClass: string;
  /** Icon color class */
  iconTextClass: string;
  /** Hero banner border accent */
  heroBorderClass: string;
  /** Hero banner translucent metallic overlay over photo */
  heroOverlayClass: string;
  /** Hero crest badge styling */
  heroBadgeClass: string;
  /** Accent text color for tier label/numbers */
  accentTextClass: string;
  /** Subtle sheen strip label color */
  badgeClass: string;
  /** Progress bar fill */
  progressClass: string;
}

export const TIER_VISUALS: Record<PlanTier, TierVisualMeta> = {
  trial: {
    id: 'trial',
    taglineAr: 'بداية سريعة',
    taglineEn: 'Starter',
    icon: Compass,
    topBarClass: 'bg-gradient-to-r from-slate-500 via-zinc-300 to-slate-500',
    cardGradientClass:
      'bg-gradient-to-br from-slate-500/[0.08] via-transparent to-zinc-400/[0.05] dark:from-slate-400/[0.10] dark:via-transparent dark:to-zinc-500/[0.06]',
    borderClass: 'border-slate-400/40 dark:border-slate-500/40',
    ringClass: 'ring-1 ring-slate-400/25',
    iconBoxClass:
      'bg-gradient-to-br from-slate-200 to-slate-300/70 dark:from-slate-700/80 dark:to-zinc-800/80 border-slate-400/40',
    iconTextClass: 'text-slate-700 dark:text-slate-200',
    heroBorderClass: 'border-slate-400/45 dark:border-slate-500/45',
    heroOverlayClass:
      'bg-gradient-to-t from-black/92 via-slate-900/55 to-slate-700/20',
    heroBadgeClass:
      'bg-slate-900/70 border-slate-300/35 text-slate-100',
    accentTextClass: 'text-slate-700 dark:text-slate-200',
    badgeClass:
      'bg-slate-500/15 text-slate-700 dark:text-slate-200 border-slate-400/35',
    progressClass: 'bg-gradient-to-r from-slate-500 to-slate-300',
  },
  basic: {
    id: 'basic',
    taglineAr: 'نمو المكتب',
    taglineEn: 'Essential',
    icon: Shield,
    topBarClass: 'bg-gradient-to-r from-sky-700 via-cyan-300 to-blue-600',
    cardGradientClass:
      'bg-gradient-to-br from-sky-500/[0.09] via-transparent to-indigo-500/[0.05] dark:from-sky-400/[0.13] dark:via-transparent dark:to-blue-600/[0.08]',
    borderClass: 'border-sky-500/40 dark:border-sky-400/40',
    ringClass: 'ring-1 ring-sky-400/30',
    iconBoxClass:
      'bg-gradient-to-br from-sky-100 to-blue-200/70 dark:from-sky-900/75 dark:to-slate-900/85 border-sky-400/45',
    iconTextClass: 'text-sky-700 dark:text-sky-300',
    heroBorderClass: 'border-sky-400/50',
    heroOverlayClass:
      'bg-gradient-to-t from-black/92 via-sky-950/55 to-sky-700/20',
    heroBadgeClass:
      'bg-sky-950/75 border-sky-300/40 text-sky-100',
    accentTextClass: 'text-sky-700 dark:text-sky-300',
    badgeClass:
      'bg-sky-500/15 text-sky-800 dark:text-sky-200 border-sky-400/40',
    progressClass: 'bg-gradient-to-r from-sky-600 via-cyan-400 to-blue-500',
  },
  pro: {
    id: 'pro',
    taglineAr: 'الأكثر طلباً',
    taglineEn: 'Executive',
    icon: Gem,
    topBarClass: 'bg-gradient-to-r from-amber-700 via-yellow-300 to-amber-500',
    cardGradientClass:
      'bg-gradient-to-br from-amber-500/[0.11] via-transparent to-yellow-500/[0.05] dark:from-amber-400/[0.15] dark:via-transparent dark:to-yellow-600/[0.07]',
    borderClass: 'border-amber-500/50 dark:border-amber-400/50',
    ringClass: 'ring-1 ring-amber-400/35',
    iconBoxClass:
      'bg-gradient-to-br from-amber-100 to-yellow-200/80 dark:from-amber-900/65 dark:to-yellow-950/80 border-amber-400/50',
    iconTextClass: 'text-amber-700 dark:text-amber-300',
    heroBorderClass: 'border-amber-400/60',
    heroOverlayClass:
      'bg-gradient-to-t from-black/92 via-amber-950/48 to-amber-700/20',
    heroBadgeClass:
      'bg-amber-950/80 border-amber-300/50 text-amber-100',
    accentTextClass: 'text-amber-700 dark:text-amber-300',
    badgeClass:
      'bg-amber-500/15 text-amber-800 dark:text-amber-200 border-amber-400/45',
    progressClass: 'bg-gradient-to-r from-amber-600 via-yellow-300 to-amber-500',
  },
  enterprise: {
    id: 'enterprise',
    taglineAr: 'وصول لا محدود',
    taglineEn: 'Unlimited',
    icon: Crown,
    topBarClass: 'bg-gradient-to-r from-zinc-400 via-amber-200 to-yellow-500',
    cardGradientClass:
      'bg-gradient-to-br from-amber-400/[0.14] via-zinc-500/[0.08] to-yellow-200/[0.08] dark:from-amber-300/[0.18] dark:via-zinc-900/40 dark:to-slate-200/[0.10]',
    borderClass: 'border-amber-300/65 dark:border-amber-300/55',
    ringClass: 'ring-1 ring-amber-300/45',
    iconBoxClass:
      'bg-gradient-to-br from-zinc-900 via-neutral-800 to-amber-900/80 border-amber-300/60',
    iconTextClass: 'text-amber-300',
    heroBorderClass: 'border-amber-300/65',
    heroOverlayClass:
      'bg-gradient-to-t from-black/94 via-neutral-900/60 to-amber-500/20',
    heroBadgeClass:
      'bg-gradient-to-r from-black/85 via-neutral-900/85 to-amber-950/85 border-amber-300/55 text-amber-100',
    accentTextClass: 'text-amber-700 dark:text-amber-200',
    badgeClass:
      'bg-gradient-to-r from-amber-500/20 to-zinc-500/15 text-amber-800 dark:text-amber-200 border-amber-300/50',
    progressClass: 'bg-gradient-to-r from-zinc-300 via-amber-200 to-amber-500',
  },
};

export function getTierVisuals(tier: PlanTier): TierVisualMeta {
  return TIER_VISUALS[tier] || TIER_VISUALS.trial;
}

export function CapValue({
  tier,
  limit,
  lang,
  className = '',
  iconClassName = 'w-4 h-4',
  withParens = false,
}: {
  tier: PlanTier;
  limit: number;
  lang: Language;
  className?: string;
  iconClassName?: string;
  withParens?: boolean;
}) {
  const ar = lang === 'ar';
  const unlimited = isUnlimitedCap(tier, limit);
  const label = unlimited
    ? ar
      ? `غير محدود (حد تقني ${limit.toLocaleString()})`
      : `Unlimited (${limit.toLocaleString()} max)`
    : `${limit.toLocaleString()}`;

  if (unlimited) {
    return (
      <span
        title={label}
        aria-label={label}
        className={`inline-flex items-center justify-center gap-0.5 align-middle ${className}`}
        dir="ltr"
      >
        {withParens && <span className="opacity-70">(</span>}
        <InfinityIcon className={iconClassName} />
        {withParens && <span className="opacity-70">)</span>}
      </span>
    );
  }

  return (
    <span title={label} className={`tabular-nums ${className}`} dir="ltr">
      {withParens ? `(${limit.toLocaleString()})` : limit.toLocaleString()}
    </span>
  );
}
