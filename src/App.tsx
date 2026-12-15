import React, { useState, useEffect, useCallback } from 'react';
import { Navbar } from './components/Navbar.tsx';
import { HeroSection } from './components/HeroSection.tsx';
import { CategoriesSection } from './components/CategoriesSection.tsx';
import { DiscoveriesSection } from './components/DiscoveriesSection.tsx';
import { SubjectsSection } from './components/SubjectsSection.tsx';
import { AiTeacherSection } from './components/AiTeacherSection.tsx';
import { AgentsCatalogSection } from './components/AgentsCatalogSection.tsx';
import { CognitiveEngineSection } from './components/CognitiveEngineSection.tsx';
import { KnowledgeGraphSection } from './components/KnowledgeGraphSection.tsx';
import { SimulationLabsSection, type SimulationLabId } from './components/SimulationLabsSection.tsx';
import { ResearchLabSection } from './components/ResearchLabSection.tsx';
import { MaterialGeneratorSection } from './components/MaterialGeneratorSection.tsx';
import { FeaturesSection } from './components/FeaturesSection.tsx';
import { Footer } from './components/Footer.tsx';

import { DiscoveryDetailModal } from './components/DiscoveryDetailModal.tsx';
import { BookmarksModal } from './components/BookmarksModal.tsx';
import { LessonModal } from './components/LessonModal.tsx';
import { CameraSolverModal } from './components/CameraSolverModal.tsx';
import { SearchModal } from './components/SearchModal.tsx';
import { AboutModal } from './components/AboutModal.tsx';
import { GoogleAuthModal, type AuthModalInitialAction } from './components/GoogleAuthModal.tsx';
import { OwlQuizModal } from './components/OwlQuizModal.tsx';
import { SchoolPresentationsModal } from './components/SchoolPresentationsModal.tsx';

import type { BilimoraAgent, Discovery, Lesson, Subject, TeacherMode, UserAccount, UserPlan } from './types.ts';
import { apiFetch, purgeLegacyAuthStorage } from './services/apiClient.ts';
import { testFirestoreConnection, syncUserAndCognitiveSnapshot } from './services/firebaseDb.ts';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { ShivaWorkspace } from './components/shiva/ShivaWorkspace.tsx';

export default function App() {
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string | null>(null);
  const [selectedDiscovery, setSelectedDiscovery] = useState<Discovery | null>(null);
  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);
  const [selectedLesson, setSelectedLesson] = useState<Lesson | null>(null);

  const [aiPresetPrompt, setAiPresetPrompt] = useState<string | undefined>(undefined);
  const [selectedAgentId, setSelectedAgentId] = useState<string>('auto');
  const [presetTeacherMode, setPresetTeacherMode] = useState<TeacherMode | undefined>(undefined);
  const [presentationPresetTopic, setPresentationPresetTopic] = useState<string | null>(null);
  const [cognitiveRefreshTrigger, setCognitiveRefreshTrigger] = useState<number>(0);
  const [mirrorDraft, setMirrorDraft] = useState<{ problem: string; attempt: string } | null>(null);
  const [activeSimulationLab, setActiveSimulationLab] = useState<SimulationLabId | null>(null);
  const [userInterests, setUserInterests] = useState<string[]>([]);

  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isBookmarksOpen, setIsBookmarksOpen] = useState(false);
  const [isCameraSolverOpen, setIsCameraSolverOpen] = useState(false);
  const [isAboutOpen, setIsAboutOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isOwlQuizOpen, setIsOwlQuizOpen] = useState(false);
  const [isSchoolPresentationsOpen, setIsSchoolPresentationsOpen] = useState(false);

  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('bilimora_theme_v3_white');
      return saved === 'dark';
    } catch {
      return false;
    }
  });

  const [currentUser, setCurrentUser] = useState<UserAccount | null>(() => {
    try {
      const stored = localStorage.getItem('ai_current_user');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });

  const isAdmin = currentUser?.role === 'admin';
  const [userPlan, setUserPlan] = useState<UserPlan>(() =>
    currentUser?.role === 'admin' ? 'ultra' : 'free'
  );
  const [emailDeliveryConfigured, setEmailDeliveryConfigured] = useState<boolean | undefined>(undefined);
  const [initialAuthAction, setInitialAuthAction] = useState<AuthModalInitialAction>(null);

  useEffect(() => {
    try {
      const url = new URL(window.location.href);
      const verifyToken = url.searchParams.get('verifyToken');
      const resetToken = url.searchParams.get('resetToken');
      if (verifyToken) {
        setInitialAuthAction({ type: 'verify', token: verifyToken });
        setIsAuthOpen(true);
        url.searchParams.delete('verifyToken');
        window.history.replaceState({}, '', url.pathname + url.search + url.hash);
      } else if (resetToken) {
        setInitialAuthAction({ type: 'reset', token: resetToken });
        setIsAuthOpen(true);
        url.searchParams.delete('resetToken');
        window.history.replaceState({}, '', url.pathname + url.search + url.hash);
      }
    } catch {
      // Ignore URL parsing issues
    }
  }, []);

  useEffect(() => {
    void testFirestoreConnection();
    purgeLegacyAuthStorage();
    const controller = new AbortController();
    apiFetch<{
      authenticated: boolean;
      user: any;
      quota?: { userPlan?: UserPlan };
      capabilities?: { emailDeliveryConfigured?: boolean };
    }>('/api/auth/session', { signal: controller.signal })
      .then((res) => {
        if (typeof res.capabilities?.emailDeliveryConfigured === 'boolean') {
          setEmailDeliveryConfigured(res.capabilities.emailDeliveryConfigured);
        }
        if (res.authenticated && res.user) {
          const verifiedAccount: UserAccount = {
            email: res.user.email,
            name: res.user.name,
            role: res.user.role === 'admin' ? 'admin' : 'user',
            plan: res.user.role === 'admin' ? 'admin' : res.user.plan,
          };
          setCurrentUser(verifiedAccount);
          setUserPlan(
            verifiedAccount.role === 'admin'
              ? 'ultra'
              : res.quota?.userPlan || (res.user.plan as UserPlan) || 'free'
          );
          try {
            localStorage.setItem('ai_current_user', JSON.stringify(verifiedAccount));
          } catch {}
        } else {
          setCurrentUser(null);
          setUserPlan('free');
          try {
            localStorage.removeItem('ai_current_user');
          } catch {}
        }
      })
      .catch(() => {
        // Offline or cancelled during unmount
      });
    return () => controller.abort();
  }, []);

  const [savedDiscoveryIds, setSavedDiscoveryIds] = useState<string[]>(() => {
    try {
      const stored = localStorage.getItem('saved_discoveries');
      return stored ? JSON.parse(stored) : ['relativity-1905', 'dna-1953'];
    } catch {
      return ['relativity-1905', 'dna-1953'];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('saved_discoveries', JSON.stringify(savedDiscoveryIds));
    } catch {}
  }, [savedDiscoveryIds]);

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.setAttribute('data-theme', 'dark');
      document.documentElement.classList.add('dark');
      try {
        localStorage.setItem('bilimora_theme_v3_white', 'dark');
      } catch {}
    } else {
      document.documentElement.setAttribute('data-theme', 'light');
      document.documentElement.classList.remove('dark');
      try {
        localStorage.setItem('bilimora_theme_v3_white', 'light');
      } catch {}
    }
  }, [isDarkMode]);

  useEffect(() => {
    const handleGlobalKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleGlobalKey);
    return () => window.removeEventListener('keydown', handleGlobalKey);
  }, []);

  const scrollToSection = useCallback((sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (sectionId === 'hero') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const handleSelectCategory = useCallback(
    (categoryName: string) => {
      setSelectedCategoryFilter(categoryName ? categoryName : null);
      scrollToSection('discoveries');
    },
    [scrollToSection]
  );

  const handleOpenAiTeacher = useCallback(
    (presetQuery?: string) => {
      if (presetQuery) {
        setAiPresetPrompt(presetQuery);
      }
      scrollToSection('ai-teacher');
    },
    [scrollToSection]
  );

  const handleOpenLesson = useCallback((subject: Subject, lesson?: Lesson) => {
    setSelectedSubject(subject);
    setSelectedLesson(lesson || subject.sampleLessons[0] || null);
  }, []);

  const toggleSaveDiscovery = useCallback((id: string) => {
    setSavedDiscoveryIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }, []);

  const handleLogin = (account: UserAccount) => {
    const adminCheck = account.role === 'admin';
    const updatedAccount: UserAccount = {
      ...account,
      role: adminCheck ? 'admin' : 'user',
      plan: adminCheck ? 'admin' : account.plan,
    };
    setCurrentUser(updatedAccount);
    setUserPlan(adminCheck ? 'ultra' : account.plan === 'pro' ? 'pro' : 'free');
    try {
      localStorage.setItem('ai_current_user', JSON.stringify(updatedAccount));
    } catch {}
  };

  const handleLogout = () => {
    apiFetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
    setCurrentUser(null);
    setUserPlan('free');
    try {
      localStorage.removeItem('ai_current_user');
    } catch {}
  };

  const maxRequests = isAdmin ? 99999 : 100000;

  return (
    <div className="min-h-screen flex flex-col bg-white dark:bg-[#0B0C0E] text-[#0F172A] dark:text-[#F4F1EA] transition-colors">
      <Navbar
        onNavigate={scrollToSection}
        onOpenSearch={() => setIsSearchOpen(true)}
        onOpenCameraSolver={() => setIsCameraSolverOpen(true)}
        onOpenOwlQuiz={() => setIsOwlQuizOpen(true)}
        bookmarksCount={savedDiscoveryIds.length}
        onOpenBookmarks={() => setIsBookmarksOpen(true)}
        onOpenAbout={() => setIsAboutOpen(true)}
        isDarkMode={isDarkMode}
        onToggleTheme={() => setIsDarkMode((prev) => !prev)}
        onOpenPricing={() => setIsAboutOpen(true)}
        userPlan={userPlan}
        requestsRemaining={maxRequests}
        maxRequests={maxRequests}
        currentUser={currentUser}
        onOpenAuth={() => setIsAuthOpen(true)}
      />

      <main className="flex-1">
        <ErrorBoundary fallbackTitle="Ошибка отображения секции">
        <HeroSection
          onStartLearning={() => scrollToSection('categories')}
          onOpenAiTeacher={handleOpenAiTeacher}
          onOpenShivaLab={() => scrollToSection('shiva-lab')}
          onSelectCategory={handleSelectCategory}
          isDarkMode={isDarkMode}
        />

        <ErrorBoundary fallbackTitle="Ошибка отображения 3D среды SHIVA">
          <ShivaWorkspace isEmbeddedSection />
        </ErrorBoundary>

        <CategoriesSection
          selectedCategory={selectedCategoryFilter}
          onSelectCategory={handleSelectCategory}
        />

        <DiscoveriesSection
          onSelectDiscovery={(d) => setSelectedDiscovery(d)}
          savedDiscoveryIds={savedDiscoveryIds}
          onToggleSave={toggleSaveDiscovery}
          selectedCategoryFilter={selectedCategoryFilter}
          onClearCategoryFilter={() => setSelectedCategoryFilter(null)}
        />

        <SubjectsSection onOpenLesson={handleOpenLesson} />

        <AiTeacherSection
          initialPrompt={aiPresetPrompt}
          selectedAgentId={selectedAgentId}
          onSelectAgentId={setSelectedAgentId}
          selectedModeOverride={presetTeacherMode}
          userPlan={userPlan}
          requestsRemaining={maxRequests}
          maxRequests={maxRequests}
          onOpenPricing={() => setIsAboutOpen(true)}
          onCognitiveUpdated={() => setCognitiveRefreshTrigger((n) => n + 1)}
          onSendToMirror={(problem, attempt) => {
            setMirrorDraft({ problem, attempt });
            scrollToSection('cognitive-engine');
          }}
        />

        <AgentsCatalogSection
          selectedAgentId={selectedAgentId}
          onActivateAgent={(agent: BilimoraAgent) => {
            setSelectedAgentId(agent.id);
            setPresetTeacherMode(agent.defaultMode);
            setAiPresetPrompt(agent.starterPrompt);
            scrollToSection('ai-teacher');
          }}
          onResetAutoRouter={() => setSelectedAgentId('auto')}
        />

        <CognitiveEngineSection
          currentUser={currentUser}
          refreshTrigger={cognitiveRefreshTrigger}
          mirrorDraft={mirrorDraft}
          onOpenAiTeacher={handleOpenAiTeacher}
          onInterestsUpdated={setUserInterests}
          onProfileSnapshotSync={(profile) => {
            void syncUserAndCognitiveSnapshot(currentUser, profile);
          }}
        />

        <KnowledgeGraphSection
          userInterests={userInterests}
          onOpenAiTeacher={handleOpenAiTeacher}
          onOpenLab={(labId) => {
            setActiveSimulationLab(labId);
            scrollToSection('simulation-labs');
          }}
          onAddDecayTopic={(subject, topic) => {
            apiFetch('/api/cognitive/decay/review', {
              method: 'POST',
              body: {
                topicOrId: topic,
                subject,
                qualityScore: 70,
              },
            })
              .then(() => setCognitiveRefreshTrigger((n) => n + 1))
              .catch(() => {});
          }}
        />

        <SimulationLabsSection
          activeLabOverride={activeSimulationLab}
          onOpenAiTeacher={handleOpenAiTeacher}
          onRecordSelfAttempt={(subject, topic) => {
            apiFetch('/api/cognitive/record-event', {
              method: 'POST',
              body: {
                eventType: 'self_attempt',
                subject,
                topic,
                hasStudentAttempt: true,
              },
            })
              .then(() => setCognitiveRefreshTrigger((n) => n + 1))
              .catch(() => {});
          }}
        />

        <ResearchLabSection
          currentUser={currentUser}
          onOpenAiTeacher={handleOpenAiTeacher}
          onCognitiveUpdated={() => setCognitiveRefreshTrigger((n) => n + 1)}
        />

        <MaterialGeneratorSection
          onOpenSchoolPresentations={() => setIsSchoolPresentationsOpen(true)}
          onOpenAiTeacher={handleOpenAiTeacher}
          userPlan={userPlan}
          requestsRemaining={maxRequests}
          maxRequests={maxRequests}
          onOpenPricing={() => setIsAboutOpen(true)}
          presetTopic={presentationPresetTopic}
        />

        <FeaturesSection />
        </ErrorBoundary>
      </main>

      <Footer onNavigate={scrollToSection} onOpenAbout={() => setIsAboutOpen(true)} />

      {/* Modals */}
      <DiscoveryDetailModal
        discovery={selectedDiscovery}
        onClose={() => setSelectedDiscovery(null)}
        isSaved={selectedDiscovery ? savedDiscoveryIds.includes(selectedDiscovery.id) : false}
        onToggleSave={toggleSaveDiscovery}
        onAskAi={(title) => {
          setSelectedDiscovery(null);
          handleOpenAiTeacher(`Объясни подробно научное открытие «${title}» от Первых Принципов.`);
        }}
      />

      <BookmarksModal
        isOpen={isBookmarksOpen}
        onClose={() => setIsBookmarksOpen(false)}
        savedIds={savedDiscoveryIds}
        onSelectDiscovery={(d) => setSelectedDiscovery(d)}
        onToggleSave={toggleSaveDiscovery}
      />

      <LessonModal
        subject={selectedSubject}
        lesson={selectedLesson}
        onClose={() => {
          setSelectedSubject(null);
          setSelectedLesson(null);
        }}
        onAskAi={(query) => {
          setSelectedSubject(null);
          setSelectedLesson(null);
          handleOpenAiTeacher(query);
        }}
      />

      <CameraSolverModal
        isOpen={isCameraSolverOpen}
        onClose={() => setIsCameraSolverOpen(false)}
        onAskAiTutor={(problem) => {
          setIsCameraSolverOpen(false);
          handleOpenAiTeacher(problem);
        }}
      />

      <SearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        onSelectDiscovery={(d) => setSelectedDiscovery(d)}
        onSelectSubject={(s) => handleOpenLesson(s)}
      />

      <AboutModal
        isOpen={isAboutOpen}
        onClose={() => setIsAboutOpen(false)}
        onOpenPricing={() => setIsAboutOpen(false)}
      />

      <GoogleAuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        currentUser={currentUser}
        onLogin={handleLogin}
        onLogout={handleLogout}
        emailDeliveryConfigured={emailDeliveryConfigured}
        initialAction={initialAuthAction}
        onClearInitialAction={() => setInitialAuthAction(null)}
      />

      <OwlQuizModal isOpen={isOwlQuizOpen} onClose={() => setIsOwlQuizOpen(false)} />

      <SchoolPresentationsModal
        isOpen={isSchoolPresentationsOpen}
        onClose={() => setIsSchoolPresentationsOpen(false)}
        onSelectTopic={(topicItem, stylePreset) => {
          if (stylePreset) {
            try {
              localStorage.setItem('ai_preferred_slide_template', stylePreset);
            } catch {}
          }
          setPresentationPresetTopic(topicItem.prompt);
          setIsSchoolPresentationsOpen(false);
          scrollToSection('generator');
        }}
      />
    </div>
  );
}
