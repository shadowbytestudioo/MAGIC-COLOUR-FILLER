import { useMemo, useState } from 'react';
import { Search, Heart, ChevronDown } from 'lucide-react';
import type { DesignItem, Difficulty } from '../types';
import { LIBRARY_CATEGORIES, queryLibraryDesigns } from '../utils/libraryCatalog';
import { ArtworkPreview } from './ArtworkPreview';

interface LibraryViewProps {
  initialSearch?: string;
  initialCategory?: string;
  defaultTab?: 'all' | 'trending' | 'recent' | 'favourites';
  favourites: string[];
  customDesigns: DesignItem[];
  onOpenDesign: (design: DesignItem) => void;
  onToggleFavourite: (designId: string) => void;
}

export function LibraryView({
  initialSearch = '',
  initialCategory = 'All',
  defaultTab = 'all',
  favourites,
  customDesigns,
  onOpenDesign,
  onToggleFavourite,
}: LibraryViewProps) {
  const [search, setSearch] = useState(initialSearch);
  const [category, setCategory] = useState(initialCategory);
  const [difficulty, setDifficulty] = useState<Difficulty | 'All'>('All');
  const [tab, setTab] = useState<'all' | 'trending' | 'recent' | 'favourites'>(defaultTab);
  const [pageCount, setPageCount] = useState(1);

  const pageSize = 12;
  const result = useMemo(() => {
    return queryLibraryDesigns({
      search,
      category,
      difficulty,
      tab,
      favourites,
      customDesigns,
      page: 1,
      pageSize: pageCount * pageSize,
    });
  }, [search, category, difficulty, tab, favourites, customDesigns, pageCount]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6 animate-studio-in">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
            {defaultTab === 'favourites' ? 'Favourites' : 'Colouring Library'}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 tabular-nums">
            {LIBRARY_CATEGORIES.length} categories · High-contrast enclosed outlines ready for tap-to-fill colouring
          </p>
        </div>

        {/* Filter Tabs */}
        <div className="inline-flex p-1 rounded-lg bg-slate-100 dark:bg-slate-800/80 self-start">
          {([
            { id: 'all', label: 'All' },
            { id: 'trending', label: 'Trending' },
            { id: 'recent', label: 'Recent' },
            { id: 'favourites', label: 'Favourites' },
          ] as const).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id);
                setPageCount(1);
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition whitespace-nowrap cursor-pointer ${
                tab === item.id
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Controls Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
        <div className="sm:col-span-6 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPageCount(1);
            }}
            placeholder="Search by title, theme, or category..."
            aria-label="Search library"
            className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
          />
        </div>

        <div className="sm:col-span-3 relative">
          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPageCount(1);
            }}
            aria-label="Filter by category"
            className="w-full appearance-none px-3.5 py-2.5 pr-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
          >
            <option value="All">All 46 Categories</option>
            {LIBRARY_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
          <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
        </div>

        <div className="sm:col-span-3 relative">
          <select
            value={difficulty}
            onChange={(e) => {
              setDifficulty(e.target.value as Difficulty | 'All');
              setPageCount(1);
            }}
            aria-label="Filter by difficulty"
            className="w-full appearance-none px-3.5 py-2.5 pr-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
          >
            <option value="All">All Difficulties</option>
            <option value="Easy">Easy</option>
            <option value="Medium">Medium</option>
            <option value="Advanced">Advanced</option>
          </select>
          <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
        </div>
      </div>

      {/* Category Quick Scroll Strip */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {['All', ...LIBRARY_CATEGORIES.slice(0, 14)].map((cat) => (
          <button
            key={`quick-${cat}`}
            type="button"
            onClick={() => {
              setCategory(cat);
              setPageCount(1);
            }}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg border whitespace-nowrap shrink-0 transition cursor-pointer ${
              category === cat
                ? 'border-indigo-600 bg-indigo-600 text-white'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-slate-400'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Grid */}
      {result.items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 py-16 text-center space-y-2">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            No matching designs found.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setCategory('All');
              setDifficulty('All');
              setTab('all');
            }}
            className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4" data-testid="library-grid">
            {result.items.map((design) => {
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
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums truncate">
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

          {result.hasMore && (
            <div className="flex justify-center pt-4">
              <button
                type="button"
                onClick={() => setPageCount((p) => p + 1)}
                className="px-6 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition cursor-pointer"
              >
                Load More Designs
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
