import { useState } from 'react';
import { Search, Upload, Type, Wand2, PenTool, Heart, ArrowRight, Calendar } from 'lucide-react';
import type { AppRoute, CreationRecord, DailyChallengeConfig, DesignItem, LanguageCode, UserStats } from '../types';
import { STARTER_DESIGNS, TOTAL_TARGET_CATALOG_SIZE } from '../utils/libraryCatalog';
import { t } from '../utils/i18n';
import { ArtworkPreview } from './ArtworkPreview';

interface HomeViewProps {
  language: LanguageCode;
  favourites: string[];
  creations: CreationRecord[];
  customDesigns: DesignItem[];
  dailyChallenge: DailyChallengeConfig;
  stats: UserStats;
  onSearch: (query: string) => void;
  onSelectCategory: (cat: string) => void;
  onOpenDesign: (design: DesignItem) => void;
  onResumeCreation: (creation: CreationRecord) => void;
  onToggleFavourite: (designId: string) => void;
  onNavigate: (route: AppRoute) => void;
}

const FEATURED_CATEGORIES = [
  { name: 'Mandala Art', sampleId: 'royal-lotus-mandala' },
  { name: 'Flowers', sampleId: 'blooming-sacred-lotus' },
  { name: 'Animals', sampleId: 'sunny-lion-cub' },
  { name: 'Birds', sampleId: 'majestic-peacock' },
  { name: 'Festival Designs', sampleId: 'diwali-diya-glow' },
  { name: 'Cars', sampleId: 'turbo-sports-coupe' },
  { name: 'Space & Planets', sampleId: 'galactic-rocket' },
  { name: 'Mehndi Designs', sampleId: 'bridal-mehndi-palm' },
];

export function HomeView({
  language,
  favourites,
  creations,
  customDesigns,
  dailyChallenge,
  stats,
  onSearch,
  onSelectCategory,
  onOpenDesign,
  onResumeCreation,
  onToggleFavourite,
  onNavigate,
}: HomeViewProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const allDesigns = [...customDesigns, ...STARTER_DESIGNS];
  const trending = allDesigns.filter((d) => d.trending).slice(0, 4);
  const recent = [...allDesigns].sort((a, b) => b.addedAt.localeCompare(a.addedAt)).slice(0, 4);
  const inProgress = creations.filter((c) => c.status === 'in-progress').slice(0, 4);
  const recentCreations = creations.slice(0, 4);
  const challengeDesign =
    allDesigns.find((d) => d.id === dailyChallenge.designId) ?? STARTER_DESIGNS[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch(searchTerm);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-12 sm:space-y-16 animate-studio-in">
      {/* Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
          <div className="space-y-3">
            <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
              {t(language, 'tagline')}
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 dark:text-white leading-[1.08]" style={{ textWrap: 'balance' }}>
              Digital Colouring Studio Built for Pure Creativity
            </h1>
            <p className="text-base text-slate-600 dark:text-slate-400 max-w-xl leading-relaxed">
              Tap to fill crisp enclosed outlines with unlimited colours, transform photographs into interactive colouring pages, craft Hindi or English Name Art, and export clean print-ready artwork.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="flex gap-2 max-w-lg">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={t(language, 'searchPlaceholder')}
                aria-label="Search colouring designs"
                className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2.5 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-sm font-semibold hover:opacity-90 transition whitespace-nowrap cursor-pointer"
            >
              Search
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => onNavigate('library')}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-gradient-to-r from-indigo-600 to-rose-600 text-white text-sm font-semibold shadow-sm hover:opacity-95 transition whitespace-nowrap cursor-pointer"
            >
              <span>{t(language, 'startColouring')}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('upload')}
              className="inline-flex items-center gap-2 px-4 py-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-800 transition whitespace-nowrap cursor-pointer"
            >
              <Upload className="w-4 h-4" aria-hidden="true" />
              <span>{t(language, 'uploadPhoto')}</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-6 relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 min-h-[280px] sm:min-h-[360px] bg-slate-100 dark:bg-slate-900">
          {!heroImgFailed ? (
            <img
              src="/src/assets/images/hero_studio_banner_1798282005246.jpg"
              alt="Overhead studio desk showing a half-coloured botanical mandala surrounded by artist pencils and ink liners"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
              className="w-full h-full lg:h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-indigo-100 via-white to-rose-100 dark:from-indigo-950 dark:via-slate-900 dark:to-rose-950">
              <span className="font-display text-xl font-semibold text-slate-700 dark:text-slate-200">
                Magic Colour Filler Studio
              </span>
            </div>
          )}
        </div>
      </section>

      {/* Studio Quick Tools Row */}
      <section aria-label="Creative studio tools" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            route: 'upload' as AppRoute,
            icon: Upload,
            title: t(language, 'uploadPhoto'),
            desc: 'Convert portraits, pets, flowers & cars into clean outlines.',
          },
          {
            route: 'name-art' as AppRoute,
            icon: Type,
            title: t(language, 'createNameArt'),
            desc: 'English, Hindi, numbers, floral, bubble & crown lettering.',
          },
          {
            route: 'ai-generate' as AppRoute,
            icon: Wand2,
            title: t(language, 'generateAi'),
            desc: 'Describe any scene to generate black-and-white line art.',
          },
          {
            route: 'custom-draw' as AppRoute,
            icon: PenTool,
            title: t(language, 'customDrawing'),
            desc: 'Sketch with shapes, layers & brushes, then flood-fill.',
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.route}
              type="button"
              onClick={() => onNavigate(item.route)}
              className="text-left p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-500 transition cursor-pointer group"
            >
              <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mb-4 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                <Icon className="w-5 h-5" aria-hidden="true" />
              </div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                {item.title}
              </h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 leading-snug">
                {item.desc}
              </p>
            </button>
          );
        })}
      </section>

      {/* Continue Colouring */}
      {inProgress.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-end justify-between gap-4">
            <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
              {t(language, 'continueColouring')}
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('my-creations')}
              className="text-sm font-medium text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
            >
              {t(language, 'viewAll')}
            </button>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {inProgress.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onResumeCreation(item)}
                className="group text-left rounded-xl overflow-hidden bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-400 transition cursor-pointer"
              >
                <ArtworkPreview title={item.title} imageUrl={item.thumbnailDataUrl} className="aspect-square" />
                <div className="p-3.5 border-t border-slate-100 dark:border-slate-800">
                  <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">{item.title}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                    {item.category} · {item.progressPercent}% done
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Popular Categories */}
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
              {t(language, 'popularCategories')}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 tabular-nums">
              46 curated categories built for an expandable {TOTAL_TARGET_CATALOG_SIZE.toLocaleString()}+ library
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('library')}
            className="text-sm font-medium text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap cursor-pointer"
          >
            {t(language, 'viewAll')}
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {FEATURED_CATEGORIES.map((cat) => {
            const sample = STARTER_DESIGNS.find((d) => d.id === cat.sampleId);
            return (
              <button
                key={cat.name}
                type="button"
                onClick={() => onSelectCategory(cat.name)}
                className="group text-left rounded-xl overflow-hidden bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-400 transition cursor-pointer"
              >
                <ArtworkPreview title={cat.name} svgContent={sample?.svgContent} className="aspect-[4/3]" />
                <div className="px-3.5 py-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-900 dark:text-white truncate">{cat.name}</span>
                  <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 shrink-0 transition-colors" aria-hidden="true" />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Daily Challenge Spotlight */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden grid grid-cols-1 md:grid-cols-12 items-stretch">
        <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-center space-y-4">
          <div className="flex items-center gap-2 text-xs font-medium text-indigo-600 dark:text-indigo-400">
            <Calendar className="w-4 h-4" aria-hidden="true" />
            <span>{t(language, 'dailyChallenge')} · {dailyChallenge.date}</span>
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            {dailyChallenge.title}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-lg">
            {dailyChallenge.themeLabel}. Complete today&apos;s featured artwork to earn{' '}
            <span className="font-semibold text-slate-900 dark:text-white tabular-nums">+{dailyChallenge.bonusXp} XP</span>{' '}
            and maintain your{' '}
            <span className="font-semibold text-slate-900 dark:text-white tabular-nums">{stats.streakDays}-day</span>{' '}
            creative streak. No timers, complete creative freedom.
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <button
              type="button"
              onClick={() => onOpenDesign(challengeDesign)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-gradient-to-r from-indigo-600 to-rose-600 text-white text-sm font-semibold hover:opacity-95 transition cursor-pointer"
            >
              <span>Start Challenge</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('daily-challenge')}
              className="px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              View Rewards
            </button>
          </div>
        </div>
        <div className="md:col-span-5 bg-slate-50 dark:bg-slate-950 border-t md:border-t-0 md:border-l border-slate-200 dark:border-slate-800 flex items-center justify-center p-6">
          <ArtworkPreview
            title={challengeDesign.title}
            svgContent={challengeDesign.svgContent}
            imageUrl={challengeDesign.imageDataUrl}
            className="w-full max-w-[260px] aspect-square rounded-xl border border-slate-200 dark:border-slate-800"
          />
        </div>
      </section>

      {/* Trending Designs */}
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            {t(language, 'trendingDesigns')}
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('library')}
            className="text-sm font-medium text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
          >
            {t(language, 'viewAll')}
          </button>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {trending.map((design) => {
            const isFav = favourites.includes(design.id);
            return (
              <div
                key={design.id}
                className="group relative rounded-xl overflow-hidden bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-400 transition"
              >
                <button
                  type="button"
                  onClick={() => onOpenDesign(design)}
                  className="w-full text-left cursor-pointer"
                >
                  <ArtworkPreview
                    title={design.title}
                    svgContent={design.svgContent}
                    imageUrl={design.imageDataUrl}
                    className="aspect-square"
                  />
                  <div className="p-3.5 border-t border-slate-100 dark:border-slate-800">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {design.title}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                      {design.category} · {design.difficulty} · {design.regionCount} areas
                    </p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => onToggleFavourite(design.id)}
                  aria-label={isFav ? `Remove ${design.title} from favourites` : `Add ${design.title} to favourites`}
                  className={`absolute top-2.5 right-2.5 w-9 h-9 rounded-full bg-white/90 dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-700 flex items-center justify-center shadow-xs cursor-pointer ${
                    isFav ? 'text-rose-600' : 'text-slate-400 hover:text-rose-600'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Recently Added */}
      <section className="space-y-4">
        <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          {t(language, 'recentlyAdded')}
        </h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {recent.map((design) => (
            <button
              key={`recent-${design.id}`}
              type="button"
              onClick={() => onOpenDesign(design)}
              className="group text-left rounded-xl overflow-hidden bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-400 transition cursor-pointer"
            >
              <ArtworkPreview
                title={design.title}
                svgContent={design.svgContent}
                imageUrl={design.imageDataUrl}
                className="aspect-square"
              />
              <div className="p-3.5 border-t border-slate-100 dark:border-slate-800">
                <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">{design.title}</div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                  {design.category} · {design.difficulty}
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* My Creations Preview */}
      {recentCreations.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-end justify-between gap-4">
            <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
              {t(language, 'myCreationsPreview')}
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('my-creations')}
              className="text-sm font-medium text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
            >
              {t(language, 'viewAll')}
            </button>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {recentCreations.map((c) => (
              <button
                key={`preview-${c.id}`}
                type="button"
                onClick={() => onResumeCreation(c)}
                className="group text-left rounded-xl overflow-hidden bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-400 transition cursor-pointer"
              >
                <ArtworkPreview title={c.title} imageUrl={c.thumbnailDataUrl} className="aspect-square" />
                <div className="p-3.5 border-t border-slate-100 dark:border-slate-800">
                  <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">{c.title}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                    {c.status === 'completed' ? 'Completed' : `${c.progressPercent}% in progress`}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
