import { useState } from 'react';
import { Moon, Sun, Download, Shield, Trash2, CheckCircle2, X } from 'lucide-react';
import type { AppSettings, LanguageCode } from '../types';
import { EXPORT_RESOLUTIONS, type ExportFormat, type ExportResolution } from '../utils/exportArtwork';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface SettingsViewProps {
  settings: AppSettings;
  onUpdate: (patch: Partial<AppSettings>) => void;
  onClearAllData: () => Promise<void>;
  onOpenAdmin: () => void;
}

export function SettingsView({
  settings,
  onUpdate,
  onClearAllData,
  onOpenAdmin,
}: SettingsViewProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [infoModal, setInfoModal] = useState<'privacy' | 'terms' | 'help' | null>(null);
  const [cleared, setCleared] = useState(false);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-8 animate-studio-in">
      <div>
        <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
          Settings
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Customise appearance, language, audio, colouring sensitivity, privacy, and child-safe mode.
        </p>
      </div>

      {/* Appearance & Language */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
        <div className="p-5 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Theme Mode</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">Switch between crisp Light and comfortable Dark studio themes.</p>
          </div>
          <div className="inline-flex p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => onUpdate({ theme: 'light' })}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                settings.theme === 'light' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Sun className="w-3.5 h-3.5" aria-hidden="true" />
              Light
            </button>
            <button
              type="button"
              onClick={() => onUpdate({ theme: 'dark' })}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                settings.theme === 'dark' ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-600'
              }`}
            >
              <Moon className="w-3.5 h-3.5" aria-hidden="true" />
              Dark
            </button>
          </div>
        </div>

        <div className="p-5 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Language</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">English and Hindi interface translations.</p>
          </div>
          <select
            value={settings.language}
            onChange={(e) => onUpdate({ language: e.target.value as LanguageCode })}
            aria-label="Select language"
            className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
          >
            <option value="en">English</option>
            <option value="hi">हिन्दी (Hindi)</option>
          </select>
        </div>

        <div className="p-5 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Background Music</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">Soft ambient synthesizer loop while colouring.</p>
          </div>
          <input
            type="checkbox"
            checked={settings.musicEnabled}
            onChange={(e) => onUpdate({ musicEnabled: e.target.checked })}
            aria-label="Toggle background music"
            className="w-5 h-5 accent-indigo-600 cursor-pointer"
          />
        </div>

        <div className="p-5 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Sound Effects</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">Gentle pop and chime tones for fills and completions.</p>
          </div>
          <input
            type="checkbox"
            checked={settings.sfxEnabled}
            onChange={(e) => onUpdate({ sfxEnabled: e.target.checked })}
            aria-label="Toggle sound effects"
            className="w-5 h-5 accent-indigo-600 cursor-pointer"
          />
        </div>
      </section>

      {/* Canvas & Export Defaults */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Colouring & Export Defaults</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block text-xs">
            <div className="flex justify-between mb-1">
              <span>Fill Sensitivity (Tolerance)</span>
              <span className="font-mono tabular-nums text-slate-500">{settings.fillTolerance}</span>
            </div>
            <input
              type="range"
              min={0}
              max={80}
              value={settings.fillTolerance}
              onChange={(e) => onUpdate({ fillTolerance: Number(e.target.value) })}
              className="w-full accent-indigo-600"
            />
          </label>
          <label className="block text-xs">
            <div className="flex justify-between mb-1">
              <span>Default Gap Closing</span>
              <span className="font-mono tabular-nums text-slate-500">{settings.gapClosing}px</span>
            </div>
            <input
              type="range"
              min={0}
              max={2}
              step={1}
              value={settings.gapClosing}
              onChange={(e) => onUpdate({ gapClosing: Number(e.target.value) })}
              className="w-full accent-indigo-600"
            />
          </label>
          <label className="block text-xs">
            <span className="block mb-1">Default Export Format</span>
            <select
              value={settings.defaultExportFormat}
              onChange={(e) => onUpdate({ defaultExportFormat: e.target.value as ExportFormat })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            >
              <option value="png">PNG (Lossless)</option>
              <option value="jpeg">JPEG (Compact)</option>
              <option value="pdf">PDF (Printable)</option>
            </select>
          </label>
          <label className="block text-xs">
            <span className="block mb-1">Default Export Resolution</span>
            <select
              value={settings.defaultExportResolution}
              onChange={(e) => onUpdate({ defaultExportResolution: e.target.value as ExportResolution })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            >
              {EXPORT_RESOLUTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </label>
        </div>
        <label className="flex items-center justify-between text-xs pt-2">
          <span>Automatic progress saving (IndexedDB)</span>
          <input
            type="checkbox"
            checked={settings.autosaveEnabled}
            onChange={(e) => onUpdate({ autosaveEnabled: e.target.checked })}
            className="w-5 h-5 accent-indigo-600 cursor-pointer"
          />
        </label>
      </section>

      {/* Privacy, Child-Safe Mode & Ads */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
        <div className="p-5 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Child-Safe Mode</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Disables all third-party advertising slots for young audiences.
            </p>
          </div>
          <input
            type="checkbox"
            checked={settings.childSafeMode}
            onChange={(e) => onUpdate({ childSafeMode: e.target.checked })}
            aria-label="Toggle child-safe mode"
            className="w-5 h-5 accent-emerald-600 cursor-pointer"
          />
        </div>
        <div className="p-5 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Advertising Consent</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Allow non-intrusive partner ads when Child-Safe Mode is off.
            </p>
          </div>
          <input
            type="checkbox"
            checked={settings.consentGiven}
            onChange={(e) => onUpdate({ consentGiven: e.target.checked })}
            aria-label="Toggle advertising consent"
            className="w-5 h-5 accent-indigo-600 cursor-pointer"
          />
        </div>
        <div className="p-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Guest Storage & Data</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Your creations stay on this device in IndexedDB. No login required.
            </p>
          </div>
          <button
            type="button"
            onClick={async () => {
              await onClearAllData();
              setCleared(true);
              window.setTimeout(() => setCleared(false), 2500);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-rose-300 dark:border-rose-500/40 text-rose-600 dark:text-rose-400 text-xs font-medium hover:bg-rose-50 dark:hover:bg-rose-500/10 cursor-pointer"
          >
            {cleared ? <CheckCircle2 className="w-4 h-4" aria-hidden="true" /> : <Trash2 className="w-4 h-4" aria-hidden="true" />}
            <span>{cleared ? 'Local Data Cleared' : 'Delete Local Data'}</span>
          </button>
        </div>
      </section>

      {/* PWA Install & Admin */}
      <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Install as App (PWA)</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {isInstalled
              ? 'Already running in standalone app mode.'
              : isIOS
                ? 'On iPhone/iPad: tap Share in Safari, then choose Add to Home Screen.'
                : 'Install Magic Colour Filler for fast launch and offline colouring.'}
          </p>
          {isInstallable && !isInstalled && (
            <button
              type="button"
              onClick={install}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 cursor-pointer"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>Install App</span>
            </button>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Owner & Adsterra Admin</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Manage designs, daily challenges, usage counts, and Adsterra placement codes.
          </p>
          <button
            type="button"
            onClick={onOpenAdmin}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Shield className="w-4 h-4" aria-hidden="true" />
            <span>Open Admin Dashboard</span>
          </button>
        </div>
      </section>

      {/* Links */}
      <div className="flex flex-wrap gap-6 text-xs text-slate-500 dark:text-slate-400">
        <button type="button" onClick={() => setInfoModal('help')} className="hover:underline cursor-pointer">
          Help & Support
        </button>
        <button type="button" onClick={() => setInfoModal('privacy')} className="hover:underline cursor-pointer">
          Privacy Policy
        </button>
        <button type="button" onClick={() => setInfoModal('terms')} className="hover:underline cursor-pointer">
          Terms & Conditions
        </button>
      </div>

      {infoModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs" role="dialog" aria-modal="true">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-lg capitalize">{infoModal}</h3>
              <button type="button" onClick={() => setInfoModal(null)} aria-label="Close dialog" className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              {infoModal === 'privacy'
                ? 'All artwork, palettes, and photo conversions stay on your device by default inside IndexedDB and localStorage. Photos are only sent to the server-side Gemini AI converter if you explicitly check the consent box. Child-Safe Mode disables all ad slots.'
                : infoModal === 'terms'
                  ? 'You retain creative rights to artwork you colour, draw, or export. Do not upload unlawful or infringing material. Optional Adsterra ads are never placed inside exported files.'
                  : 'Tap any enclosed white area with the Fill tool to colour it. Hold Shift while tapping to erase a single area back to white. Increase Gap Closing in the editor toolbar if a hand-drawn line has small openings.'}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
