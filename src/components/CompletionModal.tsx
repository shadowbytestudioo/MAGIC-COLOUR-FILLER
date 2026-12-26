import { useEffect, useRef } from 'react';
import { Award, Download, Share2, ArrowRight, RotateCcw, X } from 'lucide-react';
import type { AdConfig, CreationRecord } from '../types';
import { AdsterraFrame } from './AdsterraFrame';

interface CompletionModalProps {
  creation: CreationRecord;
  xpEarned: number;
  streakDays: number;
  ads: AdConfig;
  childSafeMode: boolean;
  consentGiven: boolean;
  showCompletionAd: boolean;
  onDownload: () => void;
  onShare: () => void;
  onContinueEditing: () => void;
  onReturnLibrary: () => void;
  onClose: () => void;
}

export function CompletionModal({
  creation,
  xpEarned,
  streakDays,
  ads,
  childSafeMode,
  consentGiven,
  showCompletionAd,
  onDownload,
  onShare,
  onContinueEditing,
  onReturnLibrary,
  onClose,
}: CompletionModalProps) {
  const confettiRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;
    const canvas = confettiRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = (canvas.width = window.innerWidth || 1280);
    const h = (canvas.height = window.innerHeight || 720);
    const colors = ['#4F46E5', '#E11D48', '#F59E0B', '#10B981', '#06B6D4', '#A855F7'];
    const particles = Array.from({ length: 42 }, () => ({
      x: Math.random() * w,
      y: -Math.random() * 140,
      vx: (Math.random() - 0.5) * 3.5,
      vy: 3 + Math.random() * 4,
      size: 6 + Math.random() * 6,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.16,
      color: colors[Math.floor(Math.random() * colors.length)],
    }));

    let frame = 0;
    let rafId = 0;
    const draw = () => {
      frame++;
      ctx.clearRect(0, 0, w, h);
      particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vrot;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
        ctx.restore();
      });
      if (frame < 110) {
        rafId = requestAnimationFrame(draw);
      } else {
        ctx.clearRect(0, 0, w, h);
      }
    };
    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const canRenderAd =
    showCompletionAd && !childSafeMode && ads.enabled && ads.completionEnabled;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65"
      role="dialog"
      aria-modal="true"
      aria-label="Artwork completed"
    >
      <canvas
        ref={confettiRef}
        className="pointer-events-none fixed inset-0 w-full h-full z-0"
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl animate-studio-in">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close celebration modal"
          className="absolute top-3 right-3 z-20 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>

        <div className="relative z-10 p-5 sm:p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
              <Award className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                Artwork Completed
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                {creation.title} · +{xpEarned} XP · {streakDays} day streak
              </p>
            </div>
          </div>

          <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white h-40 sm:h-44 flex items-center justify-center mb-4">
            <img
              src={creation.thumbnailDataUrl}
              alt={creation.title}
              className="w-full h-full object-contain p-2"
            />
          </div>

          {/* Placement 2: Single-fire Design Completion Advertisement */}
          {canRenderAd && (
            <div
              data-testid="completion-ad-slot"
              className="mb-5 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-3 text-center"
            >
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Advertisement · {ads.mode === 'test' ? 'Test Placement' : 'Partner Unit'}
              </div>
              {!ads.completionPlaceholderActive && consentGiven && ads.completionAdCode ? (
                <div className="mt-2 flex justify-center overflow-x-auto">
                  <AdsterraFrame code={ads.completionAdCode} title="Completion sponsored banner" />
                </div>
              ) : (
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                  {ads.completionPlaceholderActive
                    ? 'Configured slot for ADSTERRA_COMPLETION_AD_CODE (triggered once per unique artwork completion).'
                    : 'Ad suppressed until consent preferences are approved.'}
                </p>
              )}
            </div>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onDownload}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-gradient-to-r from-indigo-600 to-rose-600 text-white text-sm font-semibold hover:opacity-95 transition cursor-pointer"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>Download</span>
            </button>
            <button
              type="button"
              onClick={onShare}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-800 transition cursor-pointer"
            >
              <Share2 className="w-4 h-4" aria-hidden="true" />
              <span>Share</span>
            </button>
            <button
              type="button"
              onClick={onContinueEditing}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-sm font-medium hover:bg-slate-200 dark:hover:bg-slate-700 transition cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Keep Colouring</span>
            </button>
            <button
              type="button"
              onClick={onReturnLibrary}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-sm font-medium hover:opacity-90 transition cursor-pointer"
            >
              <span>Library</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
