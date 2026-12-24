import React, { useMemo, useState } from 'react';
import { Compass, Menu, TrendingUp, X } from 'lucide-react';
import {
  MENU_SECTIONS,
  TRENDING_TOPICS,
  type MenuSectionId,
  type TrendingTopic,
} from '../utils/navigation';

export type ActiveTab = 'desk' | 'crawl' | 'archive' | 'sources' | 'admin';

interface TopBarProps {
  activeTab: ActiveTab;
  activeSection: MenuSectionId;
  activeTopicId: string | null;
  onNavigate: (tab: ActiveTab) => void;
  onSelectSection: (sectionId: MenuSectionId) => void;
  onSelectTopic: (topic: TrendingTopic) => void;
  onPrimaryAction: () => void;
}

const TOOL_ITEMS: Array<{ id: ActiveTab; label: string }> = [
  { id: 'crawl', label: 'Crawl' },
  { id: 'archive', label: 'Archive' },
  { id: 'sources', label: 'Sources' },
  { id: 'admin', label: 'Admin' },
];

export function TopBar({
  activeTab,
  activeSection,
  activeTopicId,
  onNavigate,
  onSelectSection,
  onSelectTopic,
  onPrimaryAction,
}: TopBarProps) {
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

  const handleSection = (sectionId: MenuSectionId) => {
    onSelectSection(sectionId);
    setMobileOpen(false);
  };

  const handleTopic = (topic: TrendingTopic) => {
    onSelectTopic(topic);
    setMobileOpen(false);
  };

  return (
    <header className="bg-[#FDFCFA]">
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
              onClick={() => handleSection('front-page')}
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
                <Compass
                  className="w-3.5 h-3.5 text-[#163A63] shrink-0"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span>La Boussole Marocaine</span>
              </span>
            </button>
          </div>

          {/* Right single primary action */}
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

        {/* Desktop Single-Row Navigation: Main Editorial Sections + Quiet Newsroom Tools */}
        <div className="hidden md:flex items-center justify-between gap-6 h-11">
          <nav
            aria-label="Primary sections"
            className="flex items-center gap-5 lg:gap-7 h-full overflow-x-auto no-scrollbar"
          >
            {MENU_SECTIONS.map((section) => {
              const isActive =
                activeTab === 'desk' && !activeTopicId && activeSection === section.id;
              return (
                <button
                  key={section.id}
                  type="button"
                  onClick={() => handleSection(section.id)}
                  className={`relative h-full inline-flex items-center text-[13px] tracking-[0.01em] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'text-[#121212] font-semibold'
                      : 'text-[#3F3B36] hover:text-[#121212] font-medium'
                  }`}
                  aria-current={isActive ? 'page' : undefined}
                >
                  {section.label}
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

          <div className="flex items-center gap-5 h-full shrink-0">
            <span className="h-4 w-px bg-[#D8D2C8]" aria-hidden="true" />
            <nav aria-label="Newsroom tools" className="flex items-center gap-5 h-full">
              {TOOL_ITEMS.map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNav(item.id)}
                    className={`relative h-full inline-flex items-center text-[12px] tracking-[0.02em] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'text-[#163A63] font-semibold'
                        : 'text-[#66635E] hover:text-[#121212] font-medium'
                    }`}
                    aria-current={isActive ? 'page' : undefined}
                  >
                    {item.label}
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="absolute left-0 right-0 bottom-0 h-[2px] bg-[#163A63]"
                      />
                    )}
                  </button>
                );
              })}
            </nav>
          </div>
        </div>

        {/* Mobile Compact Masthead Bar */}
        <div className="md:hidden h-16 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => handleSection('front-page')}
            className="inline-flex items-center gap-2 cursor-pointer min-w-0"
            aria-label="البوصلة المغربية — The Moroccan Compass"
          >
            <Compass
              className="w-4 h-4 text-[#A8442C] shrink-0"
              strokeWidth={1.75}
              aria-hidden="true"
            />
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

      {/* Authentic Moroccan zellige geometric tile frieze under the menu */}
      <div className="zellige-rule" aria-hidden="true" />

      {/* Actual & Trending Topics Ribbon */}
      <div className="bg-[#F9F6F0] border-b border-[#E2DDD5]">
        <div className="max-w-[1280px] mx-auto px-5 md:px-8 h-9 flex items-center gap-3.5 overflow-x-auto no-scrollbar">
          <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-[#A8442C] whitespace-nowrap shrink-0">
            <TrendingUp className="w-3 h-3 shrink-0" aria-hidden="true" />
            Trending
          </span>
          <span className="h-3.5 w-px bg-[#D8D2C8] shrink-0" aria-hidden="true" />
          <nav
            aria-label="Actual and trending news topics"
            className="flex items-center gap-3 shrink-0"
          >
            {TRENDING_TOPICS.map((topic, idx) => {
              const isSelected = activeTab === 'desk' && activeTopicId === topic.id;
              return (
                <React.Fragment key={topic.id}>
                  {idx > 0 && (
                    <span className="text-[#C9C1B4] text-xs select-none" aria-hidden="true">
                      ·
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => handleTopic(topic)}
                    className={`text-[12px] whitespace-nowrap shrink-0 py-0.5 transition-colors cursor-pointer ${
                      isSelected
                        ? 'text-[#163A63] font-semibold border-b border-[#A8442C]'
                        : 'text-[#3A3A3A] hover:text-[#163A63] font-medium'
                    }`}
                    aria-pressed={isSelected}
                  >
                    {topic.label}
                  </button>
                </React.Fragment>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <div className="md:hidden border-b border-[#121212] bg-[#FDFCFA] px-5 py-4 space-y-5">
          <p className="text-[11px] text-[#66635E] border-b border-[#E2DDD5] pb-2">
            The Moroccan Compass · La Boussole Marocaine
          </p>

          <nav aria-label="Mobile main sections" className="space-y-1">
            <p className="px-2 pb-1 text-[10px] font-bold uppercase tracking-[0.12em] text-[#A8442C]">
              Main Sections
            </p>
            {MENU_SECTIONS.map((section) => {
              const isActive =
                activeTab === 'desk' && !activeTopicId && activeSection === section.id;
              return (
                <button
                  key={section.id}
                  type="button"
                  onClick={() => handleSection(section.id)}
                  className={`w-full flex items-center justify-between px-2.5 py-2.5 text-sm transition-colors cursor-pointer min-h-[44px] border-b border-[#F1ECE4] ${
                    isActive
                      ? 'bg-[#F5F2EC] text-[#A8442C] font-semibold'
                      : 'text-[#121212] hover:bg-[#F5F2EC]'
                  }`}
                  aria-current={isActive ? 'page' : undefined}
                >
                  <span>{section.label}</span>
                  <span
                    dir="rtl"
                    lang="ar"
                    className="font-arabic text-[13px] text-[#66635E] font-normal"
                  >
                    {section.arabicLabel}
                  </span>
                </button>
              );
            })}
          </nav>

          <nav aria-label="Mobile trending topics" className="space-y-2">
            <p className="px-2 text-[10px] font-bold uppercase tracking-[0.12em] text-[#163A63]">
              Actual &amp; Trending Topics
            </p>
            <div className="grid grid-cols-2 gap-x-3 gap-y-1 px-2">
              {TRENDING_TOPICS.map((topic) => {
                const isSelected = activeTab === 'desk' && activeTopicId === topic.id;
                return (
                  <button
                    key={topic.id}
                    type="button"
                    onClick={() => handleTopic(topic)}
                    className={`text-left py-2 text-[13px] border-b border-[#E2DDD5] cursor-pointer min-h-[40px] ${
                      isSelected
                        ? 'text-[#A8442C] font-semibold border-[#A8442C]'
                        : 'text-[#3A3A3A] hover:text-[#121212]'
                    }`}
                  >
                    {topic.label}
                  </button>
                );
              })}
            </div>
          </nav>

          <nav aria-label="Mobile newsroom tools" className="space-y-2 pt-1">
            <p className="px-2 text-[10px] font-bold uppercase tracking-[0.12em] text-[#66635E]">
              Newsroom Desk
            </p>
            <div className="grid grid-cols-2 gap-2 px-2">
              {TOOL_ITEMS.map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNav(item.id)}
                    className={`px-3 py-2 text-xs font-medium text-left border border-[#E2DDD5] cursor-pointer min-h-[40px] ${
                      isActive
                        ? 'bg-[#163A63] text-white border-[#163A63]'
                        : 'text-[#3A3A3A] bg-white hover:bg-[#F5F2EC]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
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
        </div>
      )}
    </header>
  );
}
