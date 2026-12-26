import React, { useState } from 'react';
import {
  Search, Bookmark, Menu, X, Moon, Sun, Camera, HelpCircle, Info, ChevronDown, BrainCircuit, Compass, FlaskConical, Layers, Award, PenLine, Map as MapIcon, BookCheck, Crown, GraduationCap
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
  const { lang, setLang, t, tr } = useLanguage();
  const pick = tr;

  // Strict 5-link single-line top bar navigation
  const navLinks = [
    { id: 'discoveries', label: t.navDiscoveries },
    { id: 'subjects', label: t.navSubjects },
    { id: 'ai-teacher', label: t.navAiTeacher },
    { id: 'lab-3d', label: tr('Лаборатория', 'Лаборатори', 'Labs') },
    { id: 'generator', label: tr('Презентации', 'Илтгэлүүд', 'Slides') },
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
              <span>{pick('Инструменты', 'Хэрэгсэл', 'Tools')}</span>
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
                    {pick('Быстрые инструменты', 'Шуурхай хэрэгсэл', 'Quick tools')}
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
                    onClick={() => handleLinkClick('oge-math')}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:bg-[#F8FAFC] dark:hover:bg-[#1A1D23] transition-colors cursor-pointer text-left"
                  >
                    <BookCheck className="w-3.5 h-3.5 shrink-0" />
                    <span>{tr('ОГЭ Матан на «5» (№1–25)', 'ОГЭ Математик «5»', 'OGE Math · Grade 5')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLinkClick('exam-prep')}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[#0F172A] dark:text-[#F4F1EA] hover:bg-[#F8FAFC] dark:hover:bg-[#1A1D23] transition-colors cursor-pointer text-left"
                  >
                    <BookCheck className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#3B82F6] shrink-0" />
                    <span>{tr('ОГЭ / ЕГЭ · ФИПИ', 'ОГЭ / ЕГЭ · ФИПИ', 'OGE / EGE · FIPI')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLinkClick('harvard-prep')}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-[#A51C30] dark:text-[#F06478] hover:bg-[#F8FAFC] dark:hover:bg-[#1A1D23] transition-colors cursor-pointer text-left"
                  >
                    <GraduationCap className="w-3.5 h-3.5 shrink-0" />
                    <span>{tr('Гарвард (SAT / ACT / AP)', 'Харвард (SAT / ACT / AP)', 'Harvard (SAT / ACT / AP)')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLinkClick('chess')}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[#0F172A] dark:text-[#F4F1EA] hover:bg-[#F8FAFC] dark:hover:bg-[#1A1D23] transition-colors cursor-pointer text-left"
                  >
                    <Crown className="w-3.5 h-3.5 text-[#81B64C] shrink-0" />
                    <span>{tr('Шахматы и дебюты', 'Шатар ба гараа', 'Chess & Openings')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLinkClick('whiteboard')}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[#0F172A] dark:text-[#F4F1EA] hover:bg-[#F8FAFC] dark:hover:bg-[#1A1D23] transition-colors cursor-pointer text-left"
                  >
                    <PenLine className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#3B82F6] shrink-0" />
                    <span>{tr('Интерактивная доска', 'Интерактив самбар', 'Whiteboard')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLinkClick('world-map')}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[#0F172A] dark:text-[#F4F1EA] hover:bg-[#F8FAFC] dark:hover:bg-[#1A1D23] transition-colors cursor-pointer text-left"
                  >
                    <MapIcon className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#3B82F6] shrink-0" />
                    <span>{tr('Карта мира', 'Дэлхийн газрын зураг', 'World map')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onOpenOwlQuiz();
                      setToolsOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[#0F172A] dark:text-[#F4F1EA] hover:bg-[#F8FAFC] dark:hover:bg-[#1A1D23] transition-colors cursor-pointer text-left"
                  >
                    <HelpCircle className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#3B82F6] shrink-0" />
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
                    {tr('Модули платформы', 'Модулиуд', 'Platform modules')}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleLinkClick('agents-catalog')}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[#0F172A] dark:text-[#F4F1EA] hover:bg-[#F8FAFC] dark:hover:bg-[#1A1D23] transition-colors cursor-pointer text-left"
                  >
                    <Layers className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#3B82F6] shrink-0" />
                    <span>{tr('Помощники по предметам', 'Сэдвийн туслахууд', 'Subject tutors')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLinkClick('cognitive-engine')}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[#0F172A] dark:text-[#F4F1EA] hover:bg-[#F8FAFC] dark:hover:bg-[#1A1D23] transition-colors cursor-pointer text-left"
                  >
                    <BrainCircuit className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#3B82F6] shrink-0" />
                    <span>{tr('Прогресс обучения', 'Суралцах явц', 'Learning progress')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLinkClick('knowledge-graph')}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[#0F172A] dark:text-[#F4F1EA] hover:bg-[#F8FAFC] dark:hover:bg-[#1A1D23] transition-colors cursor-pointer text-left"
                  >
                    <Compass className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#3B82F6] shrink-0" />
                    <span>{tr('Связи между темами', 'Сэдвүүдийн холбоо', 'Topic map')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLinkClick('simulation-labs')}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[#0F172A] dark:text-[#F4F1EA] hover:bg-[#F8FAFC] dark:hover:bg-[#1A1D23] transition-colors cursor-pointer text-left"
                  >
                    <FlaskConical className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#3B82F6] shrink-0" />
                    <span>{tr('Симуляторы', 'Симуляц лаборатори', 'Simulators')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLinkClick('research-lab')}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[#0F172A] dark:text-[#F4F1EA] hover:bg-[#F8FAFC] dark:hover:bg-[#1A1D23] transition-colors cursor-pointer text-left"
                  >
                    <FlaskConical className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#3B82F6] shrink-0" />
                    <span>{tr('Исследования', 'Судалгааны лаборатори', 'Research lab')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLinkClick('innovation-hub')}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[#0F172A] dark:text-[#F4F1EA] hover:bg-[#F8FAFC] dark:hover:bg-[#1A1D23] transition-colors cursor-pointer text-left"
                  >
                    <Layers className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#3B82F6] shrink-0" />
                    <span>{tr('Практические тренажёры', 'Дадлагын модулиуд', 'Practice modules')}</span>
                  </button>
                  {onOpenJuryDemo && (
                    <button
                      type="button"
                      onClick={() => {
                        onOpenJuryDemo();
                        setToolsOpen(false);
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:bg-[#F8FAFC] dark:hover:bg-[#1A1D23] transition-colors cursor-pointer text-left"
                    >
                      <Award className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#3B82F6] shrink-0" />
                      <span>{tr('Короткий тур по сайту', 'Платформын тойм', 'Guided tour')}</span>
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
                      {pick('Язык', 'Хэл', 'Language')}
                    </span>
                    <div className="flex items-center gap-1">
                      {(['ru', 'mn', 'en'] as const).map((code) => (
                        <button
                          key={code}
                          type="button"
                          onClick={() => setLang(code)}
                          className={`px-2 py-0.5 rounded text-[11px] font-mono font-semibold uppercase cursor-pointer ${
                            lang === code
                              ? 'bg-[#0F172A] dark:bg-[#F4F1EA] text-[#FFFFFF] dark:text-[#0B0C0E]'
                              : 'text-[#475569] dark:text-[#B8B3A8]'
                          }`}
                        >
                          {code}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Direct visible RU / MN / EN switcher */}
          <div
            className="hidden md:flex items-center p-0.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#121418] shrink-0"
            role="group"
            aria-label={pick('Выбор языка', 'Хэл сонгох', 'Language selector')}
          >
            {(['ru', 'mn', 'en'] as const).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setLang(code)}
                className={`px-1.5 py-1 rounded text-[10px] font-mono font-bold uppercase transition-colors cursor-pointer ${
                  lang === code
                    ? 'bg-[#0F172A] dark:bg-[#F4F1EA] text-white dark:text-[#0B0C0E]'
                    : 'text-[#64748B] dark:text-[#9CA3AF] hover:text-[#0F172A] dark:hover:text-[#F4F1EA]'
                }`}
                title={code === 'ru' ? 'Русский' : code === 'mn' ? 'Монгол' : 'English'}
              >
                {code}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            className="p-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-[#475569] dark:text-[#B8B3A8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] transition-colors cursor-pointer shrink-0"
            title={isDarkMode ? pick('Светлая тема', 'Цайвар горим', 'Light theme') : pick('Тёмная тема', 'Харанхуй горим', 'Dark theme')}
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
              ? (currentUser.nickname ? `@${currentUser.nickname}` : (currentUser.name || currentUser.email || pick('Профиль', 'Профайл', 'Profile')).trim().split(/\s+/)[0])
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
              onClick={() => handleLinkClick('oge-math')}
              className="px-3 py-2 rounded-lg border border-emerald-300 dark:border-emerald-800 text-xs font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-2"
            >
              <BookCheck className="w-3.5 h-3.5" />
              <span>{tr('ОГЭ Матан «5»', 'ОГЭ Математик', 'OGE Math 5')}</span>
            </button>
            <button
              onClick={() => handleLinkClick('exam-prep')}
              className="px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-xs font-medium flex items-center gap-2"
            >
              <BookCheck className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#3B82F6]" />
              <span>{tr('ОГЭ / ЕГЭ', 'ОГЭ / ЕГЭ', 'OGE / EGE')}</span>
            </button>
            <button
              onClick={() => handleLinkClick('harvard-prep')}
              className="px-3 py-2 rounded-lg border border-[#A51C30]/40 text-xs font-semibold text-[#A51C30] dark:text-[#F06478] flex items-center gap-2"
            >
              <GraduationCap className="w-3.5 h-3.5" />
              <span>{tr('Гарвард / SAT', 'Харвард / SAT', 'Harvard / SAT')}</span>
            </button>
            <button
              onClick={() => handleLinkClick('chess')}
              className="px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-xs font-medium flex items-center gap-2"
            >
              <Crown className="w-3.5 h-3.5 text-[#81B64C]" />
              <span>{tr('Шахматы', 'Шатар', 'Chess')}</span>
            </button>
            <button
              onClick={() => handleLinkClick('whiteboard')}
              className="px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-xs font-medium flex items-center gap-2"
            >
              <PenLine className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#3B82F6]" />
              <span>{tr('Доска', 'Самбар', 'Whiteboard')}</span>
            </button>
            <button
              onClick={() => {
                onOpenOwlQuiz();
                setMobileMenuOpen(false);
              }}
              className="px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-xs font-medium flex items-center gap-2"
            >
              <HelpCircle className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#3B82F6]" />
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
              <span>{tr('Помощники', 'Туслахууд', 'Tutors')}</span>
            </button>
            <button
              onClick={() => handleLinkClick('cognitive-engine')}
              className="px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-xs font-medium flex items-center gap-2"
            >
              <BrainCircuit className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#3B82F6]" />
              <span>{tr('Прогресс', 'Явц', 'Progress')}</span>
            </button>
            <button
              onClick={() => handleLinkClick('knowledge-graph')}
              className="px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-xs font-medium flex items-center gap-2"
            >
              <Compass className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#3B82F6]" />
              <span>{tr('Карта тем', 'Сэдвийн зураг', 'Topic Map')}</span>
            </button>
            <button
              onClick={() => handleLinkClick('simulation-labs')}
              className="px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-xs font-medium flex items-center gap-2"
            >
              <FlaskConical className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#3B82F6]" />
              <span>{tr('Симуляторы', 'Симуляц', 'Simulators')}</span>
            </button>
            <button
              onClick={() => handleLinkClick('research-lab')}
              className="px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-xs font-medium flex items-center gap-2"
            >
              <FlaskConical className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#3B82F6]" />
              <span>{tr('Исследования', 'Судалгаа', 'Research')}</span>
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
                className="col-span-2 px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-[#1D4ED8] dark:text-[#60A5FA] text-xs font-medium flex items-center justify-center gap-2"
              >
                <Award className="w-3.5 h-3.5" />
                <span>{tr('Короткий тур по сайту', 'Платформын тойм', 'Guided tour')}</span>
              </button>
            )}
          </div>

          <div className="pt-2 flex items-center justify-between text-xs text-[#64748B] dark:text-[#848077]">
            <span>{pick('Язык', 'Хэл', 'Language')}</span>
            <div className="flex gap-1.5">
              {(['ru', 'mn', 'en'] as const).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLang(code)}
                  className={`px-2.5 py-1 rounded font-mono font-semibold uppercase ${
                    lang === code
                      ? 'bg-[#0F172A] dark:bg-[#F4F1EA] text-white dark:text-[#0B0C0E]'
                      : 'border border-[#E2E8F0] dark:border-[#262A33]'
                  }`}
                >
                  {code}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
