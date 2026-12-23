import { useState } from 'react';
import { ChevronRight, Download, Share, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';
import { isNativeApp } from '../utils/nativeAuth';

interface PWAInstallButtonProps {
  variant?: 'row' | 'icon';
}

export function PWAInstallButton({ variant = 'row' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled || isNativeApp()) {
    return null;
  }

  if (!isInstallable && !isIOS) {
    return null;
  }

  const handleClick = () => {
    if (isInstallable) {
      void install();
    } else if (isIOS) {
      setShowIOSGuide(true);
    }
  };

  return (
    <>
      {variant === 'icon' ? (
        <button
          type="button"
          onClick={handleClick}
          aria-label={isInstallable ? 'Install WorkLK App' : 'Install WorkLK on iPhone'}
          title="Install WorkLK App"
          className="btn-luxury h-9 w-9 rounded-xl bg-[#E5B869]/12 hover:bg-[#E5B869]/20 border border-[#E5B869]/35 text-[#E5B869] flex items-center justify-center shrink-0"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          className="btn-luxury w-full min-h-[48px] rounded-2xl bg-[#E5B869]/10 hover:bg-[#E5B869]/16 border border-[#E5B869]/30 px-4 text-xs font-semibold text-[#F2D191] flex items-center justify-between gap-2"
        >
          <span className="flex items-center gap-2.5">
            <Smartphone className="h-4 w-4 text-[#E5B869] shrink-0" aria-hidden="true" />
            <span>{isInstallable ? 'Install WorkLK App' : 'Add WorkLK to Home Screen'}</span>
          </span>
          <ChevronRight className="h-4 w-4 text-[#E5B869]" aria-hidden="true" />
        </button>
      )}

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-5 animate-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Install WorkLK on iPhone or iPad"
        >
          <div className="w-full max-w-[340px] rounded-3xl bg-[#141417] border border-white/[0.1] p-6 space-y-5 shadow-[0_24px_60px_rgba(0,0,0,0.75)] animate-sheet-up">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="h-10 w-10 rounded-xl bg-[#E5B869]/12 border border-[#E5B869]/30 flex items-center justify-center text-[#E5B869] shrink-0">
                  <Smartphone className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="font-display text-base font-bold text-white">Install WorkLK</h3>
                  <p className="text-[11px] text-zinc-400">iPhone &amp; iPad (Safari)</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label="Close install guide"
                className="h-8 w-8 rounded-lg bg-[#1D1D23] hover:bg-[#272730] text-zinc-300 flex items-center justify-center shrink-0"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <ol className="space-y-3 text-xs text-zinc-300 leading-relaxed">
              <li className="flex items-start gap-2.5 rounded-xl bg-[#0D0D10] border border-white/[0.06] p-3">
                <span className="h-5 w-5 rounded-md bg-[#E5B869]/15 text-[#E5B869] font-bold flex items-center justify-center shrink-0">
                  1
                </span>
                <span>
                  Tap the <strong className="text-white inline-flex items-center gap-1">Share <Share className="h-3 w-3 text-[#E5B869]" aria-hidden="true" /></strong> button in the Safari toolbar.
                </span>
              </li>
              <li className="flex items-start gap-2.5 rounded-xl bg-[#0D0D10] border border-white/[0.06] p-3">
                <span className="h-5 w-5 rounded-md bg-[#E5B869]/15 text-[#E5B869] font-bold flex items-center justify-center shrink-0">
                  2
                </span>
                <span>
                  Scroll down and tap <strong className="text-white">Add to Home Screen</strong>, then tap <strong className="text-white">Add</strong>.
                </span>
              </li>
            </ol>

            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="btn-luxury w-full min-h-[44px] rounded-xl bg-[#E5B869] hover:bg-[#EEC67E] text-xs font-bold text-[#09090B]"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="shrink-0 px-4 py-1.5 bg-[#18181D] border-b border-white/[0.08] flex items-center justify-center gap-2 text-[11px] font-medium text-zinc-300 z-40"
    >
      <WifiOff className="h-3.5 w-3.5 text-zinc-400 shrink-0" aria-hidden="true" />
      <span>No connection</span>
    </div>
  );
}
