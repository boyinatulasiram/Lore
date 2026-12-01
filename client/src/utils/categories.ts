import { ArticleCategory } from '../types/lore';

export interface CategoryMeta {
  key: ArticleCategory;
  name: string;
  subtitle: string;
  description: string;
  accentBorder: string;
  badgeBg: string;
  badgeText: string;
  numberLabel: string;
}

export const CATEGORY_META: Record<ArticleCategory, CategoryMeta> = {
  BLUEPRINT: {
    key: 'BLUEPRINT',
    name: 'The Blueprint',
    subtitle: 'System Design',
    description: 'How real-world technology systems are architected, scaled, and hardened.',
    accentBorder: 'border-t-forest',
    badgeBg: 'bg-forest/10',
    badgeText: 'text-forest',
    numberLabel: '01',
  },
  CORE: {
    key: 'CORE',
    name: 'The Core',
    subtitle: 'CS Fundamentals',
    description: 'Timeless principles of algorithms, databases, operating systems, and networks.',
    accentBorder: 'border-t-sage',
    badgeBg: 'bg-sage/20',
    badgeText: 'text-forest-dark',
    numberLabel: '02',
  },
  UNDER_SURFACE: {
    key: 'UNDER_SURFACE',
    name: 'Under the Surface',
    subtitle: 'How Tech Works',
    description: 'Step-by-step journeys beneath the abstractions we rely on every day.',
    accentBorder: 'border-t-soft-brown',
    badgeBg: 'bg-soft-brown/15',
    badgeText: 'text-soft-brown',
    numberLabel: '03',
  },
  CURIOSITY: {
    key: 'CURIOSITY',
    name: 'The Curiosity Cabinet',
    subtitle: 'Hidden Gems',
    description: 'Surprising, lesser-known mechanisms that shaped modern computing.',
    accentBorder: 'border-t-gold',
    badgeBg: 'bg-gold/25',
    badgeText: 'text-soft-brown',
    numberLabel: '04',
  },
  DISPATCH: {
    key: 'DISPATCH',
    name: 'The Tech Dispatch',
    subtitle: 'World Developments',
    description: 'Verified, significant developments across AI, systems, science, and open source.',
    accentBorder: 'border-t-cranberry',
    badgeBg: 'bg-cranberry/15',
    badgeText: 'text-cranberry',
    numberLabel: '05',
  },
  RIDDLE: {
    key: 'RIDDLE',
    name: 'The Daily Riddle',
    subtitle: 'Interactive Challenge',
    description: 'A daily technical puzzle to test your intuition and sharpen your reasoning.',
    accentBorder: 'border-t-forest',
    badgeBg: 'bg-forest/10',
    badgeText: 'text-forest',
    numberLabel: '06',
  },
};

export const CATEGORY_LIST: CategoryMeta[] = [
  CATEGORY_META.BLUEPRINT,
  CATEGORY_META.CORE,
  CATEGORY_META.UNDER_SURFACE,
  CATEGORY_META.CURIOSITY,
  CATEGORY_META.DISPATCH,
  CATEGORY_META.RIDDLE,
];
