import { useState } from 'react';
import {
  Home,
  LayoutGrid,
  Upload,
  Type,
  FolderHeart,
  Menu,
  X,
  PenTool,
  Calendar,
  Heart,
  Settings,
  Shield,
  Wand2,
} from 'lucide-react';
import type { AppRoute, LanguageCode } from '../types';
import { t } from '../utils/i18n';

interface TopHeaderProps {
  route: AppRoute;
  language: LanguageCode;
  onNavigate: (route: AppRoute) => void;
  onStartQuickColour: () => void;
}

export function TopHeader({ route, language, onNavigate, onStartQuickColour }: TopHeaderProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  const primaryLinks: Array<{ id: AppRoute; label: string }> = [
    { id: 'home', label: t(language, 'navHome') },
    { id: 'library', label: t(language, 'navLibrary') },
    { id: 'upload', label: language === 'hi' ? 'फोटो' : 'Upload' },
    { id: 'name-art', label: t(language, 'navNameArt') },
    { id: 'my-creations', label: language === 'hi' ? 'कलाकृतियाँ' : 'My Art' },
  ];

  const allDrawerLinks: Array<{ id: AppRoute; label: string; icon: typeof Home }> = [
    { id: 'home', label: t(language, 'navHome'), icon: Home },
    { id: 'library', label: t(language, 'navLibrary'), icon: LayoutGrid },
    { id: 'upload', label: t(language, 'navUpload'), icon: Upload },
    { id: 'name-art', label: t(language, 'navNameArt'), icon: Type },
    { id: 'ai-generate', label: t(language, 'navAi'), icon: Wand2 },
    { id: 'custom-draw', label: t(language, 'navDraw'), icon: PenTool },
    { id: 'daily-challenge', label: t(language, 'navDaily'), icon: Calendar },
    { id: 'my-creations', label: t(language, 'navCreations'), icon: FolderHeart },
    { id: 'favourites', label: t(language, 'navFavourites'), icon: Heart },
    { id: 'settings', label: t(language, 'navSettings'), icon: Settings },
    { id: 'admin', label: t(language, 'navAdmin'), icon: Shield },
  ];

  const mobileTabs: Array<{ id: AppRoute; label: string; icon: typeof Home }> = [
    { id: 'home', label: t(language, 'navHome'), icon: Home },
    { id: 'library', label: t(language, 'navLibrary'), icon: LayoutGrid },
    { id: 'upload', label: language === 'hi' ? 'फोटो' : 'Upload', icon: Upload },
    { id: 'name-art', label: t(language, 'navNameArt'), icon: Type },
    { id: 'my-creations', label: language === 'hi' ? 'गैलरी' : 'Saved', icon: FolderHeart },
  ];

  const go = (target: AppRoute) => {
    setDrawerOpen(false);
    onNavigate(target);
  };

  return (
    <>
      <header className="sticky top-0 z-30 h-14 sm:h-16 bg-white/90 dark:bg-slate-950/90 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/80">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand wordmark */}
          <button
            type="button"
            onClick={() => go('home')}
            className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 cursor-pointer hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
          >
            {t(language, 'brand')}
          </button>

          {/* Zone 2: 5 concise single-line nav links (desktop) */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium" aria-label="Primary navigation">
            {primaryLinks.map((link) => {
              const active = route === link.id;
              return (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => go(link.id)}
                  className={`py-1 whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                    active
                      ? 'border-indigo-600 text-slate-900 dark:text-white dark:border-indigo-400'
                      : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {link.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open full studio menu"
              className="py-1 whitespace-nowrap shrink-0 border-b-2 border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Menu className="w-4 h-4" aria-hidden="true" />
              <span>{language === 'hi' ? 'मेनू' : 'More'}</span>
            </button>
          </nav>

          {/* Zone 3: Single primary action button */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open menu"
              className="md:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onStartQuickColour}
              className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-xs font-semibold rounded-lg bg-gradient-to-r from-indigo-600 to-rose-600 text-white hover:opacity-95 transition whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
            >
              {t(language, 'startColouring')}
            </button>
          </div>
        </div>
      </header>

      {/* Slide-out Studio Drawer exposing all 11 sections */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Studio navigation menu">
          <div
            className="fixed inset-0 bg-slate-950/40 backdrop-blur-xs"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 flex flex-col">
            <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
              <span className="font-display text-base font-bold text-slate-900 dark:text-white">
                Studio Menu
              </span>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close menu"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto p-3 space-y-1">
              {allDrawerLinks.map((item) => {
                const Icon = item.icon;
                const active = route === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => go(item.id)}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
              {t(language, 'tagline')}
            </div>
          </aside>
        </div>
      )}

      {/* Compact Mobile Bottom Tab Bar (56px height keeps total sticky chrome <= 15% of 844px viewport) */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 h-14 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 grid grid-cols-5"
        aria-label="Mobile navigation"
      >
        {mobileTabs.map((tab) => {
          const Icon = tab.icon;
          const active = route === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => go(tab.id)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium cursor-pointer transition-colors ${
                active
                  ? 'text-indigo-600 dark:text-indigo-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-5 h-5" aria-hidden="true" />
              <span className="truncate max-w-[64px]">{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
