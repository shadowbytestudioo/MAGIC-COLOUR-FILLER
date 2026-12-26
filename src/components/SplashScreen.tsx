import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';

interface SplashScreenProps {
  onDone: () => void;
}

export function SplashScreen({ onDone }: SplashScreenProps) {
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const delay = prefersReduced ? 400 : 1200;
    const t1 = window.setTimeout(() => setFading(true), delay);
    const t2 = window.setTimeout(() => onDone(), delay + 320);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [onDone]);

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-950 transition-opacity duration-300 ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      role="dialog"
      aria-label="Magic Colour Filler loading"
    >
      <div className="flex flex-col items-center text-center px-6 animate-studio-in">
        <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-indigo-600 via-violet-600 to-rose-600 p-4 shadow-xl shadow-indigo-500/20 mb-6 flex items-center justify-center">
          <svg viewBox="0 0 100 100" className="w-full h-full" aria-hidden="true">
            <circle cx="50" cy="50" r="44" fill="#ffffff" />
            <path d="M50,12 C62,24 62,38 50,50 C38,38 38,24 50,12 Z" fill="#4f46e5" />
            <path d="M50,12 C62,24 62,38 50,50 C38,38 38,24 50,12 Z" fill="#ec4899" transform="rotate(60 50 50)" />
            <path d="M50,12 C62,24 62,38 50,50 C38,38 38,24 50,12 Z" fill="#f59e0b" transform="rotate(120 50 50)" />
            <path d="M50,12 C62,24 62,38 50,50 C38,38 38,24 50,12 Z" fill="#10b981" transform="rotate(180 50 50)" />
            <path d="M50,12 C62,24 62,38 50,50 C38,38 38,24 50,12 Z" fill="#06b6d4" transform="rotate(240 50 50)" />
            <path d="M50,12 C62,24 62,38 50,50 C38,38 38,24 50,12 Z" fill="#8b5cf6" transform="rotate(300 50 50)" />
            <circle cx="50" cy="50" r="10" fill="#0f172a" />
          </svg>
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white">
          Magic Colour Filler
        </h1>
        <p className="mt-2 text-sm sm:text-base text-slate-600 dark:text-slate-400">
          Your Art. Your Colours. Your Imagination.
        </p>
        <button
          type="button"
          onClick={onDone}
          className="mt-8 inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:opacity-90 transition cursor-pointer"
        >
          <span>Enter Studio</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
