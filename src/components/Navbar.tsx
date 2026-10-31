import React, { useState } from 'react';
import { Sparkles, BookOpen, Atom, Camera, Search, Bookmark, Menu, X, Cpu, CheckCircle, Info, Moon, Sun, User, Languages, FlaskConical } from 'lucide-react';
import type { UserAccount, UserPlan } from '../types.ts';
import { useLanguage } from '../i18n/LanguageContext.tsx';

interface NavbarProps {
  onNavigate: (sectionId: string) => void;
  onOpenSearch: () => void;
  onOpenCameraSolver: () => void;
  onOpenOwlQuiz: () => void;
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
  bookmarksCount,
  onOpenBookmarks,
  onOpenAbout,
  isDarkMode,
  onToggleTheme,
  onOpenPricing,
  userPlan,
  requestsRemaining,
  maxRequests,
  currentUser,
  onOpenAuth,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { lang, setLang, t } = useLanguage();

  const navLinks = [
    { id: 'discoveries', label: t.navDiscoveries, icon: Atom },
    { id: 'categories', label: t.navCategories, icon: BookOpen },
    { id: 'subjects', label: t.navSubjects, icon: Cpu },
    { id: 'ai-teacher', label: t.navAiTeacher, icon: Sparkles, highlight: true },
    { id: 'research-lab', label: 'Лаборатория', icon: FlaskConical, highlight: false },
    { id: 'generator', label: t.navGenerator, icon: CheckCircle },
    { id: 'features', label: t.navFeatures, icon: BookOpen },
  ];

  const handleLinkClick = (id: string) => {
    onNavigate(id);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-50 backdrop-blur-xl bg-slate-950/85 border-b border-slate-800/80 transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand Logo */}
        <button
          onClick={() => handleLinkClick('hero')}
          className="flex items-center gap-3 text-left focus:outline-none group cursor-pointer"
        >
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 via-violet-600 to-cyan-400 p-0.5 shadow-lg shadow-indigo-500/20 group-hover:shadow-indigo-500/40 transition-shadow">
            <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-indigo-400 group-hover:scale-110 transition-transform" />
            </div>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-base tracking-tight text-white group-hover:text-indigo-300 transition-colors">
                {t.brandTitle}
              </span>
            </div>
            <p className="text-xs text-slate-400 hidden sm:block">{t.brandTagline}</p>
          </div>
        </button>

        {/* Desktop Navigation Links */}
        <nav className="hidden lg:flex items-center gap-1 xl:gap-2">
          {navLinks.map((item) => (
            <button
              key={item.id}
              onClick={() => handleLinkClick(item.id)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                item.highlight
                  ? 'text-indigo-300 bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/30 font-semibold'
                  : 'text-slate-300 hover:text-white hover:bg-slate-900'
              }`}
            >
              {item.label}
            </button>
          ))}
          <button
            onClick={onOpenAbout}
            className="px-3 py-1.5 rounded-lg text-sm font-medium text-slate-300 hover:text-white hover:bg-slate-900 cursor-pointer"
          >
            {t.navAbout}
          </button>
        </nav>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          {/* Language Switcher (RU / MN) */}
          <div className="flex items-center bg-slate-900/90 border border-slate-700/80 rounded-xl p-0.5 shadow-sm">
            <button
              onClick={() => setLang('ru')}
              className={`px-2 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center gap-1 ${
                lang === 'ru'
                  ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Русский язык"
            >
              <span>🇷🇺</span>
              <span className="text-[11px] font-bold">RU</span>
            </button>
            <button
              onClick={() => setLang('mn')}
              className={`px-2 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center gap-1 ${
                lang === 'mn'
                  ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Монгол хэл"
            >
              <span>🇲🇳</span>
              <span className="text-[11px] font-bold">MN</span>
            </button>
          </div>

          {/* Plan Status / Upgrade Button */}
          <button
            onClick={onOpenPricing}
            className={`hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
              userPlan === 'ultra'
                ? 'bg-gradient-to-r from-purple-500/20 via-indigo-500/20 to-purple-500/20 border-purple-500/50 text-purple-200 hover:border-purple-400 shadow-md shadow-purple-950/50'
                : userPlan === 'pro'
                ? 'bg-gradient-to-r from-amber-500/15 to-orange-500/15 border-amber-500/40 text-amber-300 hover:border-amber-500'
                : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-indigo-500/40'
            }`}
            title="Тарифные планы и баланс запросов"
          >
            <span className={`w-2 h-2 rounded-full ${userPlan === 'ultra' ? 'bg-purple-400' : userPlan === 'pro' ? 'bg-amber-400' : 'bg-emerald-400'} animate-pulse`} />
            <span>
              {userPlan === 'ultra' ? '👑 ULTRA' : userPlan === 'pro' ? '⭐ PRO' : 'FREE'}: {requestsRemaining}/{maxRequests}
            </span>
            {userPlan === 'free' && (
              <span className="ml-1 text-[10px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950">
                PRO $5
              </span>
            )}
            {userPlan === 'pro' && (
              <span className="ml-1 text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30">
                +ULTRA
              </span>
            )}
          </button>

          {/* Quick Search */}
          <button
            onClick={onOpenSearch}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white text-xs sm:text-sm border border-slate-800 transition-all cursor-pointer"
            title={t.navSearch}
          >
            <Search className="w-4 h-4 text-slate-400" />
            <span className="hidden md:inline">{t.navSearch}...</span>
            <kbd className="hidden md:inline text-[10px] bg-slate-800 px-1.5 py-0.5 rounded text-slate-400 border border-slate-700">
              ⌘K
            </kbd>
          </button>

          {/* Camera Solver Button */}
          <button
            onClick={onOpenCameraSolver}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 text-xs sm:text-sm font-medium transition-all cursor-pointer"
            title={t.navCamera}
          >
            <Camera className="w-4 h-4 text-cyan-400" />
            <span className="hidden sm:inline">{t.navCamera}</span>
          </button>

          {/* Owl Quiz Mini-Game Button */}
          <button
            onClick={onOpenOwlQuiz}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/40 text-xs sm:text-sm font-bold transition-all cursor-pointer shadow-sm"
            title={t.navQuiz}
          >
            <Sparkles className="w-4 h-4 text-amber-400 animate-pulse" />
            <span className="hidden md:inline">{t.navQuiz}</span>
          </button>

          {/* Bookmarks */}
          <button
            onClick={onOpenBookmarks}
            className="relative p-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-amber-400 border border-slate-800 transition-all cursor-pointer"
            title={t.navBookmarks}
          >
            <Bookmark className="w-4 h-4" />
            {bookmarksCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-amber-500 text-slate-950 rounded-full text-[10px] font-bold flex items-center justify-center">
                {bookmarksCount}
              </span>
            )}
          </button>

          {/* Account Button */}
          <button
            onClick={onOpenAuth}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
              currentUser?.role === 'admin'
                ? 'bg-gradient-to-r from-amber-500/20 to-orange-500/20 border-amber-500/50 text-amber-300'
                : currentUser
                ? 'bg-slate-900 border-indigo-500/40 text-indigo-300'
                : 'bg-indigo-600 hover:bg-indigo-500 border-indigo-500 text-white shadow-lg shadow-indigo-600/30'
            }`}
            title="Account"
          >
            <User className="w-4 h-4 shrink-0" />
            <span className="hidden md:inline truncate max-w-[100px]">
              {currentUser ? currentUser.name : t.navLogin}
            </span>
            {currentUser?.role === 'admin' && (
              <span className="text-[10px] bg-amber-500 text-slate-950 px-1.5 py-0.5 rounded font-black">
                ADMIN
              </span>
            )}
          </button>

          {/* Theme Toggle Button */}
          <button
            onClick={onToggleTheme}
            className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-yellow-400 border border-slate-800 transition-all cursor-pointer"
            title="Theme"
          >
            {isDarkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-300" />}
          </button>

          {/* Mobile menu trigger */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-2 rounded-lg bg-slate-900 text-slate-300 hover:text-white cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-b border-slate-800 bg-slate-950/95 px-4 pt-2 pb-4 space-y-2">
          {/* Mobile Language Selector */}
          <div className="flex items-center justify-between p-2 rounded-xl bg-slate-900 border border-slate-800">
            <span className="text-xs text-slate-400 font-medium flex items-center gap-1.5">
              <Languages className="w-4 h-4 text-indigo-400" />
              Язык / Хэл:
            </span>
            <div className="flex gap-1.5">
              <button
                onClick={() => setLang('ru')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                  lang === 'ru' ? 'bg-indigo-600 text-white' : 'text-slate-400 bg-slate-800'
                }`}
              >
                🇷🇺 Русский
              </button>
              <button
                onClick={() => setLang('mn')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                  lang === 'mn' ? 'bg-indigo-600 text-white' : 'text-slate-400 bg-slate-800'
                }`}
              >
                🇲🇳 Монгол
              </button>
            </div>
          </div>

          {/* Mobile Plan Bar */}
          <button
            onClick={() => {
              onOpenPricing();
              setMobileMenuOpen(false);
            }}
            className={`w-full p-2.5 rounded-xl border flex items-center justify-between text-xs text-left ${
              userPlan === 'ultra'
                ? 'bg-gradient-to-r from-purple-950/80 to-slate-900 border-purple-500/40 text-purple-200'
                : userPlan === 'pro'
                ? 'bg-gradient-to-r from-indigo-950/70 to-slate-900 border-amber-500/40 text-amber-200'
                : 'bg-slate-900 border-slate-800 text-slate-300'
            }`}
          >
            <div className="flex items-center gap-2">
              <span className={`w-2 h-2 rounded-full ${userPlan === 'ultra' ? 'bg-purple-400' : userPlan === 'pro' ? 'bg-amber-400' : 'bg-emerald-400'} animate-pulse`} />
              <span className="font-bold text-white">
                {t.navUpgrade}: {userPlan === 'ultra' ? '👑 ULTRA' : userPlan === 'pro' ? '⭐ PRO' : 'FREE'}
              </span>
            </div>
            <span className="font-extrabold text-amber-400">
              {requestsRemaining}/{maxRequests}
            </span>
          </button>

          {navLinks.map((item) => (
            <button
              key={item.id}
              onClick={() => handleLinkClick(item.id)}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-left font-medium text-slate-200 hover:bg-slate-900 cursor-pointer"
            >
              <item.icon className="w-4 h-4 text-indigo-400" />
              {item.label}
            </button>
          ))}
          <button
            onClick={() => {
              onOpenAbout();
              setMobileMenuOpen(false);
            }}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-left font-medium text-slate-200 hover:bg-slate-900 cursor-pointer"
          >
            <Info className="w-4 h-4 text-cyan-400" />
            {t.navAbout}
          </button>
          <div className="pt-2 border-t border-slate-800 flex gap-2">
            <button
              onClick={() => {
                onOpenCameraSolver();
                setMobileMenuOpen(false);
              }}
              className="flex-1 py-2 rounded-lg bg-cyan-500/20 text-cyan-300 text-sm font-medium flex items-center justify-center gap-2"
            >
              <Camera className="w-4 h-4" /> {t.navCamera}
            </button>
            <button
              onClick={() => {
                onOpenBookmarks();
                setMobileMenuOpen(false);
              }}
              className="flex-1 py-2 rounded-lg bg-amber-500/20 text-amber-300 text-sm font-medium flex items-center justify-center gap-2"
            >
              <Bookmark className="w-4 h-4" /> {t.navBookmarks} ({bookmarksCount})
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
