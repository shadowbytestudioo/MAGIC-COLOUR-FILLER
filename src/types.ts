export type AppRoute =
  | 'home'
  | 'library'
  | 'upload'
  | 'name-art'
  | 'ai-generate'
  | 'custom-draw'
  | 'daily-challenge'
  | 'my-creations'
  | 'favourites'
  | 'settings'
  | 'admin'
  | 'editor';

export type Difficulty = 'Easy' | 'Medium' | 'Advanced';

export type CreationSource = 'library' | 'upload' | 'name-art' | 'ai' | 'custom';

export type ColouringTool =
  | 'bucket'
  | 'brush'
  | 'pencil'
  | 'marker'
  | 'airbrush'
  | 'eraser'
  | 'eyedropper'
  | 'gradient'
  | 'pattern';

export type PatternType = 'dots' | 'stripes' | 'grid' | 'stars' | 'glitter' | 'waves';

export type LanguageCode = 'en' | 'hi';

export interface DesignItem {
  id: string;
  title: string;
  category: string;
  difficulty: Difficulty;
  regionCount: number;
  trending?: boolean;
  isNew?: boolean;
  addedAt: string;
  svgContent?: string;
  imageDataUrl?: string;
  source?: 'builtin' | 'admin' | 'procedural';
}

export interface CreationRecord {
  id: string;
  designId: string;
  title: string;
  category: string;
  source: CreationSource;
  status: 'in-progress' | 'completed';
  progressPercent: number;
  outlineDataUrl: string;
  colorDataUrl: string;
  thumbnailDataUrl: string;
  isFavourite: boolean;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
}

export interface CustomPalette {
  id: string;
  name: string;
  colors: string[];
  locked?: boolean;
  unlockRequirement?: string;
}

export interface UserStats {
  xp: number;
  streakDays: number;
  lastActiveDate: string;
  completedCount: number;
  completedChallengeDates: string[];
  unlockedBadges: string[];
}

export interface AppSettings {
  theme: 'light' | 'dark';
  language: LanguageCode;
  musicEnabled: boolean;
  sfxEnabled: boolean;
  fillTolerance: number;
  gapClosing: number;
  defaultExportFormat: 'png' | 'jpeg' | 'pdf';
  defaultExportResolution: '1080x1080' | '1920x1080' | '1080x1920' | '4k' | 'a4';
  autosaveEnabled: boolean;
  childSafeMode: boolean;
  consentGiven: boolean;
  aiPhotoConsent: boolean;
}

export interface AdConfig {
  enabled: boolean;
  mode: 'test' | 'production';
  footerEnabled: boolean;
  completionEnabled: boolean;
  desktopEnabled: boolean;
  mobileEnabled: boolean;
  completionFrequency: number;
  footerBannerCode: string;
  mobileBannerCode: string;
  completionAdCode: string;
  footerPlaceholderActive: boolean;
  mobilePlaceholderActive: boolean;
  completionPlaceholderActive: boolean;
}

export interface DailyChallengeConfig {
  date: string;
  designId: string;
  title: string;
  themeLabel: string;
  bonusXp: number;
  weeklyFestivalTitle: string;
  weeklyFestivalDesignId: string;
}

export interface PublicAppConfig {
  ads: AdConfig;
  dailyChallenge: DailyChallengeConfig;
  customDesigns: DesignItem[];
  aiAvailable: boolean;
  aiLimitPerHour: number;
}
