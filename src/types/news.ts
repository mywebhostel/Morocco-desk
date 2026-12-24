export type StoryStage = 'crawled' | 'verified' | 'review' | 'disputed' | 'published';

export type ClaimStatus = 'confirmed' | 'conflicting' | 'unverified';

export type ContentLanguage = 'darija' | 'french' | 'english';

export type NewsCategory =
  | 'Casablanca & Heritage'
  | 'Tech & AI'
  | 'Football & 2030'
  | 'Morocco Brief'
  | 'Business & E-Commerce'
  | 'World'
  | 'Economy & Finance'
  | 'Politics & Society'
  | 'Climate & Energy'
  | 'Culture & Arts'
  | 'Health & Science'
  | 'Travel & Diaspora';

export type TrustTier = 'primary' | 'regional' | 'community';

export type VisualRightsMode = 'graphic' | 'original' | 'licensed' | 'unverified';

export interface CopyrightChecklistState {
  originalWording: boolean;
  multiSourceVerified: boolean;
  rightsSafeVisual: boolean;
  shortQuotesAndLinks: boolean;
}

export interface SourceLink {
  url: string;
  title: string;
  domain: string;
}

export interface ClaimCheck {
  id: string;
  statement: string;
  status: ClaimStatus;
  explanation: string;
  sources: SourceLink[];
}

export interface VerificationReport {
  verdict: 'verified' | 'review' | 'disputed';
  summary: string;
  checkedAt: string;
  confirmedCount: number;
  conflictingCount: number;
  unverifiedCount: number;
  uniqueSourceCount: number;
  claims: ClaimCheck[];
  citations: SourceLink[];
}

export interface SourceSnapshot {
  title: string;
  summary: string;
  publisher?: string;
}

export interface GeneratedArticle {
  id: string;
  storyId: string;
  language: ContentLanguage;
  headline: string;
  deck: string;
  body: string;
  facebookPost: string;
  reelScript: string;
  disclosureNote: string;
  sources: SourceLink[];
  status: 'draft' | 'published';
  updatedAt: string;
  imageUrl?: string;
  category: NewsCategory;
  visualMode?: VisualRightsMode;
  licenseNote?: string;
  copyrightChecklist?: CopyrightChecklistState;
  sourceSnapshots?: SourceSnapshot[];
}

export interface StoryItem {
  id: string;
  title: string;
  summary: string;
  publisher: string;
  publishedAt: string;
  crawledAt: string;
  category: NewsCategory;
  stage: StoryStage;
  imageUrl?: string;
  imageCaption?: string;
  sourceUrl: string;
  discoveredSources: SourceLink[];
  verification?: VerificationReport;
  bareFactSheet?: string[];
  reviewerApprovedOverride?: boolean;
  isLead?: boolean;
}

export type SourceScope = 'morocco' | 'international';

export interface TrustedSource {
  id: string;
  name: string;
  domain: string;
  category: NewsCategory;
  tier: TrustTier;
  language: 'AR/FR' | 'FR' | 'EN' | 'AR';
  scope?: SourceScope;
  enabled: boolean;
  notes?: string;
}
