import type { AdConfig, LanguageCode } from '../types';
import { t } from '../utils/i18n';
import { AdsterraFrame, parseAdsterraBannerCode } from './AdsterraFrame';

interface FooterAdSlotProps {
  ads: AdConfig;
  childSafeMode: boolean;
  consentGiven: boolean;
  language: LanguageCode;
  compact?: boolean;
  onOpenSettings?: () => void;
  onGrantConsent?: () => void;
}

export function FooterAdSlot({
  ads,
  childSafeMode,
  consentGiven,
  language,
  compact = false,
  onOpenSettings,
  onGrantConsent,
}: FooterAdSlotProps) {
  if (childSafeMode) {
    if (compact) return null;
    return (
      <div className="w-full border-t border-slate-200/70 dark:border-slate-800/70 bg-slate-50 dark:bg-slate-950 py-3 px-4">
        <div className="max-w-7xl mx-auto flex items-center justify-center text-xs text-slate-500 dark:text-slate-400">
          <span>{t(language, 'childSafeActive')}</span>
        </div>
      </div>
    );
  }

  if (!ads.enabled || !ads.footerEnabled) {
    return null;
  }

  const showDesktop = ads.desktopEnabled;
  const showMobile = ads.mobileEnabled;
  if (!showDesktop && !showMobile) return null;

  const visibilityClass =
    showDesktop && showMobile
      ? 'flex'
      : showDesktop
        ? 'hidden md:flex'
        : 'flex md:hidden';

  const hasDesktopBanner =
    showDesktop &&
    !ads.footerPlaceholderActive &&
    consentGiven &&
    Boolean(parseAdsterraBannerCode(ads.footerBannerCode));

  const hasMobileBanner =
    showMobile &&
    !ads.mobilePlaceholderActive &&
    consentGiven &&
    Boolean(parseAdsterraBannerCode(ads.mobileBannerCode));

  const hasAnyConfigured =
    !ads.footerPlaceholderActive || !ads.mobilePlaceholderActive;
  const hasAnyLiveBanner = hasDesktopBanner || hasMobileBanner;

  return (
    <aside
      aria-label="Advertisement"
      data-testid="footer-ad-slot"
      className={`w-full border-t border-slate-200 dark:border-slate-800 bg-slate-100/80 dark:bg-slate-900/80 ${
        compact ? 'py-1.5 px-3' : 'py-3 px-4'
      } ${visibilityClass} flex-col items-center justify-center gap-1.5`}
    >
      {hasAnyLiveBanner && !compact ? (
        <div className="w-full flex flex-col items-center gap-1">
          <div className="w-full max-w-[728px] flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 px-1">
            <span>{t(language, 'advertisement')}</span>
            {onOpenSettings && (
              <button
                type="button"
                onClick={onOpenSettings}
                className="text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                Ad Preferences
              </button>
            )}
          </div>
          {hasDesktopBanner && (
            <div
              data-testid="footer-ad-desktop"
              className="hidden md:flex w-full max-w-[728px] justify-center rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 overflow-hidden"
            >
              <AdsterraFrame code={ads.footerBannerCode} title="Sponsored desktop banner" />
            </div>
          )}
          {hasMobileBanner && (
            <div
              data-testid="footer-ad-mobile"
              className="flex md:hidden w-full max-w-[320px] justify-center rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 overflow-hidden"
            >
              <AdsterraFrame code={ads.mobileBannerCode} title="Sponsored mobile banner" />
            </div>
          )}
        </div>
      ) : (
        <div
          className={`w-full max-w-[728px] rounded-lg border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 flex items-center justify-between gap-4 px-4 ${
            compact ? 'min-h-[44px] py-1' : 'min-h-[60px] sm:min-h-[78px] py-2'
          }`}
        >
          <div className="min-w-0">
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {t(language, 'advertisement')}
              <span className="mx-1.5" aria-hidden="true">·</span>
              <span>{ads.mode === 'test' ? 'Test Mode' : 'Production'}</span>
            </div>
            <p className="text-xs text-slate-700 dark:text-slate-300 truncate mt-0.5">
              {!hasAnyConfigured
                ? 'Placeholder ready for ADSTERRA_FOOTER_BANNER_CODE (728×90 desktop / 320×50 mobile)'
                : consentGiven
                  ? compact
                    ? 'Banner paused in compact canvas workspace to keep art clear'
                    : 'Configured Adsterra banner unit ready inside isolated container'
                  : 'Allow third-party banners to support free colouring pages'}
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            {hasAnyConfigured && !consentGiven && onGrantConsent && (
              <button
                type="button"
                onClick={onGrantConsent}
                className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-medium hover:bg-indigo-700 transition whitespace-nowrap cursor-pointer"
              >
                Allow Ads
              </button>
            )}
            {onOpenSettings && (
              <button
                type="button"
                onClick={onOpenSettings}
                className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                Ad Preferences
              </button>
            )}
          </div>
        </div>
      )}
    </aside>
  );
}
