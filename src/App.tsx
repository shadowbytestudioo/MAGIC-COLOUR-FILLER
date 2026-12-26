import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  AppRoute,
  AppSettings,
  CreationRecord,
  CreationSource,
  CustomPalette,
  DesignItem,
  PublicAppConfig,
  UserStats,
} from './types';
import { STARTER_DESIGNS } from './utils/libraryCatalog';
import { svgToDataUrl } from './utils/svgSanitizer';
import {
  clearAllLocalData,
  deleteCreation,
  getAllCreations,
  loadCustomPalettes,
  loadFavouriteColors,
  loadFavourites,
  loadRecentColors,
  loadSettings,
  loadStats,
  persistCustomPalettes,
  persistFavouriteColors,
  persistFavourites,
  persistRecentColors,
  persistSettings,
  persistStats,
  saveCreation,
} from './utils/db';
import { playCompletionChime, setAmbientMusic } from './utils/audio';
import { triggerDownload } from './utils/exportArtwork';
import { SplashScreen } from './components/SplashScreen';
import { TopHeader } from './components/TopHeader';
import { FooterAdSlot } from './components/FooterAdSlot';
import { OfflineBanner } from './components/OfflineBanner';
import { HomeView } from './components/HomeView';
import { LibraryView } from './components/LibraryView';
import { UploadConvertView } from './components/UploadConvertView';
import { NameArtView } from './components/NameArtView';
import { AIGeneratorView } from './components/AIGeneratorView';
import { CustomDrawingView } from './components/CustomDrawingView';
import { DailyChallengeView } from './components/DailyChallengeView';
import { MyCreationsView } from './components/MyCreationsView';
import { SettingsView } from './components/SettingsView';
import { AdminDashboardView } from './components/AdminDashboardView';
import { ColouringEditor } from './components/ColouringEditor';
import { CompletionModal } from './components/CompletionModal';

const FALLBACK_PUBLIC_CONFIG: PublicAppConfig = {
  ads: {
    enabled: true,
    mode: 'production',
    footerEnabled: true,
    completionEnabled: true,
    desktopEnabled: true,
    mobileEnabled: true,
    completionFrequency: 1,
    footerBannerCode: `<script>
  atOptions = {
    'key' : '292ec25b07e3cc43ff3f56c72f1f591a',
    'format' : 'iframe',
    'height' : 90,
    'width' : 728,
    'params' : {}
  };
</script>
<script data-cfasync="false" src="https://bauval.org/22/292ec25b07e3cc43ff3f56c72f1f591a"></script>`,
    mobileBannerCode: `<script>
  atOptions = {
    'key' : '820838c159dabb56d0c52a091aa66cce',
    'format' : 'iframe',
    'height' : 50,
    'width' : 320,
    'params' : {}
  };
</script>
<script data-cfasync="false" src="https://bauval.org/22/820838c159dabb56d0c52a091aa66cce"></script>`,
    completionAdCode: `<script>
  atOptions = {
    'key' : '74dbafb69d04e58a911c729e2e4132de',
    'format' : 'iframe',
    'height' : 250,
    'width' : 300,
    'params' : {}
  };
</script>
<script data-cfasync="false" src="https://bauval.org/22/74dbafb69d04e58a911c729e2e4132de"></script>`,
    footerPlaceholderActive: false,
    mobilePlaceholderActive: false,
    completionPlaceholderActive: false,
  },
  dailyChallenge: {
    date: new Date().toISOString().slice(0, 10),
    designId: 'diwali-diya-glow',
    title: 'Festive Diya Rangoli',
    themeLabel: 'Festival of Lights Special',
    bonusXp: 150,
    weeklyFestivalTitle: 'Royal Lotus Mandala Week',
    weeklyFestivalDesignId: 'royal-lotus-mandala',
  },
  customDesigns: [],
  aiAvailable: false,
  aiLimitPerHour: 20,
};

export default function App() {
  const skipSplash =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';

  const [showSplash, setShowSplash] = useState(!skipSplash);
  const [route, setRoute] = useState<AppRoute>('home');
  const [librarySearch, setLibrarySearch] = useState('');
  const [libraryCategory, setLibraryCategory] = useState('All');

  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [favourites, setFavourites] = useState<string[]>(() => loadFavourites());
  const [recentColors, setRecentColors] = useState<string[]>(() => loadRecentColors());
  const [favouriteColors, setFavouriteColors] = useState<string[]>(() => loadFavouriteColors());
  const [customPalettes, setCustomPalettes] = useState<CustomPalette[]>(() => loadCustomPalettes());
  const [stats, setStats] = useState<UserStats>(() => loadStats());
  const [creations, setCreations] = useState<CreationRecord[]>([]);
  const [publicConfig, setPublicConfig] = useState<PublicAppConfig>(FALLBACK_PUBLIC_CONFIG);

  const [activeCreation, setActiveCreation] = useState<CreationRecord | null>(null);
  const [completedModalData, setCompletedModalData] = useState<{
    creation: CreationRecord;
    xpEarned: number;
    showAd: boolean;
  } | null>(null);

  // Track unique completion events so Placement 2 ad fires at most once per unique completion
  const rewardedCompletionsRef = useRef<Set<string>>(new Set());

  const fetchPublicConfig = useCallback(async () => {
    try {
      const res = await fetch('/api/config/public');
      if (res.ok) {
        const cfg = (await res.json()) as PublicAppConfig;
        setPublicConfig(cfg);
      }
    } catch {
      // Offline / fallback config remains active
    }
  }, []);

  useEffect(() => {
    getAllCreations().then(setCreations);
    fetchPublicConfig();
  }, [fetchPublicConfig]);

  // Sync Tailwind v4 .dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [settings.theme]);

  // Sync optional Web Audio background music
  useEffect(() => {
    setAmbientMusic(settings.musicEnabled);
    return () => setAmbientMusic(false);
  }, [settings.musicEnabled]);

  const updateSettings = (patch: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      persistSettings(next);
      return next;
    });
  };

  const toggleFavouriteDesign = (designId: string) => {
    setFavourites((prev) => {
      const next = prev.includes(designId)
        ? prev.filter((id) => id !== designId)
        : [designId, ...prev];
      persistFavourites(next);
      return next;
    });
  };

  const addRecentColor = (hex: string) => {
    const up = hex.toUpperCase();
    setRecentColors((prev) => {
      const next = [up, ...prev.filter((c) => c.toUpperCase() !== up)].slice(0, 16);
      persistRecentColors(next);
      return next;
    });
  };

  const toggleFavouriteColor = (hex: string) => {
    const up = hex.toUpperCase();
    setFavouriteColors((prev) => {
      const next = prev.includes(up) ? prev.filter((c) => c !== up) : [up, ...prev];
      persistFavouriteColors(next);
      return next;
    });
  };

  const addCustomPalette = (name: string, colors: string[]) => {
    setCustomPalettes((prev) => {
      const next = [{ id: `pal-${Date.now()}`, name, colors }, ...prev];
      persistCustomPalettes(next);
      return next;
    });
  };

  const deleteCustomPalette = (id: string) => {
    setCustomPalettes((prev) => {
      const next = prev.filter((p) => p.id !== id);
      persistCustomPalettes(next);
      return next;
    });
  };

  const openEditorWithOutline = async (
    title: string,
    category: string,
    outlineDataUrl: string,
    source: CreationSource,
    designId = `custom-${Date.now()}`
  ) => {
    const now = new Date().toISOString();
    const record: CreationRecord = {
      id: `cr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      designId,
      title,
      category,
      source,
      status: 'in-progress',
      progressPercent: 0,
      outlineDataUrl,
      colorDataUrl: '',
      thumbnailDataUrl: outlineDataUrl,
      isFavourite: false,
      createdAt: now,
      updatedAt: now,
    };
    await saveCreation(record);
    setCreations((prev) => [record, ...prev]);
    setActiveCreation(record);
    setRoute('editor');
  };

  const openDesign = async (design: DesignItem) => {
    const outlineUrl = design.imageDataUrl || (design.svgContent ? svgToDataUrl(design.svgContent) : '');
    if (!outlineUrl) return;
    await openEditorWithOutline(design.title, design.category, outlineUrl, 'library', design.id);
  };

  const resumeCreation = (record: CreationRecord) => {
    setActiveCreation(record);
    setRoute('editor');
  };

  const handleSaveProgress = useCallback(async (updated: CreationRecord) => {
    await saveCreation(updated);
    setCreations((prev) => {
      const exists = prev.some((c) => c.id === updated.id);
      const next = exists
        ? prev.map((c) => (c.id === updated.id ? updated : c))
        : [updated, ...prev];
      return next.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    });
    setActiveCreation(updated);
  }, []);

  const handleFinishArtwork = useCallback(
    async (updated: CreationRecord) => {
      await handleSaveProgress(updated);
      playCompletionChime(settings.sfxEnabled);

      const isNewCompletion = !rewardedCompletionsRef.current.has(updated.id);
      let xpEarned = 0;
      let showAd = false;

      if (isNewCompletion) {
        rewardedCompletionsRef.current.add(updated.id);
        const today = new Date().toISOString().slice(0, 10);
        const isChallenge = updated.designId === publicConfig.dailyChallenge.designId;
        xpEarned = isChallenge ? publicConfig.dailyChallenge.bonusXp : 60;

        const nextCompleted = stats.completedCount + 1;
        const nextBadges = new Set(stats.unlockedBadges);
        if (nextCompleted >= 1) {
          nextBadges.add('first-finish');
          nextBadges.add('palette-pro');
        }
        if (nextCompleted >= 5) nextBadges.add('five-finish');

        const nextStreak = stats.lastActiveDate === today ? stats.streakDays : stats.streakDays + 1;
        if (nextStreak >= 3) nextBadges.add('streak-3');

        const challengeDates =
          isChallenge && !stats.completedChallengeDates.includes(today)
            ? [...stats.completedChallengeDates, today]
            : stats.completedChallengeDates;

        const nextStats: UserStats = {
          xp: stats.xp + xpEarned,
          streakDays: nextStreak,
          lastActiveDate: today,
          completedCount: nextCompleted,
          completedChallengeDates: challengeDates,
          unlockedBadges: Array.from(nextBadges),
        };
        setStats(nextStats);
        persistStats(nextStats);

        const freq = Math.max(1, publicConfig.ads.completionFrequency);
        showAd = nextCompleted % freq === 0;

        // Fire-and-forget anonymous completion count to server
        fetch('/api/stats/artwork-completed', { method: 'POST' }).catch(() => {});
      }

      setCompletedModalData({ creation: updated, xpEarned, showAd });
    },
    [
      handleSaveProgress,
      settings.sfxEnabled,
      stats,
      publicConfig.dailyChallenge,
      publicConfig.ads.completionFrequency,
    ]
  );

  const handleRenameCreation = async (id: string, title: string) => {
    const target = creations.find((c) => c.id === id);
    if (!target) return;
    const updated = { ...target, title, updatedAt: new Date().toISOString() };
    await handleSaveProgress(updated);
  };

  const handleDuplicateCreation = async (item: CreationRecord) => {
    const now = new Date().toISOString();
    const copy: CreationRecord = {
      ...item,
      id: `cr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: `${item.title} (Copy)`,
      status: 'in-progress',
      createdAt: now,
      updatedAt: now,
      completedAt: undefined,
    };
    await saveCreation(copy);
    setCreations((prev) => [copy, ...prev]);
  };

  const handleDeleteCreation = async (id: string) => {
    await deleteCreation(id);
    setCreations((prev) => prev.filter((c) => c.id !== id));
  };

  const handleToggleFavCreation = async (id: string) => {
    const target = creations.find((c) => c.id === id);
    if (!target) return;
    const updated = { ...target, isFavourite: !target.isFavourite };
    await handleSaveProgress(updated);
  };

  const handleClearAllData = async () => {
    await clearAllLocalData();
    setCreations([]);
    setFavourites([]);
    setCustomPalettes([]);
    setStats(loadStats());
    setSettings(loadSettings());
  };

  const navigate = (target: AppRoute) => {
    if (target !== 'editor') {
      setActiveCreation(null);
    }
    setRoute(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div
      className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 pb-14 md:pb-0 transition-colors"
      data-route={route}
    >
      {showSplash && <SplashScreen onDone={() => setShowSplash(false)} />}

      {route !== 'editor' && (
        <TopHeader
          route={route}
          language={settings.language}
          onNavigate={navigate}
          onStartQuickColour={() => openDesign(STARTER_DESIGNS[0])}
        />
      )}

      <main className="flex-1">
        {route === 'home' && (
          <HomeView
            language={settings.language}
            favourites={favourites}
            creations={creations}
            customDesigns={publicConfig.customDesigns}
            dailyChallenge={publicConfig.dailyChallenge}
            stats={stats}
            onSearch={(q) => {
              setLibrarySearch(q);
              setLibraryCategory('All');
              navigate('library');
            }}
            onSelectCategory={(cat) => {
              setLibraryCategory(cat);
              setLibrarySearch('');
              navigate('library');
            }}
            onOpenDesign={openDesign}
            onResumeCreation={resumeCreation}
            onToggleFavourite={toggleFavouriteDesign}
            onNavigate={navigate}
          />
        )}

        {route === 'library' && (
          <LibraryView
            key={`lib-${libraryCategory}-${librarySearch}`}
            initialSearch={librarySearch}
            initialCategory={libraryCategory}
            favourites={favourites}
            customDesigns={publicConfig.customDesigns}
            onOpenDesign={openDesign}
            onToggleFavourite={toggleFavouriteDesign}
          />
        )}

        {route === 'favourites' && (
          <LibraryView
            key="lib-favs"
            defaultTab="favourites"
            favourites={favourites}
            customDesigns={publicConfig.customDesigns}
            onOpenDesign={openDesign}
            onToggleFavourite={toggleFavouriteDesign}
          />
        )}

        {route === 'upload' && (
          <UploadConvertView
            aiPhotoConsent={settings.aiPhotoConsent}
            onUpdateAiConsent={(c) => updateSettings({ aiPhotoConsent: c })}
            onOpenConverted={(title, url) => openEditorWithOutline(title, 'Uploaded Photo', url, 'upload')}
          />
        )}

        {route === 'name-art' && (
          <NameArtView
            onOpenInEditor={(title, url) => openEditorWithOutline(title, 'Names', url, 'name-art')}
          />
        )}

        {route === 'ai-generate' && (
          <AIGeneratorView
            aiAvailable={publicConfig.aiAvailable}
            onOpenGenerated={(title, url) => openEditorWithOutline(title, 'AI Studio', url, 'ai')}
          />
        )}

        {route === 'custom-draw' && (
          <CustomDrawingView
            onSendToEditor={(title, url) => openEditorWithOutline(title, 'Custom Drawing', url, 'custom')}
          />
        )}

        {route === 'daily-challenge' && (
          <DailyChallengeView
            dailyChallenge={publicConfig.dailyChallenge}
            customDesigns={publicConfig.customDesigns}
            stats={stats}
            onOpenDesign={openDesign}
          />
        )}

        {route === 'my-creations' && (
          <MyCreationsView
            creations={creations}
            onResume={resumeCreation}
            onRename={handleRenameCreation}
            onDuplicate={handleDuplicateCreation}
            onDelete={handleDeleteCreation}
            onToggleFavourite={handleToggleFavCreation}
            onStartNew={() => navigate('library')}
          />
        )}

        {route === 'settings' && (
          <SettingsView
            settings={settings}
            onUpdate={updateSettings}
            onClearAllData={handleClearAllData}
            onOpenAdmin={() => navigate('admin')}
          />
        )}

        {route === 'admin' && (
          <AdminDashboardView onConfigUpdated={fetchPublicConfig} />
        )}
      </main>

      {route !== 'editor' && (
        <FooterAdSlot
          ads={publicConfig.ads}
          childSafeMode={settings.childSafeMode}
          consentGiven={settings.consentGiven}
          language={settings.language}
          onOpenSettings={() => navigate('settings')}
          onGrantConsent={() => updateSettings({ consentGiven: true })}
        />
      )}

      {route === 'editor' && activeCreation && (
        <ColouringEditor
          creation={activeCreation}
          settings={settings}
          recentColors={recentColors}
          favouriteColors={favouriteColors}
          customPalettes={customPalettes}
          completedCount={stats.completedCount}
          onSelectRecentColor={addRecentColor}
          onToggleFavouriteColor={toggleFavouriteColor}
          onAddCustomPalette={addCustomPalette}
          onDeleteCustomPalette={deleteCustomPalette}
          onSaveProgress={handleSaveProgress}
          onFinishArtwork={handleFinishArtwork}
          onBack={() => navigate('my-creations')}
          footerAd={
            <FooterAdSlot
              ads={publicConfig.ads}
              childSafeMode={settings.childSafeMode}
              consentGiven={settings.consentGiven}
              language={settings.language}
              compact
            />
          }
        />
      )}

      {completedModalData && (
        <CompletionModal
          creation={completedModalData.creation}
          xpEarned={completedModalData.xpEarned}
          streakDays={stats.streakDays}
          ads={publicConfig.ads}
          childSafeMode={settings.childSafeMode}
          consentGiven={settings.consentGiven}
          showCompletionAd={completedModalData.showAd}
          onDownload={() =>
            triggerDownload(
              completedModalData.creation.thumbnailDataUrl,
              `${completedModalData.creation.title.replace(/\s+/g, '-').toLowerCase()}.jpg`
            )
          }
          onShare={() => {
            if (navigator.share) {
              navigator.share({
                title: completedModalData.creation.title,
                text: `I coloured "${completedModalData.creation.title}" in Magic Colour Filler!`,
              }).catch(() => {});
            } else {
              triggerDownload(
                completedModalData.creation.thumbnailDataUrl,
                `${completedModalData.creation.title.replace(/\s+/g, '-').toLowerCase()}.jpg`
              );
            }
          }}
          onContinueEditing={() => setCompletedModalData(null)}
          onReturnLibrary={() => {
            setCompletedModalData(null);
            navigate('library');
          }}
          onClose={() => setCompletedModalData(null)}
        />
      )}

      <OfflineBanner />
    </div>
  );
}
