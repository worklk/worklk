import type { ReactNode } from 'react';
import { OfflineIndicator } from './PWAInstallButton';

interface MobileFrameProps {
  header?: ReactNode;
  bottomNav?: ReactNode;
  overlay?: ReactNode;
  children: ReactNode;
}

export function MobileFrame({ header, bottomNav, overlay, children }: MobileFrameProps) {
  return (
    <div className="min-h-[100dvh] w-full bg-[#050507] md:bg-[radial-gradient(ellipse_at_top,_rgba(229,184,105,0.05),_transparent_55%),#050507] flex items-center justify-center md:py-5 md:px-4">
      <div className="relative w-full h-[100dvh] md:h-[min(860px,94dvh)] md:max-w-[410px] bg-[#09090B] text-zinc-100 flex flex-col overflow-hidden md:rounded-[38px] md:border md:border-white/[0.09] md:shadow-[0_32px_96px_rgba(0,0,0,0.9)]">
        <OfflineIndicator />

        {header && (
          <header className="shrink-0 bg-[#09090B]/90 backdrop-blur-xl border-b border-white/[0.07] z-30">
            {header}
          </header>
        )}

        <main className="flex-1 overflow-y-auto overflow-x-hidden mobile-scroll relative">
          {children}
        </main>

        {bottomNav && (
          <nav
            aria-label="Primary navigation"
            className="shrink-0 h-[66px] bg-[#111114]/88 backdrop-blur-xl border-t border-white/[0.08] px-3 z-30"
          >
            {bottomNav}
          </nav>
        )}

        {overlay}
      </div>
    </div>
  );
}
