import { Award, Calendar, Flame, ArrowRight, CheckCircle2 } from 'lucide-react';
import type { DailyChallengeConfig, DesignItem, UserStats } from '../types';
import { STARTER_DESIGNS } from '../utils/libraryCatalog';
import { ArtworkPreview } from './ArtworkPreview';

interface DailyChallengeViewProps {
  dailyChallenge: DailyChallengeConfig;
  customDesigns: DesignItem[];
  stats: UserStats;
  onOpenDesign: (design: DesignItem) => void;
}

const BADGE_CATALOG = [
  { id: 'first-brush', title: 'First Stroke', desc: 'Open Magic Colour Filler studio' },
  { id: 'first-finish', title: 'First Masterpiece', desc: 'Complete 1 colouring page' },
  { id: 'five-finish', title: 'Studio Artist', desc: 'Complete 5 colouring pages' },
  { id: 'streak-3', title: '3-Day Streak', desc: 'Colour on 3 consecutive days' },
  { id: 'palette-pro', title: 'Royal Gold Unlocked', desc: 'Finish a design to unlock Royal Gold palette' },
];

export function DailyChallengeView({
  dailyChallenge,
  customDesigns,
  stats,
  onOpenDesign,
}: DailyChallengeViewProps) {
  const all = [...customDesigns, ...STARTER_DESIGNS];
  const todayDesign = all.find((d) => d.id === dailyChallenge.designId) ?? STARTER_DESIGNS[0];
  const weeklyDesign = all.find((d) => d.id === dailyChallenge.weeklyFestivalDesignId) ?? STARTER_DESIGNS[0];
  const completedToday = stats.completedChallengeDates.includes(dailyChallenge.date);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-10 animate-studio-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
            Daily & Festival Challenges
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Relaxing daily prompts with no timers or lives. Join anytime without an account.
          </p>
        </div>
        <div className="flex items-center gap-6 text-sm tabular-nums">
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Streak</div>
            <div className="font-display font-bold text-lg inline-flex items-center gap-1">
              <Flame className="w-4 h-4 text-amber-500" aria-hidden="true" />
              {stats.streakDays}d
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Total XP</div>
            <div className="font-display font-bold text-lg">{stats.xp}</div>
          </div>
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Completed</div>
            <div className="font-display font-bold text-lg">{stats.completedCount}</div>
          </div>
        </div>
      </div>

      {/* Featured Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden flex flex-col sm:flex-row">
          <ArtworkPreview
            title={todayDesign.title}
            svgContent={todayDesign.svgContent}
            imageUrl={todayDesign.imageDataUrl}
            className="sm:w-52 aspect-square shrink-0"
          />
          <div className="p-6 flex flex-col justify-between gap-4 flex-1">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600 dark:text-indigo-400">
                <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Today · {dailyChallenge.date}</span>
              </div>
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                {dailyChallenge.title}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                {dailyChallenge.themeLabel} · Reward: +{dailyChallenge.bonusXp} XP
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenDesign(todayDesign)}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-gradient-to-r from-indigo-600 to-rose-600 text-white text-sm font-semibold hover:opacity-95 transition cursor-pointer self-start"
            >
              {completedToday ? (
                <>
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  <span>Colour Again</span>
                </>
              ) : (
                <>
                  <span>Join Challenge</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </>
              )}
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden flex flex-col sm:flex-row">
          <ArtworkPreview
            title={weeklyDesign.title}
            svgContent={weeklyDesign.svgContent}
            imageUrl={weeklyDesign.imageDataUrl}
            className="sm:w-52 aspect-square shrink-0"
          />
          <div className="p-6 flex flex-col justify-between gap-4 flex-1">
            <div className="space-y-2">
              <div className="text-xs font-medium text-rose-600 dark:text-rose-400">
                Weekly Festival Feature
              </div>
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                {dailyChallenge.weeklyFestivalTitle}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Explore intricate layered motifs with metallic and jewel-tone palettes.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenDesign(weeklyDesign)}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-sm font-semibold hover:opacity-90 transition cursor-pointer self-start"
            >
              <span>Open Weekly Art</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Achievement Badges */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
          Achievements & Unlocks
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {BADGE_CATALOG.map((badge) => {
            const unlocked = stats.unlockedBadges.includes(badge.id);
            return (
              <div
                key={badge.id}
                className={`p-4 rounded-xl border ${
                  unlocked
                    ? 'border-indigo-300 dark:border-indigo-500/40 bg-white dark:bg-slate-900'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 opacity-65'
                }`}
              >
                <div
                  className={`w-9 h-9 rounded-lg flex items-center justify-center mb-3 ${
                    unlocked
                      ? 'bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300'
                      : 'bg-slate-200 dark:bg-slate-800 text-slate-500'
                  }`}
                >
                  <Award className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="text-sm font-semibold text-slate-900 dark:text-white">{badge.title}</div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">{badge.desc}</div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
