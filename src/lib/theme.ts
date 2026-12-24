export type ThemeMode = 'amoled' | 'dark' | 'light';
export type AccentColor = 'gold' | 'crimson' | 'emerald';

export const THEME_MODE_KEY = 'aqar_theme_mode';
export const ACCENT_COLOR_KEY = 'aqar_accent';

export const DEFAULT_THEME_MODE: ThemeMode = 'amoled';
export const DEFAULT_ACCENT_COLOR: AccentColor = 'gold';

export function readStoredThemeMode(): ThemeMode {
  try {
    const raw = localStorage.getItem(THEME_MODE_KEY);
    if (raw === 'amoled' || raw === 'dark' || raw === 'light') {
      return raw;
    }
  } catch {
    // Ignore storage access errors
  }
  return DEFAULT_THEME_MODE;
}

export function readStoredAccentColor(): AccentColor {
  try {
    const raw = localStorage.getItem(ACCENT_COLOR_KEY);
    if (raw === 'gold' || raw === 'crimson' || raw === 'emerald') {
      return raw;
    }
  } catch {
    // Ignore storage access errors
  }
  return DEFAULT_ACCENT_COLOR;
}

export function applyThemeToDocument(mode: ThemeMode, accent: AccentColor): void {
  const root = document.documentElement;
  root.setAttribute('data-theme', mode);
  root.setAttribute('data-accent', accent);
  if (mode === 'dark' || mode === 'amoled') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
  try {
    localStorage.setItem(THEME_MODE_KEY, mode);
    localStorage.setItem(ACCENT_COLOR_KEY, accent);
  } catch {
    // Ignore storage access errors
  }
}

export const THEME_MODES: {
  id: ThemeMode;
  labelAr: string;
  labelEn: string;
  descAr: string;
  descEn: string;
  canvasHex: string;
  surfaceHex: string;
  lineHex: string;
}[] = [
  {
    id: 'amoled',
    labelAr: 'AMOLED أسود نقي',
    labelEn: 'AMOLED Black',
    descAr: 'أسود حقيقي 100% لشاشات OLED وراحة العين ليلاً.',
    descEn: 'True #000000 black for OLED panels and zero glare.',
    canvasHex: '#000000',
    surfaceHex: '#0A0A0A',
    lineHex: '#242424',
  },
  {
    id: 'dark',
    labelAr: 'داكن (جرافيت)',
    labelEn: 'Dark Slate',
    descAr: 'تدرج رمادي داكن متوازن للعمل المكتبي الطويل.',
    descEn: 'Deep graphite slate tuned for long desktop sessions.',
    canvasHex: '#0D1117',
    surfaceHex: '#161B22',
    lineHex: '#2D3642',
  },
  {
    id: 'light',
    labelAr: 'فاتح (معماري)',
    labelEn: 'Light Studio',
    descAr: 'واجهة نهارية مشرقة وواضحة للطباعة والميدان.',
    descEn: 'Crisp daylight surfaces for bright offices and print.',
    canvasHex: '#F8FAFC',
    surfaceHex: '#FFFFFF',
    lineHex: '#E2E8F0',
  },
];

export const ACCENT_COLORS: {
  id: AccentColor;
  labelAr: string;
  labelEn: string;
  descAr: string;
  descEn: string;
  swatchDark: string;
  swatchLight: string;
  onSwatchDark: string;
}[] = [
  {
    id: 'gold',
    labelAr: 'ذهبي تنفيذي',
    labelEn: 'Executive Gold',
    descAr: 'متناغم مع شعار الماسة الذهبية لعقاري عندك.',
    descEn: 'Signature luxury tone paired with the gold emblem.',
    swatchDark: '#D4AF37',
    swatchLight: '#9A6B16',
    onSwatchDark: '#0A0A0A',
  },
  {
    id: 'crimson',
    labelAr: 'قرمزي ملكي',
    labelEn: 'Royal Crimson',
    descAr: 'طابع جريء وعالي التباين للعروض والقرارات السريعة.',
    descEn: 'Bold high-contrast accent for fast deal workflows.',
    swatchDark: '#E11D48',
    swatchLight: '#BE123C',
    onSwatchDark: '#FFFFFF',
  },
  {
    id: 'emerald',
    labelAr: 'زمردي معماري',
    labelEn: 'Emerald',
    descAr: 'اللون الكلاسيكي الأصلي لمنصة عقاري عندك.',
    descEn: 'The classic original 3aqar.app architectural green.',
    swatchDark: '#10B981',
    swatchLight: '#0F5C4D',
    onSwatchDark: '#042F2E',
  },
];
