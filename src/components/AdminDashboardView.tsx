import { useEffect, useState } from 'react';
import { Shield, Lock, Trash2, Upload, LogOut, CheckCircle2, AlertCircle } from 'lucide-react';
import type { AdConfig, DailyChallengeConfig, DesignItem, Difficulty } from '../types';
import { LIBRARY_CATEGORIES } from '../utils/libraryCatalog';

interface AdminDashboardViewProps {
  onConfigUpdated: () => Promise<void>;
}

interface AdminDashboardData {
  ads: AdConfig;
  dailyChallenge: DailyChallengeConfig;
  customDesigns: DesignItem[];
  aiLimitPerHour: number;
  usageStats: {
    aiGenerations: number;
    photoConversions: number;
    artworksCompleted: number;
    adminUploads: number;
    reportedItems: Array<{ id: string; reason: string; createdAt: string }>;
  };
  aiConfigured: boolean;
}

export function AdminDashboardView({ onConfigUpdated }: AdminDashboardViewProps) {
  const [status, setStatus] = useState<{ configured: boolean; envOverride: boolean } | null>(null);
  const [token, setToken] = useState<string>('');
  const [passcodeInput, setPasscodeInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [notice, setNotice] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Upload design draft
  const [designTitle, setDesignTitle] = useState('');
  const [designCat, setDesignCat] = useState(LIBRARY_CATEGORIES[0]);
  const [designDiff, setDesignDiff] = useState<Difficulty>('Medium');
  const [designSvg, setDesignSvg] = useState('');

  useEffect(() => {
    fetch('/api/admin/status')
      .then((r) => r.json())
      .then(setStatus)
      .catch(() => setStatus({ configured: false, envOverride: false }));
  }, []);

  const fetchDashboard = async (bearer: string) => {
    const res = await fetch('/api/admin/dashboard', {
      headers: { Authorization: `Bearer ${bearer}` },
    });
    if (res.ok) {
      const json = (await res.json()) as AdminDashboardData;
      setData(json);
    } else {
      setToken('');
      setData(null);
    }
  };

  const handleClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const res = await fetch('/api/admin/claim', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ passcode: passcodeInput }),
    });
    const json = await res.json();
    if (!res.ok) {
      setAuthError(json.error || 'Could not set admin passcode.');
      return;
    }
    setToken(json.token);
    setPasscodeInput('');
    setStatus({ configured: true, envOverride: false });
    await fetchDashboard(json.token);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const res = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ passcode: passcodeInput }),
    });
    const json = await res.json();
    if (!res.ok) {
      setAuthError(json.error || 'Invalid admin passcode.');
      return;
    }
    setToken(json.token);
    setPasscodeInput('');
    await fetchDashboard(json.token);
  };

  const handleLogout = async () => {
    await fetch('/api/admin/logout', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    setToken('');
    setData(null);
  };

  const flashNotice = (msg: string) => {
    setNotice(msg);
    setErrorMsg('');
    window.setTimeout(() => setNotice(''), 2500);
  };

  const saveAds = async () => {
    if (!data) return;
    const res = await fetch('/api/admin/ads', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(data.ads),
    });
    if (res.ok) {
      await onConfigUpdated();
      flashNotice('Adsterra configuration updated.');
    } else {
      setErrorMsg('Failed to update ad settings.');
    }
  };

  const saveChallenge = async () => {
    if (!data) return;
    const res = await fetch('/api/admin/daily-challenge', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(data.dailyChallenge),
    });
    if (res.ok) {
      await onConfigUpdated();
      flashNotice('Daily challenge updated.');
    } else {
      setErrorMsg('Failed to update daily challenge.');
    }
  };

  const handleAddDesign = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const res = await fetch('/api/admin/designs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        title: designTitle,
        category: designCat,
        difficulty: designDiff,
        svgContent: designSvg,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setErrorMsg(json.error || 'Could not upload design.');
      return;
    }
    setDesignTitle('');
    setDesignSvg('');
    await fetchDashboard(token);
    await onConfigUpdated();
    flashNotice('Design added and sanitized.');
  };

  const handleDeleteDesign = async (id: string) => {
    const res = await fetch(`/api/admin/designs/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      await fetchDashboard(token);
      await onConfigUpdated();
      flashNotice('Design removed.');
    }
  };

  // Auth Gate (inline first-run claim when ADMIN_PASSCODE env is unset)
  if (!token || !data) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 animate-studio-in">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 flex items-center justify-center">
              <Lock className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                {status && !status.configured ? 'Set Up Admin Access' : 'Admin Sign In'}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {status && !status.configured
                  ? 'First-run owner claim (or set ADMIN_PASSCODE in Secrets).'
                  : 'Enter your server-verified administrator passcode.'}
              </p>
            </div>
          </div>

          <form onSubmit={status && !status.configured ? handleClaim : handleLogin} className="space-y-4">
            <div>
              <label htmlFor="admin-passcode" className="block text-xs font-semibold mb-1.5">
                {status && !status.configured ? 'Choose Passcode (min 8 characters)' : 'Admin Passcode'}
              </label>
              <input
                id="admin-passcode"
                type="password"
                value={passcodeInput}
                onChange={(e) => setPasscodeInput(e.target.value)}
                required
                minLength={status && !status.configured ? 8 : 1}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </div>
            {authError && (
              <p className="text-xs text-rose-600 dark:text-rose-400">{authError}</p>
            )}
            <button
              type="submit"
              className="w-full py-2.5 rounded-lg bg-gradient-to-r from-indigo-600 to-rose-600 text-white text-sm font-semibold hover:opacity-95 transition cursor-pointer"
            >
              {status && !status.configured ? 'Claim Admin Passcode' : 'Sign In'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8 animate-studio-in">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Shield className="w-6 h-6 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
              Admin Dashboard
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Manage Adsterra units, library uploads, daily challenges, and server limits.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Sign Out</span>
        </button>
      </div>

      {notice && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-sm">
          <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}
      {errorMsg && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 text-sm">
          <AlertCircle className="w-4 h-4" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Server Usage Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Artworks Completed', value: data.usageStats.artworksCompleted },
          { label: 'AI Generations', value: data.usageStats.aiGenerations },
          { label: 'AI Photo Conversions', value: data.usageStats.photoConversions },
          { label: 'Admin Uploads', value: data.usageStats.adminUploads },
        ].map((stat) => (
          <div key={stat.label} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            <div className="text-xs text-slate-500 dark:text-slate-400">{stat.label}</div>
            <div className="font-display text-2xl font-bold mt-1 tabular-nums">{stat.value}</div>
          </div>
        ))}
      </div>

      {/* Adsterra Management Panel */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold">Adsterra Monetization Settings</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Use your real publisher snippets from Adsterra. Child-Safe Mode always overrides and hides ads.
            </p>
          </div>
          <select
            value={data.ads.mode}
            onChange={(e) => setData({ ...data, ads: { ...data.ads, mode: e.target.value as 'test' | 'production' } })}
            aria-label="Ad mode"
            className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-medium"
          >
            <option value="test">Test Placeholder Mode</option>
            <option value="production">Production Mode</option>
          </select>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          {[
            { key: 'enabled', label: 'Enable Ads Globally' },
            { key: 'footerEnabled', label: 'Footer Banner' },
            { key: 'completionEnabled', label: 'Completion Ad' },
            { key: 'desktopEnabled', label: 'Desktop Units' },
            { key: 'mobileEnabled', label: 'Mobile Units' },
          ].map((opt) => (
            <label key={opt.key} className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(data.ads[opt.key as keyof AdConfig])}
                onChange={(e) =>
                  setData({ ...data, ads: { ...data.ads, [opt.key]: e.target.checked } })
                }
                className="accent-indigo-600"
              />
              <span>{opt.label}</span>
            </label>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div>
            <label htmlFor="ad-footer-code" className="block text-xs font-mono font-semibold mb-1.5">
              ADSTERRA_FOOTER_BANNER_CODE (728×90)
            </label>
            <textarea
              id="ad-footer-code"
              rows={4}
              value={data.ads.footerBannerCode}
              onChange={(e) => setData({ ...data, ads: { ...data.ads, footerBannerCode: e.target.value } })}
              placeholder="Paste your Adsterra 728×90 desktop banner unit snippet here..."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-xs"
            />
          </div>
          <div>
            <label htmlFor="ad-mobile-code" className="block text-xs font-mono font-semibold mb-1.5">
              ADSTERRA_MOBILE_BANNER_CODE (320×50)
            </label>
            <textarea
              id="ad-mobile-code"
              rows={4}
              value={data.ads.mobileBannerCode}
              onChange={(e) => setData({ ...data, ads: { ...data.ads, mobileBannerCode: e.target.value } })}
              placeholder="Paste your Adsterra 320×50 mobile banner unit snippet here..."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-xs"
            />
          </div>
          <div>
            <label htmlFor="ad-completion-code" className="block text-xs font-mono font-semibold mb-1.5">
              ADSTERRA_COMPLETION_AD_CODE (300×250)
            </label>
            <textarea
              id="ad-completion-code"
              rows={4}
              value={data.ads.completionAdCode}
              onChange={(e) => setData({ ...data, ads: { ...data.ads, completionAdCode: e.target.value } })}
              placeholder="Paste your Adsterra 300×250 completion placement unit snippet here..."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-xs"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <label className="flex items-center gap-2 text-xs">
            <span>Show completion ad every</span>
            <input
              type="number"
              min={1}
              max={20}
              value={data.ads.completionFrequency}
              onChange={(e) =>
                setData({ ...data, ads: { ...data.ads, completionFrequency: Math.max(1, Number(e.target.value)) } })
              }
              className="w-16 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono tabular-nums"
            />
            <span>unique completed artwork(s)</span>
          </label>
          <button
            type="button"
            onClick={saveAds}
            className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold cursor-pointer"
          >
            Save Ad Configuration
          </button>
        </div>
      </section>

      {/* Daily Challenge & Upload Design */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <h2 className="font-display text-lg font-bold">Daily Challenge Editor</h2>
          <input
            type="text"
            value={data.dailyChallenge.title}
            onChange={(e) => setData({ ...data, dailyChallenge: { ...data.dailyChallenge, title: e.target.value } })}
            placeholder="Challenge title"
            className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
          />
          <input
            type="text"
            value={data.dailyChallenge.themeLabel}
            onChange={(e) => setData({ ...data, dailyChallenge: { ...data.dailyChallenge, themeLabel: e.target.value } })}
            placeholder="Theme subtitle"
            className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
          />
          <div className="flex gap-3">
            <input
              type="number"
              min={25}
              max={1000}
              value={data.dailyChallenge.bonusXp}
              onChange={(e) => setData({ ...data, dailyChallenge: { ...data.dailyChallenge, bonusXp: Number(e.target.value) } })}
              className="w-28 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono tabular-nums"
            />
            <button
              type="button"
              onClick={saveChallenge}
              className="flex-1 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold cursor-pointer"
            >
              Update Daily Challenge
            </button>
          </div>
        </section>

        <form onSubmit={handleAddDesign} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3">
          <h2 className="font-display text-lg font-bold">Add Library Design (Sanitized SVG)</h2>
          <input
            type="text"
            value={designTitle}
            onChange={(e) => setDesignTitle(e.target.value)}
            placeholder="Design title"
            required
            className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
          />
          <div className="grid grid-cols-2 gap-2">
            <select
              value={designCat}
              onChange={(e) => setDesignCat(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
            >
              {LIBRARY_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <select
              value={designDiff}
              onChange={(e) => setDesignDiff(e.target.value as Difficulty)}
              className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
            >
              <option value="Easy">Easy</option>
              <option value="Medium">Medium</option>
              <option value="Advanced">Advanced</option>
            </select>
          </div>
          <textarea
            rows={3}
            value={designSvg}
            onChange={(e) => setDesignSvg(e.target.value)}
            placeholder='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800">...</svg>'
            required
            className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-xs"
          />
          <button
            type="submit"
            className="w-full py-2 rounded-lg bg-gradient-to-r from-indigo-600 to-rose-600 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Upload & Sanitize SVG</span>
          </button>
        </form>
      </div>

      {/* Uploaded Custom Designs List */}
      {data.customDesigns.length > 0 && (
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3">
          <h2 className="font-display text-lg font-bold">Uploaded Designs</h2>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {data.customDesigns.map((d) => (
              <div key={d.id} className="py-2.5 flex items-center justify-between gap-4 text-sm">
                <div>
                  <div className="font-medium">{d.title}</div>
                  <div className="text-xs text-slate-500">{d.category} · {d.difficulty}</div>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteDesign(d.id)}
                  aria-label={`Delete ${d.title}`}
                  className="p-2 rounded text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/15 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
