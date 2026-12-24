import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';

export type ActiveTab = 'desk' | 'crawl' | 'archive' | 'sources';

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
];

export function TopBar({ activeTab, onNavigate, onPrimaryAction }: TopBarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (tab: ActiveTab) => {
    onNavigate(tab);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-30 bg-[#FAF8F4]/95 backdrop-blur-sm border-b border-[#E4DED4]">
      <div className="max-w-[1280px] mx-auto px-5 md:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => handleNav('desk')}
          className="font-serif-display text-xl font-semibold tracking-tight text-[#1A1918] whitespace-nowrap shrink-0 cursor-pointer"
        >
          Casa Desk
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'text-[#1A1918]'
                    : 'text-[#524E48] hover:text-[#1A1918]'
                }`}
                aria-current={isActive ? 'page' : undefined}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 right-0 -bottom-[21px] h-[2px] bg-[#1D3E6E]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary CTA + mobile menu toggle */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onPrimaryAction}
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-xs font-medium text-white bg-[#1D3E6E] hover:bg-[#152E52] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[36px]"
          >
            Crawl News
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-md text-[#1A1918] hover:bg-[#F2EEE7] transition-colors cursor-pointer"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-[#E4DED4] bg-[#FAF8F4] px-5 py-3 flex flex-col gap-1"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`w-full text-left px-3 py-2.5 text-sm font-medium rounded-md transition-colors cursor-pointer min-h-[44px] ${
                  isActive
                    ? 'bg-[#F2EEE7] text-[#1D3E6E]'
                    : 'text-[#524E48] hover:bg-[#F2EEE7] hover:text-[#1A1918]'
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
            className="mt-2 w-full px-4 py-2.5 text-sm font-medium text-white bg-[#1D3E6E] hover:bg-[#152E52] rounded-md transition-colors cursor-pointer min-h-[44px]"
          >
            Crawl News
          </button>
        </nav>
      )}
    </header>
  );
}
