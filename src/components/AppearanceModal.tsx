import React from 'react';
import { Check, Palette, RotateCcw, X } from 'lucide-react';
import { Language } from '../types';
import {
  ACCENT_COLORS,
  AccentColor,
  DEFAULT_ACCENT_COLOR,
  DEFAULT_THEME_MODE,
  THEME_MODES,
  ThemeMode,
} from '../lib/theme';

interface AppearanceModalProps {
  open: boolean;
  lang: Language;
  themeMode: ThemeMode;
  accentColor: AccentColor;
  onChangeMode: (mode: ThemeMode) => void;
  onChangeAccent: (accent: AccentColor) => void;
  onClose: () => void;
}

export function AppearanceModal({
  open,
  lang,
  themeMode,
  accentColor,
  onChangeMode,
  onChangeAccent,
  onClose,
}: AppearanceModalProps) {
  if (!open) return null;
  const ar = lang === 'ar';
  const isDefault = themeMode === DEFAULT_THEME_MODE && accentColor === DEFAULT_ACCENT_COLOR;
  const activeAccentMeta = ACCENT_COLORS.find((a) => a.id === accentColor) || ACCENT_COLORS[0];
  const activeModeMeta = THEME_MODES.find((m) => m.id === themeMode) || THEME_MODES[0];

  const previewAccent = themeMode === 'light' ? activeAccentMeta.swatchLight : activeAccentMeta.swatchDark;
  const previewOnAccent = themeMode === 'light' ? '#FFFFFF' : activeAccentMeta.onSwatchDark;
  const previewInk = themeMode === 'light' ? '#0F172A' : '#F5F5F4';
  const previewMuted = themeMode === 'light' ? '#64748B' : '#A1A1AA';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-[2px] animate-backdrop-in"
      role="dialog"
      aria-modal="true"
      aria-label={ar ? 'إعدادات المظهر والألوان' : 'Appearance & Color Settings'}
    >
      <div className="absolute inset-0" onClick={onClose} aria-hidden="true" />
      <div className="relative z-10 w-full max-w-xl bg-surface border border-line rounded-xl shadow-2xl overflow-hidden animate-modal-in">
        {/* Header */}
        <div className="px-6 py-4 border-b border-line flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-brand-surface border border-brand/25 flex items-center justify-center shrink-0">
              <Palette className="w-4 h-4 text-brand" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-ink truncate">
                {ar ? 'المظهر ولون التمييز' : 'Appearance & Accent'}
              </h2>
              <p className="text-xs text-subtle truncate">
                {ar
                  ? 'يُطبّق فوراً ويُحفظ على هذا الجهاز'
                  : 'Applied instantly and saved on this device'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={ar ? 'إغلاق' : 'Close'}
            className="w-8 h-8 rounded-md border border-line hover:bg-surface-muted flex items-center justify-center text-muted cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
          {/* Theme Mode Picker */}
          <div className="space-y-3">
            <div className="text-xs font-semibold text-ink">
              {ar ? 'وضع الإضاءة والخلفية' : 'Surface Mode'}
            </div>
            <div className="grid sm:grid-cols-3 gap-3">
              {THEME_MODES.map((mode) => {
                const active = themeMode === mode.id;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => onChangeMode(mode.id)}
                    className={`text-start p-3 rounded-lg border transition-all cursor-pointer flex flex-col gap-2.5 ${
                      active
                        ? 'border-brand bg-brand-surface/50 ring-1 ring-brand/40'
                        : 'border-line bg-canvas hover:border-brand/40'
                    }`}
                  >
                    {/* Mini visual frame preview */}
                    <div
                      className="w-full h-14 rounded-md border p-2 flex flex-col justify-between overflow-hidden"
                      style={{
                        backgroundColor: mode.canvasHex,
                        borderColor: mode.lineHex,
                      }}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span
                          className="h-2 w-10 rounded-sm"
                          style={{
                            backgroundColor:
                              mode.id === 'light'
                                ? activeAccentMeta.swatchLight
                                : activeAccentMeta.swatchDark,
                          }}
                        />
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: mode.lineHex }}
                        />
                      </div>
                      <div
                        className="rounded border p-1.5 flex items-center justify-between gap-1"
                        style={{
                          backgroundColor: mode.surfaceHex,
                          borderColor: mode.lineHex,
                        }}
                      >
                        <span
                          className="h-1.5 w-12 rounded-sm opacity-70"
                          style={{
                            backgroundColor: mode.id === 'light' ? '#0F172A' : '#F5F5F4',
                          }}
                        />
                        <span
                          className="h-2 w-5 rounded-sm"
                          style={{
                            backgroundColor:
                              mode.id === 'light'
                                ? activeAccentMeta.swatchLight
                                : activeAccentMeta.swatchDark,
                          }}
                        />
                      </div>
                    </div>

                    <div className="space-y-0.5">
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="text-xs font-bold text-ink">
                          {ar ? mode.labelAr : mode.labelEn}
                        </span>
                        {active && <Check className="w-3.5 h-3.5 text-brand shrink-0" />}
                      </div>
                      <p className="text-[11px] text-subtle leading-snug">
                        {ar ? mode.descAr : mode.descEn}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Accent Color Picker */}
          <div className="space-y-3">
            <div className="text-xs font-semibold text-ink">
              {ar ? 'لون التمييز الأساسي' : 'Accent Color'}
            </div>
            <div className="grid sm:grid-cols-3 gap-3">
              {ACCENT_COLORS.map((accent) => {
                const active = accentColor === accent.id;
                const swatch = themeMode === 'light' ? accent.swatchLight : accent.swatchDark;
                const checkColor = themeMode === 'light' ? '#FFFFFF' : accent.onSwatchDark;
                return (
                  <button
                    key={accent.id}
                    type="button"
                    onClick={() => onChangeAccent(accent.id)}
                    className={`text-start p-3 rounded-lg border transition-all cursor-pointer flex flex-col gap-2 ${
                      active
                        ? 'border-brand bg-brand-surface/50 ring-1 ring-brand/40'
                        : 'border-line bg-canvas hover:border-brand/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="w-8 h-8 rounded-md border border-black/15 flex items-center justify-center shrink-0 shadow-sm"
                        style={{ backgroundColor: swatch }}
                      >
                        {active && <Check className="w-4 h-4" style={{ color: checkColor }} />}
                      </span>
                      <span className="font-mono text-[10px] text-subtle uppercase" dir="ltr">
                        {swatch}
                      </span>
                    </div>
                    <div className="space-y-0.5">
                      <div className="text-xs font-bold text-ink">
                        {ar ? accent.labelAr : accent.labelEn}
                      </div>
                      <p className="text-[11px] text-subtle leading-snug">
                        {ar ? accent.descAr : accent.descEn}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Live Contrast Preview Card */}
          <div
            className="rounded-lg border p-4 flex flex-wrap items-center justify-between gap-3"
            style={{
              backgroundColor: activeModeMeta.surfaceHex,
              borderColor: activeModeMeta.lineHex,
            }}
          >
            <div className="space-y-0.5">
              <div className="text-xs font-bold" style={{ color: previewInk }}>
                {ar ? 'معاينة التباين المباشرة' : 'Live Contrast Preview'}
              </div>
              <div className="text-[11px] font-mono tabular-nums" style={{ color: previewMuted }} dir="ltr">
                $85,000 · 140 m² · $607/m²
              </div>
            </div>
            <div
              className="px-4 py-2 rounded-md text-xs font-bold"
              style={{
                backgroundColor: previewAccent,
                color: previewOnAccent,
              }}
            >
              {ar ? 'إضافة عقار' : 'Add Listing'}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-line bg-surface-muted/50 flex items-center justify-between gap-3">
          <button
            type="button"
            disabled={isDefault}
            onClick={() => {
              onChangeMode(DEFAULT_THEME_MODE);
              onChangeAccent(DEFAULT_ACCENT_COLOR);
            }}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-ink disabled:opacity-40 cursor-pointer disabled:cursor-default"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {ar ? 'الافتراضي (AMOLED + ذهبي)' : 'Reset Default (AMOLED + Gold)'}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-md bg-brand hover:bg-brand-hover text-on-brand text-xs font-bold transition-colors cursor-pointer"
          >
            {ar ? 'تم' : 'Done'}
          </button>
        </div>
      </div>
    </div>
  );
}
