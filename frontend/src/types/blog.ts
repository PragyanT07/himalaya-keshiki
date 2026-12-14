export interface BlogThemeConfig {
  heroBgColor: string;
  pageBgColor: string;
  cardBgColor: string;
  textColor: string;
  accentColor: string;
  secondaryAccent: string;
  fontStyle: 'serif' | 'sans' | 'mincho';
  layoutStyle: 'editorial-grid' | 'magazine-split' | 'minimal-list';
  cardRadius: 'sharp' | 'rounded' | 'soft';
  eyebrowEn: string;
  eyebrowJa: string;
  titleEn: string;
  titleJa: string;
  subtitleEn: string;
  subtitleJa: string;
  heroImage: string;
  showSearch: boolean;
  showCategoryFilter: boolean;
  showReadTime: boolean;
  featuredSlug: string;
}

export const DEFAULT_BLOG_THEME: BlogThemeConfig = {
  heroBgColor: '#0E1729',
  pageBgColor: '#F8FAFC',
  cardBgColor: '#FFFFFF',
  textColor: '#0F1B2E',
  accentColor: '#D9381E',
  secondaryAccent: '#9A6B16',
  fontStyle: 'serif',
  layoutStyle: 'editorial-grid',
  cardRadius: 'rounded',
  eyebrowEn: 'HIMALAYA KESHIKI · FIELD JOURNAL',
  eyebrowJa: 'ヒマラヤ景色 · 山岳手記・ブログ',
  titleEn: 'Himalayan Field Notes & Dispatches',
  titleJa: 'ヒマラヤ遠征記・安全と旅の手記',
  subtitleEn:
    'Altitude physiology, Lukla aviation briefings, Sherpa culture, and seasonal trail conditions directly from our Kathmandu guide house.',
  subtitleJa:
    '高度順応の知見、ルクラ便の最新運用、シェルパ文化、季節ごとのトレイル状況をカトマンズの案内所からお届けします。',
  heroImage: '',
  showSearch: true,
  showCategoryFilter: true,
  showReadTime: true,
  featuredSlug: '',
};

export const BLOG_THEME_PRESETS: {
  id: string;
  name: string;
  theme: Partial<BlogThemeConfig>;
}[] = [
  {
    id: 'keshiki-gofun',
    name: 'Keshiki Gofun (Default)',
    theme: {
      heroBgColor: '#0E1729',
      pageBgColor: '#F8FAFC',
      cardBgColor: '#FFFFFF',
      textColor: '#0F1B2E',
      accentColor: '#D9381E',
      secondaryAccent: '#9A6B16',
    },
  },
  {
    id: 'urushi-night',
    name: 'Urushi Night Edition',
    theme: {
      heroBgColor: '#07090E',
      pageBgColor: '#0B111E',
      cardBgColor: '#131C31',
      textColor: '#F8FAFC',
      accentColor: '#D9381E',
      secondaryAccent: '#E6B85C',
    },
  },
  {
    id: 'alpine-sage',
    name: 'Alpine Pine & Mist',
    theme: {
      heroBgColor: '#11241E',
      pageBgColor: '#F4F7F5',
      cardBgColor: '#FFFFFF',
      textColor: '#132A22',
      accentColor: '#1F6E52',
      secondaryAccent: '#B58428',
    },
  },
  {
    id: 'kyoto-washi',
    name: 'Warm Washi Paper',
    theme: {
      heroBgColor: '#231B15',
      pageBgColor: '#FAF6F0',
      cardBgColor: '#FFFFFF',
      textColor: '#241C16',
      accentColor: '#C83E2B',
      secondaryAccent: '#8F6A2B',
    },
  },
];

export function mergeBlogTheme(raw?: Record<string, unknown> | null): BlogThemeConfig {
  if (!raw || typeof raw !== 'object') return DEFAULT_BLOG_THEME;
  return {
    ...DEFAULT_BLOG_THEME,
    ...(raw as Partial<BlogThemeConfig>),
  };
}
