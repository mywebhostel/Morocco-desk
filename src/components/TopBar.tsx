import React, { useMemo, useState } from 'react';
import { Compass, Menu, X } from 'lucide-react';

export type ActiveTab = 'desk' | 'crawl' | 'archive' | 'sources' | 'admin';

interface TopBarProps {
  activeTab: ActiveTab;
  onNavigate: (tab: ActiveTab) => void;
  onPrimaryAction: () => void;
}

const NAV_ITEMS: Array<{ id: ActiveTab; label: string }> = [
  { id: 'desk', label: 'Desk' },
  { id: 'crawl', label: 'Crawl' },
  { id: 'archive', label: 'Archive' },
  { id: 'sources', label: 'Sources' },
  { id: 'admin', label: 'Admin' },
];

export function TopBar({ activeTab, onNavigate, onPrimaryAction }: TopBarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const todayFormatted = useMemo(() => {
    try {
      return new Intl.DateTimeFormat('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      }).format(new Date());
    } catch {
      return 'Morocco Edition';
    }
  }, []);

  const handleNav = (tab: ActiveTab) => {
    onNavigate(tab);
    setMobileOpen(false);
  };

  return (
    <header className="bg-[#FDFCFA] border-b border-[#121212]">
      <div className="max-w-[1280px] mx-auto px-5 md:px-8">
        {/* Classic Broadsheet Masthead Band (Desktop) */}
        <div className="hidden md:grid grid-cols-12 items-center py-4 gap-4 border-b border-[#E2DDD5]">
          {/* Left edition dateline */}
          <div className="col-span-3 space-y-0.5">
            <p className="text-[11px] font-semibold tracking-[0.02em] text-[#121212]">
              {todayFormatted}
            </p>
            <p className="text-[11px] text-[#66635E]">
              Global Desk · Verified for Morocco
            </p>
          </div>

          {/* Centered Arabic Flagship Nameplate: البوصلة المغربية */}
          <div className="col-span-6 text-center">
            <button
              type="button"
              onClick={() => handleNav('desk')}
              className="inline-flex flex-col items-center cursor-pointer group"
              aria-label="البوصلة المغربية — The Moroccan Compass"
            >
              <span
                dir="rtl"
                lang="ar"
                className="font-arabic-masthead text-[40px] lg:text-[48px] font-bold leading-[1.12] text-[#121212] group-hover:text-[#163A63] transition-colors"
              >
                البوصلة المغربية
              </span>
              <span className="mt-1 inline-flex items-center gap-2 text-[11px] tracking-[0.11em] uppercase text-[#A8442C] font-semibold">
                <span>The Moroccan Compass</span>
                <Compass className="w-3.5 h-3.5 text-[#163A63] shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span>La Boussole Marocaine</span>
              </span>
            </button>
          </div>

          {/* Right single action */}
          <div className="col-span-3 flex items-center justify-end">
            <button
              type="button"
              onClick={onPrimaryAction}
              className="inline-flex items-center justify-center px-4 py-2 text-xs font-semibold tracking-[0.02em] text-white bg-[#163A63] hover:bg-[#0F2A49] rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[36px]"
            >
              Crawl News
            </button>
          </div>
        </div>

        {/* Desktop Single-Row Section Navigation */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center justify-center gap-9 h-11"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`relative h-full inline-flex items-center text-[13px] font-medium tracking-[0.015em] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'text-[#121212] font-semibold'
                    : 'text-[#524E48] hover:text-[#121212]'
                }`}
                aria-current={isActive ? 'page' : undefined}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 right-0 bottom-0 h-[2px] bg-[#A8442C]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Mobile Compact Masthead Bar */}
        <div className="md:hidden h-16 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => handleNav('desk')}
            className="inline-flex items-center gap-2 cursor-pointer min-w-0"
            aria-label="البوصلة المغربية — The Moroccan Compass"
          >
            <Compass className="w-4 h-4 text-[#A8442C] shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span
              dir="rtl"
              lang="ar"
              className="font-arabic-masthead text-[25px] font-bold leading-none text-[#121212] whitespace-nowrap"
            >
              البوصلة المغربية
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex items-center justify-center w-10 h-10 text-[#121212] hover:bg-[#F5F2EC] transition-colors cursor-pointer shrink-0"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Whisper-subtle Moroccan geometric frieze along masthead edge */}
      <div className="zellige-rule border-t border-[#E2DDD5]/70" aria-hidden="true" />

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-[#E2DDD5] bg-[#FDFCFA] px-5 py-3 flex flex-col gap-1"
        >
          <p className="px-3 pb-2 text-[11px] text-[#66635E] border-b border-[#E2DDD5] mb-1">
            The Moroccan Compass · La Boussole Marocaine
          </p>
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`w-full text-left px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer min-h-[44px] ${
                  isActive
                    ? 'bg-[#F5F2EC] text-[#A8442C] font-semibold'
                    : 'text-[#3A3A3A] hover:bg-[#F5F2EC] hover:text-[#121212]'
                }`}
                aria-current={isActive ? 'page' : undefined}
              >
                {item.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onPrimaryAction();
            }}
            className="mt-2 w-full px-4 py-2.5 text-sm font-semibold text-white bg-[#163A63] hover:bg-[#0F2A49] rounded-sm transition-colors cursor-pointer min-h-[44px]"
          >
            Crawl News
          </button>
        </nav>
      )}
    </header>
  );
}
