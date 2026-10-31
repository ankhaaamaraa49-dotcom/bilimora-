import React, { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar.tsx';
import { HeroSection } from './components/HeroSection.tsx';
import { CategoriesSection } from './components/CategoriesSection.tsx';
import { SubjectsSection } from './components/SubjectsSection.tsx';
import { AiTeacherSection } from './components/AiTeacherSection.tsx';
import { MaterialGeneratorSection } from './components/MaterialGeneratorSection.tsx';
import { DiscoveriesSection } from './components/DiscoveriesSection.tsx';
import { FeaturesSection } from './components/FeaturesSection.tsx';
import { Footer } from './components/Footer.tsx';
import { DiscoveryDetailModal } from './components/DiscoveryDetailModal.tsx';
import { LessonModal } from './components/LessonModal.tsx';
import { CameraSolverModal } from './components/CameraSolverModal.tsx';
import { SearchModal } from './components/SearchModal.tsx';
import { BookmarksModal } from './components/BookmarksModal.tsx';
import { AboutModal } from './components/AboutModal.tsx';
import { Mascot } from './components/Mascot.tsx';
import { StripeCheckoutModal } from './components/StripeCheckoutModal.tsx';
import { GoogleAuthModal } from './components/GoogleAuthModal.tsx';
import { OwlQuizModal } from './components/OwlQuizModal.tsx';
import { SchoolPresentationsModal } from './components/SchoolPresentationsModal.tsx';
import { ResearchLabSection } from './components/ResearchLabSection.tsx';

import type { Discovery } from './data/discoveries.ts';
import type { Subject, Lesson } from './data/subjects.ts';
import type { UserPlan, UserAccount } from './types.ts';

export default function App() {
  const [selectedDiscovery, setSelectedDiscovery] = useState<Discovery | null>(null);
  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);
  const [selectedLesson, setSelectedLesson] = useState<Lesson | null>(null);
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string | null>(null);

  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isCameraSolverOpen, setIsCameraSolverOpen] = useState(false);
  const [isBookmarksOpen, setIsBookmarksOpen] = useState(false);
  const [isAboutOpen, setIsAboutOpen] = useState(false);
  const [isPricingOpen, setIsPricingOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isOwlQuizOpen, setIsOwlQuizOpen] = useState(false);
  const [isSchoolPresentationsOpen, setIsSchoolPresentationsOpen] = useState(false);

  const [isDarkMode, setIsDarkMode] = useState(true);
  const [aiTeacherPreset, setAiTeacherPreset] = useState<string>('');

  // Current Google Account state
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(() => {
    try {
      const stored = localStorage.getItem('ai_current_user');
      if (stored) return JSON.parse(stored);
      return null;
    } catch {
      return null;
    }
  });

  const handleLogin = (account: UserAccount) => {
    const isAdmin = account.email === 'ankhaaamaraa49@gmail.com' || account.role === 'admin';
    const updatedAccount: UserAccount = {
      ...account,
      role: isAdmin ? 'admin' : 'user',
      plan: isAdmin ? 'admin' : account.plan,
    };
    setCurrentUser(updatedAccount);
    if (isAdmin) {
      setUserPlan('ultra');
    }
    try {
      localStorage.setItem('ai_current_user', JSON.stringify(updatedAccount));
      if (isAdmin) {
        localStorage.setItem('ai_user_plan', 'ultra');
      }
    } catch {}
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setUserPlan('free');
    try {
      localStorage.removeItem('ai_current_user');
      localStorage.setItem('ai_user_plan', 'free');
    } catch {}
    setIsAuthOpen(true);
  };

  const isAdmin = currentUser?.role === 'admin' || currentUser?.email === 'ankhaaamaraa49@gmail.com';

  // User Plan: 'free' (15 req/day), 'pro' (100 req/day for $5), or 'ultra' (1000 req/day for $15)
  const [userPlan, setUserPlan] = useState<UserPlan>(() => {
    if (currentUser?.role === 'admin' || currentUser?.email === 'ankhaaamaraa49@gmail.com') return 'ultra';
    try {
      const stored = localStorage.getItem('ai_user_plan');
      return (stored === 'ultra' || stored === 'pro' || stored === 'free') ? stored : 'free';
    } catch {
      return 'free';
    }
  });

  // Daily request quota tracking
  const [requestsToday, setRequestsToday] = useState<number>(() => {
    try {
      const todayStr = new Date().toISOString().slice(0, 10);
      const savedDate = localStorage.getItem('ai_quota_date');
      if (savedDate !== todayStr) {
        localStorage.setItem('ai_quota_date', todayStr);
        localStorage.setItem('ai_requests_today', '0');
        return 0;
      }
      const storedCount = localStorage.getItem('ai_requests_today');
      return storedCount ? parseInt(storedCount, 10) : 0;
    } catch {
      return 0;
    }
  });

  const maxRequests = isAdmin ? 99999 : (userPlan === 'ultra' ? 1000 : (userPlan === 'pro' ? 100 : 15));
  const requestsRemaining = isAdmin ? 99999 : Math.max(0, maxRequests - requestsToday);

  const consumeRequest = (): boolean => {
    if (!currentUser) {
      setIsAuthOpen(true);
      return false;
    }
    if (isAdmin) return true;
    if (requestsRemaining <= 0) {
      setIsPricingOpen(true);
      return false;
    }
    setRequestsToday((prev) => {
      const next = prev + 1;
      try {
        localStorage.setItem('ai_requests_today', next.toString());
        localStorage.setItem('ai_quota_date', new Date().toISOString().slice(0, 10));
      } catch {}
      return next;
    });
    return true;
  };

  const handleUpgradeToPlan = (plan: UserPlan) => {
    setUserPlan(plan);
    if (currentUser) {
      const updated = { ...currentUser, plan: plan as any };
      setCurrentUser(updated);
      try {
        localStorage.setItem('ai_current_user', JSON.stringify(updated));
      } catch {}
    }
    try {
      localStorage.setItem('ai_user_plan', plan);
    } catch {}
  };

  // Persistent bookmarks
  const [savedDiscoveryIds, setSavedDiscoveryIds] = useState<string[]>(() => {
    try {
      const stored = localStorage.getItem('saved_discoveries');
      return stored ? JSON.parse(stored) : ['phys-relativity', 'bio-dna-double-helix'];
    } catch {
      return ['phys-relativity', 'bio-dna-double-helix'];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('saved_discoveries', JSON.stringify(savedDiscoveryIds));
    } catch {}
  }, [savedDiscoveryIds]);

  const toggleSaveDiscovery = (id: string) => {
    setSavedDiscoveryIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const scrollToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleOpenAiTeacherWithPrompt = (prompt?: string) => {
    if (!currentUser) {
      setIsAuthOpen(true);
      return;
    }
    if (prompt) {
      setAiTeacherPreset(prompt);
    }
    scrollToSection('ai-teacher');
  };

  const handleSelectCategory = (categoryName: string) => {
    setSelectedCategoryFilter(categoryName || null);
    scrollToSection('discoveries');
  };

  const handleOpenLesson = (subject: Subject, lesson?: Lesson) => {
    if (!currentUser) {
      setIsAuthOpen(true);
      return;
    }
    setSelectedSubject(subject);
    setSelectedLesson(lesson || subject.sampleLessons[0] || null);
  };

  const toggleTheme = () => {
    setIsDarkMode((prev) => !prev);
  };

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.setAttribute('data-theme', 'dark');
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.setAttribute('data-theme', 'light');
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  // If user is not logged in, force open Auth modal
  useEffect(() => {
    if (!currentUser) {
      setIsAuthOpen(true);
    }
  }, [currentUser]);

  return (
    <div className={`min-h-screen transition-colors duration-200 font-sans ${
      isDarkMode ? 'bg-slate-950 text-slate-100 selection:bg-indigo-500 selection:text-white' : 'bg-slate-50 text-slate-900 selection:bg-indigo-400 selection:text-white'
    }`}>
      {/* Top Navbar */}
      <Navbar
        onNavigate={scrollToSection}
        onOpenSearch={() => setIsSearchOpen(true)}
        onOpenCameraSolver={() => setIsCameraSolverOpen(true)}
        onOpenOwlQuiz={() => setIsOwlQuizOpen(true)}
        bookmarksCount={savedDiscoveryIds.length}
        onOpenBookmarks={() => setIsBookmarksOpen(true)}
        onOpenAbout={() => setIsAboutOpen(true)}
        onOpenPricing={() => setIsPricingOpen(true)}
        userPlan={isAdmin ? 'ultra' : userPlan}
        requestsRemaining={requestsRemaining}
        maxRequests={maxRequests}
        isDarkMode={isDarkMode}
        onToggleTheme={toggleTheme}
        currentUser={currentUser}
        onOpenAuth={() => setIsAuthOpen(true)}
      />

      {/* Main Content */}
      <main className="flex-1">
        {/* 1. Hero Section */}
        <HeroSection
          onStartLearning={() => scrollToSection('categories')}
          onOpenAiTeacher={handleOpenAiTeacherWithPrompt}
          onSelectCategory={handleSelectCategory}
        />

        {/* 2. Categories Section */}
        <CategoriesSection
          selectedCategory={selectedCategoryFilter}
          onSelectCategory={handleSelectCategory}
        />

        {/* 3. Subjects & Curriculum */}
        <SubjectsSection
          onOpenLesson={handleOpenLesson}
        />

        {/* 4. AI Teacher & 24/7 Assistant */}
        <AiTeacherSection
          initialPrompt={aiTeacherPreset}
          userPlan={isAdmin ? 'ultra' : userPlan}
          requestsRemaining={requestsRemaining}
          maxRequests={maxRequests}
          onConsumeRequest={consumeRequest}
          onOpenPricing={() => setIsPricingOpen(true)}
        />

        {/* 4.5. Research Laboratory for Scientific Competitions */}
        <ResearchLabSection
          currentUser={currentUser}
          onOpenAiTeacher={handleOpenAiTeacherWithPrompt}
        />

        {/* 5. Generator of Study Materials */}
        <MaterialGeneratorSection
          onOpenSchoolPresentations={() => setIsSchoolPresentationsOpen(true)}
          userPlan={isAdmin ? 'ultra' : userPlan}
          requestsRemaining={requestsRemaining}
          maxRequests={maxRequests}
          onConsumeRequest={consumeRequest}
          onOpenPricing={() => setIsPricingOpen(true)}
        />

        {/* 6. Discoveries Collection */}
        <DiscoveriesSection
          onSelectDiscovery={(d) => setSelectedDiscovery(d)}
          savedDiscoveryIds={savedDiscoveryIds}
          onToggleSave={toggleSaveDiscovery}
          selectedCategoryFilter={selectedCategoryFilter}
          onClearCategoryFilter={() => setSelectedCategoryFilter(null)}
        />

        {/* 7. Platform Features */}
        <FeaturesSection />
      </main>

      {/* Footer */}
      <Footer />

      {/* Interactive Mascot Floating Assistant (Архи) with Quiz launcher */}
      <Mascot
        userPlan={isAdmin ? 'ultra' : userPlan}
        requestsLeft={requestsRemaining}
        maxRequests={maxRequests}
        onAskMascot={handleOpenAiTeacherWithPrompt}
        onOpenPricing={() => setIsPricingOpen(true)}
        onOpenQuiz={() => setIsOwlQuizOpen(true)}
      />

      {/* Modals */}
      <DiscoveryDetailModal
        discovery={selectedDiscovery}
        onClose={() => setSelectedDiscovery(null)}
        isSaved={selectedDiscovery ? savedDiscoveryIds.includes(selectedDiscovery.id) : false}
        onToggleSave={toggleSaveDiscovery}
        onAskAi={(topic) => handleOpenAiTeacherWithPrompt(`Расскажи подробнее про открытие: «${topic}»`)}
      />

      <LessonModal
        subject={selectedSubject}
        lesson={selectedLesson}
        onClose={() => {
          setSelectedSubject(null);
          setSelectedLesson(null);
        }}
        onAskAi={(query) => handleOpenAiTeacherWithPrompt(query)}
      />

      <CameraSolverModal
        isOpen={isCameraSolverOpen}
        onClose={() => setIsCameraSolverOpen(false)}
        onAskAiTutor={handleOpenAiTeacherWithPrompt}
      />

      <SearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        onSelectDiscovery={(d) => setSelectedDiscovery(d)}
        onSelectSubject={(s) => handleOpenLesson(s)}
      />

      <BookmarksModal
        isOpen={isBookmarksOpen}
        onClose={() => setIsBookmarksOpen(false)}
        savedIds={savedDiscoveryIds}
        onSelectDiscovery={(d) => setSelectedDiscovery(d)}
        onToggleSave={toggleSaveDiscovery}
      />

      <AboutModal
        isOpen={isAboutOpen}
        onClose={() => setIsAboutOpen(false)}
        onOpenPricing={() => setIsPricingOpen(true)}
      />

      {/* Google Auth Modal */}
      <GoogleAuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        currentUser={currentUser}
        onLogin={handleLogin}
        onLogout={handleLogout}
      />

      {/* Stripe Payment & Pro / Ultra Upgrade Modal */}
      <StripeCheckoutModal
        isOpen={isPricingOpen}
        onClose={() => setIsPricingOpen(false)}
        currentPlan={userPlan}
        onUpgradeToPlan={handleUpgradeToPlan}
      />

      {/* Owl Quiz Mini-Game Modal */}
      <OwlQuizModal
        isOpen={isOwlQuizOpen}
        onClose={() => setIsOwlQuizOpen(false)}
      />

      {/* School Presentations Modal */}
      <SchoolPresentationsModal
        isOpen={isSchoolPresentationsOpen}
        onClose={() => setIsSchoolPresentationsOpen(false)}
        onSelectTopic={(topicItem) => {
          // Scroll to generator and set topic
          const el = document.getElementById('generator');
          if (el) el.scrollIntoView({ behavior: 'smooth' });
          // We can dispatch or set a custom event or let MaterialGeneratorSection handle topic input
          const inputEl = document.querySelector('input[type="text"]') as HTMLInputElement;
          if (inputEl) {
            inputEl.value = topicItem.prompt;
            inputEl.dispatchEvent(new Event('input', { bubbles: true }));
          }
        }}
      />
    </div>
  );
}
