import React, { useState } from 'react';
import {
  Search, Bookmark, Menu, X, Moon, Sun, Camera, Sparkles, Info, ChevronDown, BrainCircuit, Compass, FlaskConical, Layers, Award
} from 'lucide-react';
import type { UserAccount, UserPlan } from '../types.ts';
import { useLanguage } from '../i18n/LanguageContext.tsx';

interface NavbarProps {
  onNavigate: (sectionId: string) => void;
  onOpenSearch: () => void;
  onOpenCameraSolver: () => void;
  onOpenOwlQuiz: () => void;
  onOpenJuryDemo?: () => void;
  bookmarksCount: number;
  onOpenBookmarks: () => void;
  onOpenAbout: () => void;
  isDarkMode: boolean;
  onToggleTheme: () => void;
  onOpenPricing: () => void;
  userPlan: UserPlan;
  requestsRemaining: number;
  maxRequests: number;
  currentUser: UserAccount | null;
  onOpenAuth: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  onNavigate,
  onOpenSearch,
  onOpenCameraSolver,
  onOpenOwlQuiz,
  onOpenJuryDemo,
  bookmarksCount,
  onOpenBookmarks,
  onOpenAbout,
  isDarkMode,
  onToggleTheme,
  currentUser,
  onOpenAuth,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);
  const { lang, setLang, t } = useLanguage();
  const isMn = lang === 'mn';

  // Strict 5-link single-line top bar navigation
  const navLinks = [
    { id: 'discoveries', label: t.navDiscoveries },
    { id: 'subjects', label: t.navSubjects },
    { id: 'ai-teacher', label: t.navAiTeacher },
    { id: 'shiva-lab', label: 'SHIVA 3D' },
    { id: 'generator', label: t.navGenerator },
  ];

  const handleLinkClick = (id: string) => {
    onNavigate(id);
    setMobileMenuOpen(false);
    setToolsOpen(false);
  };

  return (
    <header className="sticky top-0 z-50 border-b border-[#E2E8F0] dark:border-[#262A33] bg-[#FFFFFF]/92 dark:bg-[#0B0C0E]/92 backdrop-blur-md transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text-element Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleLinkClick('hero')}
          className="font-serif text-xl font-bold tracking-tight text-[#0F172A] dark:text-[#F4F1EA] hover:text-[#1D4ED8] dark:hover:text-[#3B82F6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Bilimora
        </button>

        {/* Zone 2: 5 concise single-line text links */}
        <nav className="hidden lg:flex items-center gap-7">
          {navLinks.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleLinkClick(item.id)}
              className="relative py-1 text-sm font-medium text-[#475569] dark:text-[#B8B3A8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] whitespace-nowrap shrink-0 transition-colors cursor-pointer after:absolute after:inset-x-0 after:bottom-0 after:h-px after:bg-[#1D4ED8] dark:after:bg-[#3B82F6] after:scale-x-0 hover:after:scale-x-100 after:transition-transform after:origin-left"
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Zone 3: Compact Utility + 1 Primary CTA */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenSearch}
            className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-[#475569] dark:text-[#B8B3A8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] hover:border-[#0F172A]/40 dark:hover:border-[#F4F1EA]/40 text-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
            title={t.navSearch}
          >
            <Search className="w-3.5 h-3.5" />
            <span className="hidden md:inline font-mono text-[11px]">⌘K</span>
          </button>

          <div className="relative hidden sm:block shrink-0">
            <button
              type="button"
              onClick={() => setToolsOpen((prev) => !prev)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-xs font-medium text-[#475569] dark:text-[#B8B3A8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>{isMn ? 'Хэрэгсэл' : 'Инструменты'}</span>
              {bookmarksCount > 0 && (
                <span className="font-mono text-[11px] text-[#1D4ED8] dark:text-[#3B82F6] font-semibold tabular-nums">
                  · {bookmarksCount}
                </span>
              )}
              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${toolsOpen ? 'rotate-180' : ''}`} />
            </button>

            {toolsOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setToolsOpen(false)}
                />
                <div className="absolute right-0 mt-2 w-64 rounded-xl bg-white dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#262A33] shadow-xl p-1.5 z-50 animate-fadeIn">
                  <div className="px-3 py-1 text-[11px] font-mono text-[#64748B] dark:text-[#848077]">
                    {isMn ? 'Шуурхай хэрэгсэл' : 'Быстрые инструменты'}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onOpenCameraSolver();
                      setToolsOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[#0F172A] dark:text-[#F4F1EA] hover:bg-[#F8FAFC] dark:hover:bg-[#1A1D23] transition-colors cursor-pointer text-left"
                  >
                    <Camera className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#3B82F6] shrink-0" />
                    <span>{t.navCamera}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onOpenOwlQuiz();
                      setToolsOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[#0F172A] dark:text-[#F4F1EA] hover:bg-[#F8FAFC] dark:hover:bg-[#1A1D23] transition-colors cursor-pointer text-left"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#3B82F6] shrink-0" />
                    <span>{t.navQuiz}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onOpenBookmarks();
                      setToolsOpen(false);
                    }}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium text-[#0F172A] dark:text-[#F4F1EA] hover:bg-[#F8FAFC] dark:hover:bg-[#1A1D23] transition-colors cursor-pointer text-left"
                  >
                    <span className="flex items-center gap-2.5">
                      <Bookmark className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#3B82F6] shrink-0" />
                      <span>{t.navBookmarks}</span>
                    </span>
                    <span className="font-mono text-[11px] text-[#64748B] dark:text-[#848077] tabular-nums">
                      {bookmarksCount}
                    </span>
                  </button>

                  <div className="my-1.5 border-t border-[#E2E8F0] dark:border-[#262A33]" />
                  <div className="px-3 py-1 text-[11px] font-mono text-[#64748B] dark:text-[#848077]">
                    {isMn ? 'Модулиуд' : 'Модули платформы'}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleLinkClick('agents-catalog')}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[#0F172A] dark:text-[#F4F1EA] hover:bg-[#F8FAFC] dark:hover:bg-[#1A1D23] transition-colors cursor-pointer text-left"
                  >
                    <Layers className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#3B82F6] shrink-0" />
                    <span>{isMn ? 'Агентуудын сан (101)' : 'Каталог агентов (101)'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLinkClick('cognitive-engine')}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[#0F172A] dark:text-[#F4F1EA] hover:bg-[#F8FAFC] dark:hover:bg-[#1A1D23] transition-colors cursor-pointer text-left"
                  >
                    <BrainCircuit className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#3B82F6] shrink-0" />
                    <span>{isMn ? 'Танин мэдэхүйн зураг' : 'Когнитив-профиль'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLinkClick('knowledge-graph')}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[#0F172A] dark:text-[#F4F1EA] hover:bg-[#F8FAFC] dark:hover:bg-[#1A1D23] transition-colors cursor-pointer text-left"
                  >
                    <Compass className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#3B82F6] shrink-0" />
                    <span>{isMn ? 'Мэдлэгийн граф' : 'Граф знаний'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLinkClick('simulation-labs')}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[#0F172A] dark:text-[#F4F1EA] hover:bg-[#F8FAFC] dark:hover:bg-[#1A1D23] transition-colors cursor-pointer text-left"
                  >
                    <FlaskConical className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#3B82F6] shrink-0" />
                    <span>{isMn ? 'Симуляц лаборатори' : 'Симуляторы (Labs)'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLinkClick('research-lab')}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[#0F172A] dark:text-[#F4F1EA] hover:bg-[#F8FAFC] dark:hover:bg-[#1A1D23] transition-colors cursor-pointer text-left"
                  >
                    <FlaskConical className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#3B82F6] shrink-0" />
                    <span>{isMn ? 'Судалгааны лаборатори' : 'Научная лаборатория'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLinkClick('agi-architecture')}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[#0F172A] dark:text-[#F4F1EA] hover:bg-[#F8FAFC] dark:hover:bg-[#1A1D23] transition-colors cursor-pointer text-left"
                  >
                    <Layers className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#3B82F6] shrink-0" />
                    <span>{isMn ? 'BILIMORA AGI Архитектур' : 'Архитектура BILIMORA AGI'}</span>
                  </button>
                  {onOpenJuryDemo && (
                    <button
                      type="button"
                      onClick={() => {
                        onOpenJuryDemo();
                        setToolsOpen(false);
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA] hover:bg-[#F8FAFC] dark:hover:bg-[#1A1D23] transition-colors cursor-pointer text-left"
                    >
                      <Award className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#3B82F6] shrink-0" />
                      <span>{isMn ? 'Шүүгчдийн демо (4 үе шат)' : 'Демо для жюри (4 акта)'}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      onOpenAbout();
                      setToolsOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[#0F172A] dark:text-[#F4F1EA] hover:bg-[#F8FAFC] dark:hover:bg-[#1A1D23] transition-colors cursor-pointer text-left"
                  >
                    <Info className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#3B82F6] shrink-0" />
                    <span>{t.navAbout}</span>
                  </button>

                  <div className="my-1.5 border-t border-[#E2E8F0] dark:border-[#262A33]" />

                  <div className="flex items-center justify-between px-3 py-1.5">
                    <span className="text-[11px] text-[#64748B] dark:text-[#848077]">
                      {isMn ? 'Хэл' : 'Язык'}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setLang('ru')}
                        className={`px-2 py-0.5 rounded text-[11px] font-mono font-semibold cursor-pointer ${
                          lang === 'ru'
                            ? 'bg-[#0F172A] dark:bg-[#F4F1EA] text-[#FFFFFF] dark:text-[#0B0C0E]'
                            : 'text-[#475569] dark:text-[#B8B3A8]'
                        }`}
                      >
                        RU
                      </button>
                      <button
                        type="button"
                        onClick={() => setLang('mn')}
                        className={`px-2 py-0.5 rounded text-[11px] font-mono font-semibold cursor-pointer ${
                          lang === 'mn'
                            ? 'bg-[#0F172A] dark:bg-[#F4F1EA] text-[#FFFFFF] dark:text-[#0B0C0E]'
                            : 'text-[#475569] dark:text-[#B8B3A8]'
                        }`}
                      >
                        MN
                      </button>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            className="p-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-[#475569] dark:text-[#B8B3A8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] transition-colors cursor-pointer shrink-0"
            title={isDarkMode ? 'Светлая тема' : 'Тёмная тема'}
            aria-label="Toggle theme"
          >
            {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onOpenAuth}
            className="px-4 py-2 rounded-lg bg-[#1D4ED8] dark:bg-[#3B82F6] hover:bg-[#1E40AF] dark:hover:bg-[#2563EB] text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            {currentUser
              ? (currentUser.name || currentUser.email || 'Профиль').trim().split(/\s+/)[0]
              : t.navLogin}
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-[#475569] dark:text-[#B8B3A8] cursor-pointer shrink-0"
            aria-label="Menu"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-[#E2E8F0] dark:border-[#262A33] bg-[#FFFFFF] dark:bg-[#0B0C0E] px-4 py-4 space-y-2 animate-fadeIn">
          {navLinks.map((item) => (
            <button
              key={item.id}
              onClick={() => handleLinkClick(item.id)}
              className="w-full text-left px-3 py-2 rounded-lg text-sm font-medium text-[#0F172A] dark:text-[#F4F1EA] hover:bg-[#F8FAFC] dark:hover:bg-[#1A1D23] cursor-pointer"
            >
              {item.label}
            </button>
          ))}

          <div className="pt-2 border-t border-[#E2E8F0] dark:border-[#262A33] grid grid-cols-2 gap-2">
            <button
              onClick={() => {
                onOpenCameraSolver();
                setMobileMenuOpen(false);
              }}
              className="px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-xs font-medium flex items-center gap-2"
            >
              <Camera className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#3B82F6]" />
              <span>{t.navCamera}</span>
            </button>
            <button
              onClick={() => {
                onOpenOwlQuiz();
                setMobileMenuOpen(false);
              }}
              className="px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-xs font-medium flex items-center gap-2"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#3B82F6]" />
              <span>{t.navQuiz}</span>
            </button>
            <button
              onClick={() => {
                onOpenBookmarks();
                setMobileMenuOpen(false);
              }}
              className="px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-xs font-medium flex items-center gap-2"
            >
              <Bookmark className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#3B82F6]" />
              <span>{t.navBookmarks} ({bookmarksCount})</span>
            </button>
            <button
              onClick={() => handleLinkClick('agents-catalog')}
              className="px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-xs font-medium flex items-center gap-2"
            >
              <Layers className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#3B82F6]" />
              <span>{isMn ? 'Агентууд (101)' : 'Агенты (101)'}</span>
            </button>
            <button
              onClick={() => handleLinkClick('cognitive-engine')}
              className="px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-xs font-medium flex items-center gap-2"
            >
              <BrainCircuit className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#3B82F6]" />
              <span>{isMn ? 'Танин мэдэхүй' : 'Когнитив-профиль'}</span>
            </button>
            <button
              onClick={() => handleLinkClick('knowledge-graph')}
              className="px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-xs font-medium flex items-center gap-2"
            >
              <Compass className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#3B82F6]" />
              <span>{isMn ? 'Мэдлэгийн граф' : 'Граф знаний'}</span>
            </button>
            <button
              onClick={() => handleLinkClick('simulation-labs')}
              className="px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-xs font-medium flex items-center gap-2"
            >
              <FlaskConical className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#3B82F6]" />
              <span>{isMn ? 'Симуляц' : 'Симуляторы'}</span>
            </button>
            <button
              onClick={() => handleLinkClick('agi-architecture')}
              className="px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-xs font-medium flex items-center gap-2"
            >
              <Layers className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#3B82F6]" />
              <span>BILIMORA AGI</span>
            </button>
            <button
              onClick={() => {
                onOpenAbout();
                setMobileMenuOpen(false);
              }}
              className="px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-xs font-medium flex items-center gap-2"
            >
              <Info className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#3B82F6]" />
              <span>{t.navAbout}</span>
            </button>
            {onOpenJuryDemo && (
              <button
                onClick={() => {
                  onOpenJuryDemo();
                  setMobileMenuOpen(false);
                }}
                className="col-span-2 px-3 py-2 rounded-lg border border-[#1D4ED8]/30 dark:border-[#3B82F6]/30 bg-[#1D4ED8]/5 dark:bg-[#3B82F6]/10 text-[#1D4ED8] dark:text-[#60A5FA] text-xs font-semibold flex items-center justify-center gap-2"
              >
                <Award className="w-3.5 h-3.5" />
                <span>{isMn ? 'Шүүгчдийн танилцуулга' : 'Демо для жюри («Шаг в будущее»)'}</span>
              </button>
            )}
          </div>

          <div className="pt-2 flex items-center justify-between text-xs text-[#64748B] dark:text-[#848077]">
            <span>{isMn ? 'Хэл / Язык' : 'Язык / Хэл'}</span>
            <div className="flex gap-1.5">
              <button
                onClick={() => setLang('ru')}
                className={`px-2.5 py-1 rounded font-mono font-semibold ${
                  lang === 'ru'
                    ? 'bg-[#0F172A] dark:bg-[#F4F1EA] text-white dark:text-[#0B0C0E]'
                    : 'border border-[#E2E8F0] dark:border-[#262A33]'
                }`}
              >
                RU
              </button>
              <button
                onClick={() => setLang('mn')}
                className={`px-2.5 py-1 rounded font-mono font-semibold ${
                  lang === 'mn'
                    ? 'bg-[#0F172A] dark:bg-[#F4F1EA] text-white dark:text-[#0B0C0E]'
                    : 'border border-[#E2E8F0] dark:border-[#262A33]'
                }`}
              >
                MN
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
