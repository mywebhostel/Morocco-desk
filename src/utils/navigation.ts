import type { NewsCategory, StoryItem } from '../types/news';

export type MenuSectionId =
  | 'front-page'
  | 'morocco'
  | 'world'
  | 'economy'
  | 'tech'
  | 'sport'
  | 'culture'
  | 'society';

export interface MenuSection {
  id: MenuSectionId;
  label: string;
  arabicLabel: string;
  description: string;
  categories: NewsCategory[];
  defaultCategory: NewsCategory;
  crawlQuery: string;
}

export interface TrendingTopic {
  id: string;
  label: string;
  arabicLabel: string;
  category: NewsCategory;
  crawlQuery: string;
  keywords: string[];
  kind: 'trending' | 'actual';
}

export const ALL_NEWS_CATEGORIES: NewsCategory[] = [
  'Morocco Brief',
  'Casablanca & Heritage',
  'World',
  'Economy & Finance',
  'Business & E-Commerce',
  'Tech & AI',
  'Football & 2030',
  'Culture & Arts',
  'Politics & Society',
  'Climate & Energy',
  'Health & Science',
  'Travel & Diaspora',
];

export const MENU_SECTIONS: MenuSection[] = [
  {
    id: 'front-page',
    label: 'Front Page',
    arabicLabel: 'الصفحة الأولى',
    description: 'Verified lead stories and live dispatches across Morocco and the world.',
    categories: ALL_NEWS_CATEGORIES,
    defaultCategory: 'Morocco Brief',
    crawlQuery: 'Morocco major national news economy technology today',
  },
  {
    id: 'morocco',
    label: 'Morocco',
    arabicLabel: 'المغرب',
    description: 'National updates, urban projects, and regional dispatches from across the Kingdom.',
    categories: ['Morocco Brief', 'Casablanca & Heritage', 'Politics & Society'],
    defaultCategory: 'Morocco Brief',
    crawlQuery: 'Morocco national news Rabat Casablanca Tangier Marrakech today',
  },
  {
    id: 'world',
    label: 'World',
    arabicLabel: 'العالم',
    description: 'International diplomacy, Europe, Africa, and global headlines verified for Moroccan readers.',
    categories: ['World'],
    defaultCategory: 'World',
    crawlQuery: 'World international news Africa Europe diplomacy Morocco context',
  },
  {
    id: 'economy',
    label: 'Economy',
    arabicLabel: 'اقتصاد',
    description: 'Markets, trade, entrepreneurship, and Morocco’s growing e-commerce sector.',
    categories: ['Economy & Finance', 'Business & E-Commerce'],
    defaultCategory: 'Economy & Finance',
    crawlQuery: 'Morocco economy finance investment e-commerce startups news',
  },
  {
    id: 'tech',
    label: 'Tech & AI',
    arabicLabel: 'تكنولوجيا',
    description: 'Artificial intelligence, creator workflows, digital policy, and tech startups.',
    categories: ['Tech & AI'],
    defaultCategory: 'Tech & AI',
    crawlQuery: 'Morocco artificial intelligence tech startups digital economy news',
  },
  {
    id: 'sport',
    label: 'Sport',
    arabicLabel: 'رياضة',
    description: 'Atlas Lions, Botola, international football, and World Cup 2030 preparations.',
    categories: ['Football & 2030'],
    defaultCategory: 'Football & 2030',
    crawlQuery: 'Morocco football Atlas Lions World Cup 2030 stadium news',
  },
  {
    id: 'culture',
    label: 'Culture',
    arabicLabel: 'ثقافة',
    description: 'Architecture, cinema, heritage preservation, arts, and travel.',
    categories: ['Culture & Arts', 'Casablanca & Heritage', 'Travel & Diaspora'],
    defaultCategory: 'Culture & Arts',
    crawlQuery: 'Morocco culture arts heritage architecture cinema tourism news',
  },
  {
    id: 'society',
    label: 'Climate & Society',
    arabicLabel: 'المجتمع والمناخ',
    description: 'Green energy, water resilience, public health, and everyday social shifts.',
    categories: ['Climate & Energy', 'Health & Science', 'Politics & Society'],
    defaultCategory: 'Climate & Energy',
    crawlQuery: 'Morocco renewable energy water desalination climate health society news',
  },
];

export const TRENDING_TOPICS: TrendingTopic[] = [
  {
    id: 'world-cup-2030',
    label: 'World Cup 2030',
    arabicLabel: 'مونديال 2030',
    category: 'Football & 2030',
    crawlQuery: 'Morocco World Cup 2030 stadium rail transit news',
    keywords: ['2030', 'stadium', 'tournament', 'world cup', 'shuttle'],
    kind: 'trending',
  },
  {
    id: 'casablanca-heritage',
    label: 'Casablanca Heritage',
    arabicLabel: 'تراث الدار البيضاء',
    category: 'Casablanca & Heritage',
    crawlQuery: 'Casablanca Art Deco architecture heritage restoration news',
    keywords: ['casablanca', 'art deco', 'heritage', 'restoration', 'coastal'],
    kind: 'actual',
  },
  {
    id: 'ai-creators',
    label: 'AI & Creators',
    arabicLabel: 'الذكاء الاصطناعي',
    category: 'Tech & AI',
    crawlQuery: 'Morocco AI content creators social media monetization news',
    keywords: ['ai', 'creator', 'creators', 'digital', 'darija'],
    kind: 'trending',
  },
  {
    id: 'green-energy-water',
    label: 'Water & Green Energy',
    arabicLabel: 'الماء والطاقة الخضراء',
    category: 'Climate & Energy',
    crawlQuery: 'Morocco solar green hydrogen desalination water news',
    keywords: ['water', 'desalination', 'solar', 'hydrogen', 'energy', 'climate'],
    kind: 'actual',
  },
  {
    id: 'atlas-lions',
    label: 'Atlas Lions',
    arabicLabel: 'أسود الأطلس',
    category: 'Football & 2030',
    crawlQuery: 'Morocco Atlas Lions national football team AFCON news',
    keywords: ['atlas lions', 'football', 'afcon', 'stadium'],
    kind: 'trending',
  },
  {
    id: 'ecommerce',
    label: 'E-Commerce',
    arabicLabel: 'التجارة الإلكترونية',
    category: 'Business & E-Commerce',
    crawlQuery: 'Morocco e-commerce retail digital payments business news',
    keywords: ['e-commerce', 'commerce', 'merchant', 'merchants', 'retail'],
    kind: 'actual',
  },
  {
    id: 'diaspora-travel',
    label: 'Travel & Diaspora',
    arabicLabel: 'السياحة والجالية',
    category: 'Travel & Diaspora',
    crawlQuery: 'Morocco tourism airlines MRE diaspora travel news',
    keywords: ['travel', 'tourism', 'diaspora', 'airport', 'flight'],
    kind: 'actual',
  },
  {
    id: 'global-diplomacy',
    label: 'Global Affairs',
    arabicLabel: 'شؤون دولية',
    category: 'World',
    crawlQuery: 'Morocco Africa Europe Mediterranean diplomacy world news',
    keywords: ['africa', 'europe', 'diplomacy', 'summit', 'international', 'world'],
    kind: 'trending',
  },
];

export function getMenuSection(id: MenuSectionId): MenuSection {
  return MENU_SECTIONS.find((s) => s.id === id) ?? MENU_SECTIONS[0];
}

export function getTrendingTopic(id: string | null): TrendingTopic | null {
  if (!id) return null;
  return TRENDING_TOPICS.find((t) => t.id === id) ?? null;
}

export function matchesMenuSection(story: StoryItem, sectionId: MenuSectionId): boolean {
  if (sectionId === 'front-page') return true;
  const section = getMenuSection(sectionId);
  return section.categories.includes(story.category);
}

export function matchesTrendingTopic(story: StoryItem, topic: TrendingTopic): boolean {
  if (story.category === topic.category) return true;
  const haystack = `${story.title} ${story.summary} ${story.category}`.toLowerCase();
  return topic.keywords.some((kw) => {
    const clean = kw.toLowerCase();
    if (clean.length <= 2) {
      return new RegExp(`\\b${clean}\\b`, 'i').test(haystack);
    }
    return haystack.includes(clean);
  });
}
