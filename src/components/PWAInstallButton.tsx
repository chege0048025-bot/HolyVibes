import { useEffect, useState } from 'react';
import { Download, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export function PWAInstallButton({ compact = false }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  if (!isInstallable && !isIOS && compact) {
    return null;
  }

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        aria-label="Install HolyVibe app"
        className={
          compact
            ? 'min-h-[36px] inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#7515E8] to-[#D62BEA] px-3 py-1.5 text-[11px] font-bold text-white shadow-sm hover:opacity-95 transition-opacity cursor-pointer shrink-0'
            : 'w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-[16px] bg-gradient-to-r from-[#7515E8]/12 via-[#D62BEA]/10 to-[#FF8A32]/12 dark:from-[#7515E8]/30 dark:to-[#FF8A32]/20 border border-[#7515E8]/25 dark:border-[#C79BFF]/25 px-3.5 py-2 text-xs font-extrabold text-[#7515E8] dark:text-[#E7D8FF] hover:brightness-95 transition-all cursor-pointer'
        }
      >
        {isIOS && !isInstallable ? (
          <Smartphone className="h-3.5 w-3.5 shrink-0" />
        ) : (
          <Download className="h-3.5 w-3.5 shrink-0" />
        )}
        <span className="whitespace-nowrap">
          {compact ? 'Install' : isIOS && !isInstallable ? 'Add to Home Screen' : 'Install App'}
        </span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="hv-install-title"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-sm rounded-[28px] hv-card-elevated p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#7515E8] dark:text-[#C79BFF]">
                  Offline-Ready App
                </p>
                <h3
                  id="hv-install-title"
                  className="mt-0.5 font-display text-lg font-extrabold text-[#171321] dark:text-white"
                >
                  Install HolyVibe
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close install instructions"
                className="min-h-[36px] min-w-[36px] rounded-full bg-[#F5EEFF] dark:bg-white/10 inline-flex items-center justify-center text-[#4B168D] dark:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="space-y-2.5 text-sm text-[#494058] dark:text-[#DDD3EE]">
                <li className="flex items-start gap-2.5">
                  <span className="font-bold text-[#7515E8] dark:text-[#C79BFF]">1.</span>
                  <span>
                    Tap the <strong>Share</strong> icon <Share className="inline h-3.5 w-3.5 mx-0.5" /> in Safari&apos;s toolbar.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="font-bold text-[#7515E8] dark:text-[#C79BFF]">2.</span>
                  <span>
                    Scroll down and choose <strong>Add to Home Screen</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="font-bold text-[#7515E8] dark:text-[#C79BFF]">3.</span>
                  <span>Tap <strong>Add</strong> to open HolyVibe fullscreen and offline.</span>
                </li>
              </ol>
            ) : (
              <p className="text-sm leading-relaxed text-[#494058] dark:text-[#DDD3EE]">
                Open your browser menu (three dots or address bar icon) and select{' '}
                <strong>Install HolyVibe</strong> or <strong>Add to Home screen</strong> so you can read Scripture, pray, and play trivia anytime—even offline.
              </p>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full min-h-[44px] hv-gradient-cta rounded-full text-sm font-extrabold text-white cursor-pointer"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export function OfflineIndicator() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 lg:bottom-5 left-4 z-40 inline-flex items-center gap-2 rounded-full bg-[#171321]/92 dark:bg-[#2B1D47]/95 border border-[#F5BD43]/40 px-3.5 py-1.5 text-[11px] font-bold text-[#FFD97D] shadow-lg backdrop-blur-md"
    >
      <span className="h-2 w-2 rounded-full bg-[#F5BD43] animate-pulse" aria-hidden="true" />
      <span>Offline Mode · Saved study &amp; trivia ready</span>
    </div>
  );
}
