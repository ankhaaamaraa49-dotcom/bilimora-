import React, { Suspense, useState, useEffect, useCallback } from 'react';
import { Navbar } from './components/Navbar.tsx';
import { HeroSection } from './components/HeroSection.tsx';
import { ObservatoryIndexBar } from './components/ObservatoryIndexBar.tsx';
import { CategoriesSection } from './components/CategoriesSection.tsx';
import { FeaturesSection } from './components/FeaturesSection.tsx';
import { Footer } from './components/Footer.tsx';

import type { CognitiveSectionTab } from './components/CognitiveEngineSection.tsx';
import type { KnowledgePresetAction } from './components/KnowledgeGraphSection.tsx';
import type { SimulationLabId } from './components/SimulationLabsSection.tsx';
import type { AuthModalInitialAction } from './components/GoogleAuthModal.tsx';
import type { SimulationPreset } from './components/cognitive/MentalSimulationTab.tsx';

import type {
  BilimoraAgent,
  Discovery,
  Lesson,
  Subject,
  TeacherMode,
  UserAccount,
  UserCognitiveProfile,
  UserPlan,
} from './types.ts';
import {
  AUTH_REQUIRED_EVENT,
  apiFetch,
  purgeLegacyAuthStorage,
  setVolatileSessionToken,
} from './services/apiClient.ts';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { lazyWithRetry } from './utils/lazyWithRetry.ts';

const ShivaWorkspace = lazyWithRetry(() =>
  import('./components/shiva/ShivaWorkspace.tsx').then((m) => ({ default: m.ShivaWorkspace }))
);
const DiscoveriesSection = lazyWithRetry(() =>
  import('./components/DiscoveriesSection.tsx').then((m) => ({ default: m.DiscoveriesSection }))
);
const SubjectsSection = lazyWithRetry(() =>
  import('./components/SubjectsSection.tsx').then((m) => ({ default: m.SubjectsSection }))
);
const AiTeacherSection = lazyWithRetry(() =>
  import('./components/AiTeacherSection.tsx').then((m) => ({ default: m.AiTeacherSection }))
);
const AgentsCatalogSection = lazyWithRetry(() =>
  import('./components/AgentsCatalogSection.tsx').then((m) => ({ default: m.AgentsCatalogSection }))
);
const CognitiveEngineSection = lazyWithRetry(() =>
  import('./components/CognitiveEngineSection.tsx').then((m) => ({ default: m.CognitiveEngineSection }))
);
const KnowledgeGraphSection = lazyWithRetry(() =>
  import('./components/KnowledgeGraphSection.tsx').then((m) => ({ default: m.KnowledgeGraphSection }))
);
const SimulationLabsSection = lazyWithRetry(() =>
  import('./components/SimulationLabsSection.tsx').then((m) => ({ default: m.SimulationLabsSection }))
);
const ResearchLabSection = lazyWithRetry(() =>
  import('./components/ResearchLabSection.tsx').then((m) => ({ default: m.ResearchLabSection }))
);
const AgiResearchSection = lazyWithRetry(() =>
  import('./components/AgiResearchSection.tsx').then((m) => ({ default: m.AgiResearchSection }))
);
const MaterialGeneratorSection = lazyWithRetry(() =>
  import('./components/MaterialGeneratorSection.tsx').then((m) => ({ default: m.MaterialGeneratorSection }))
);
const PhysicsChemistry3DLab = lazyWithRetry(() =>
  import('./components/PhysicsChemistry3DLab.tsx').then((m) => ({ default: m.PhysicsChemistry3DLab }))
);

const DiscoveryDetailModal = lazyWithRetry(() =>
  import('./components/DiscoveryDetailModal.tsx').then((m) => ({ default: m.DiscoveryDetailModal }))
);
const BookmarksModal = lazyWithRetry(() =>
  import('./components/BookmarksModal.tsx').then((m) => ({ default: m.BookmarksModal }))
);
const LessonModal = lazyWithRetry(() =>
  import('./components/LessonModal.tsx').then((m) => ({ default: m.LessonModal }))
);
const CameraSolverModal = lazyWithRetry(() =>
  import('./components/CameraSolverModal.tsx').then((m) => ({ default: m.CameraSolverModal }))
);
const SearchModal = lazyWithRetry(() =>
  import('./components/SearchModal.tsx').then((m) => ({ default: m.SearchModal }))
);
const AboutModal = lazyWithRetry(() =>
  import('./components/AboutModal.tsx').then((m) => ({ default: m.AboutModal }))
);
const GoogleAuthModal = lazyWithRetry(() =>
  import('./components/GoogleAuthModal.tsx').then((m) => ({ default: m.GoogleAuthModal }))
);
const OwlQuizModal = lazyWithRetry(() =>
  import('./components/OwlQuizModal.tsx').then((m) => ({ default: m.OwlQuizModal }))
);
const SchoolPresentationsModal = lazyWithRetry(() =>
  import('./components/SchoolPresentationsModal.tsx').then((m) => ({ default: m.SchoolPresentationsModal }))
);
const JuryDemoDock = lazyWithRetry(() =>
  import('./components/JuryDemoDock.tsx').then((m) => ({ default: m.JuryDemoDock }))
);

export default function App() {
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string | null>(null);
  const [selectedDiscovery, setSelectedDiscovery] = useState<Discovery | null>(null);
  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);
  const [selectedLesson, setSelectedLesson] = useState<Lesson | null>(null);

  const [aiPresetPrompt, setAiPresetPrompt] = useState<string | undefined>(undefined);
  const [aiPresetAttempt, setAiPresetAttempt] = useState<string | undefined>(undefined);
  const [aiPresetToken, setAiPresetToken] = useState<number>(0);
  const [selectedAgentId, setSelectedAgentId] = useState<string>('auto');
  const [presetTeacherMode, setPresetTeacherMode] = useState<TeacherMode | undefined>(undefined);
  const [presentationPresetTopic, setPresentationPresetTopic] = useState<string | null>(null);
  const [cognitiveRefreshTrigger, setCognitiveRefreshTrigger] = useState<number>(0);
  const [mirrorDraft, setMirrorDraft] = useState<{ problem: string; attempt: string } | null>(null);
  const [activeSimulationLab, setActiveSimulationLab] = useState<SimulationLabId | null>(null);
  const [userInterests, setUserInterests] = useState<string[]>([]);
  const [liveCognitiveProfile, setLiveCognitiveProfile] = useState<UserCognitiveProfile | null>(null);

  // Jury Demo Dock orchestration state
  const [isJuryDemoOpen, setIsJuryDemoOpen] = useState(false);
  const [cognitiveTabOverride, setCognitiveTabOverride] = useState<CognitiveSectionTab>('thinking');
  const [cognitiveTabToken, setCognitiveTabToken] = useState(0);
  const [simulationPreset, setSimulationPreset] = useState<SimulationPreset | null>(null);
  const [knowledgePreset, setKnowledgePreset] = useState<KnowledgePresetAction | null>(null);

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
      if (!stored) return null;
      const parsed = JSON.parse(stored);
      if (!parsed || typeof parsed !== 'object' || typeof parsed.email !== 'string') {
        return null;
      }
      return {
        email: parsed.email,
        name: typeof parsed.name === 'string' && parsed.name.trim() ? parsed.name : parsed.email.split('@')[0],
        role: parsed.role === 'admin' ? 'admin' : 'user',
        plan: parsed.plan || 'free',
      };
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
    void import('./services/firebaseDb.ts')
      .then((m) => m.testFirestoreConnection())
      .catch(() => {});
    purgeLegacyAuthStorage();
    const controller = new AbortController();
    apiFetch<{
      authenticated: boolean;
      user: any;
      quota?: { userPlan?: UserPlan };
      capabilities?: {
        emailDeliveryConfigured?: boolean;
      };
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
            safetyPolicy: res.user.safetyPolicy,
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
      if (!stored) return ['relativity-1905', 'dna-1953'];
      const parsed = JSON.parse(stored);
      return Array.isArray(parsed)
        ? parsed.filter((id): id is string => typeof id === 'string')
        : ['relativity-1905', 'dna-1953'];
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
    const handleAuthRequired = () => {
      setIsAuthOpen(true);
    };
    window.addEventListener('keydown', handleGlobalKey);
    window.addEventListener(AUTH_REQUIRED_EVENT, handleAuthRequired);
    return () => {
      window.removeEventListener('keydown', handleGlobalKey);
      window.removeEventListener(AUTH_REQUIRED_EVENT, handleAuthRequired);
    };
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

  const handleLogin = (account: UserAccount, token?: string) => {
    if (token) setVolatileSessionToken(token);
    const adminCheck = account.role === 'admin';
    const updatedAccount: UserAccount = {
      ...account,
      role: adminCheck ? 'admin' : 'user',
      plan: adminCheck ? 'admin' : account.plan,
      safetyPolicy: account.safetyPolicy ?? currentUser?.safetyPolicy,
    };
    setCurrentUser(updatedAccount);
    setUserPlan(adminCheck ? 'ultra' : account.plan === 'pro' ? 'pro' : 'free');
    try {
      localStorage.setItem('ai_current_user', JSON.stringify(updatedAccount));
    } catch {}
  };

  const handleLogout = () => {
    apiFetch('/api/auth/logout', { method: 'POST', skipAuthPrompt: true }).catch(() => {});
    setVolatileSessionToken(null);
    setCurrentUser(null);
    setUserPlan('free');
    try {
      localStorage.removeItem('ai_current_user');
    } catch {}
  };

  const maxRequests = isAdmin ? 99999 : 100000;

  return (
    <div className="min-h-screen flex flex-col bg-white dark:bg-[#0B0C0E] text-[#0F172A] dark:text-[#F4F1EA] transition-colors">
      <ErrorBoundary fallbackTitle="Ошибка отображения навигации">
        <Navbar
          onNavigate={scrollToSection}
          onOpenSearch={() => setIsSearchOpen(true)}
          onOpenCameraSolver={() => setIsCameraSolverOpen(true)}
          onOpenOwlQuiz={() => setIsOwlQuizOpen(true)}
          onOpenJuryDemo={() => setIsJuryDemoOpen(true)}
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
      </ErrorBoundary>

      <main className="flex-1">
        <ErrorBoundary fallbackTitle="Ошибка отображения секции">
        <HeroSection
          onStartLearning={() => scrollToSection('categories')}
          onOpenAiTeacher={handleOpenAiTeacher}
          onOpenShivaLab={() => scrollToSection('shiva-lab')}
          onOpen3DLab={() => scrollToSection('lab-3d')}
          onOpenJuryDemo={() => setIsJuryDemoOpen(true)}
          onSelectCategory={handleSelectCategory}
          isDarkMode={isDarkMode}
        />

        <ObservatoryIndexBar
          onNavigate={scrollToSection}
          onOpenJuryDemo={() => setIsJuryDemoOpen(true)}
        />

        <ErrorBoundary fallbackTitle="Ошибка отображения 3D среды SHIVA">
          <Suspense fallback={<div id="shiva-lab" className="py-16 min-h-[420px]" />}>
            <ShivaWorkspace isEmbeddedSection />
          </Suspense>
        </ErrorBoundary>

        <CategoriesSection
          selectedCategory={selectedCategoryFilter}
          onSelectCategory={handleSelectCategory}
        />

        <ErrorBoundary fallbackTitle="Ошибка отображения каталога открытий">
          <Suspense fallback={<div id="discoveries" className="py-16 min-h-[320px]" />}>
            <DiscoveriesSection
              onSelectDiscovery={(d) => setSelectedDiscovery(d)}
              savedDiscoveryIds={savedDiscoveryIds}
              onToggleSave={toggleSaveDiscovery}
              selectedCategoryFilter={selectedCategoryFilter}
              onClearCategoryFilter={() => setSelectedCategoryFilter(null)}
            />
          </Suspense>
        </ErrorBoundary>

        <ErrorBoundary fallbackTitle="Ошибка отображения предметов">
          <Suspense fallback={<div id="subjects" className="py-16 min-h-[320px]" />}>
            <SubjectsSection onOpenLesson={handleOpenLesson} />
          </Suspense>
        </ErrorBoundary>

        <ErrorBoundary fallbackTitle="Ошибка отображения ИИ-учителя">
          <Suspense fallback={<div id="ai-teacher" className="py-16 min-h-[320px]" />}>
            <AiTeacherSection
              initialPrompt={aiPresetPrompt}
              presetToken={aiPresetToken}
              presetAttempt={aiPresetAttempt}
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
          </Suspense>
        </ErrorBoundary>

        <ErrorBoundary fallbackTitle="Ошибка отображения каталога агентов">
          <Suspense fallback={<div id="agents" className="py-16 min-h-[240px]" />}>
            <AgentsCatalogSection
              selectedAgentId={selectedAgentId}
              onActivateAgent={(agent: BilimoraAgent) => {
                setSelectedAgentId(agent.id);
                setPresetTeacherMode(agent.defaultMode);
                setAiPresetPrompt(agent.starterPrompt);
                setAiPresetAttempt(undefined);
                setAiPresetToken((t) => t + 1);
                scrollToSection('ai-teacher');
              }}
              onResetAutoRouter={() => setSelectedAgentId('auto')}
            />
          </Suspense>
        </ErrorBoundary>

        <ErrorBoundary fallbackTitle="Ошибка отображения когнитивного модуля">
          <Suspense fallback={<div id="cognitive-engine" className="py-16 min-h-[320px]" />}>
            <CognitiveEngineSection
              currentUser={currentUser}
              refreshTrigger={cognitiveRefreshTrigger}
              mirrorDraft={mirrorDraft}
              activeTabOverride={cognitiveTabOverride}
              tabOverrideToken={cognitiveTabToken}
              simulationPreset={simulationPreset}
              onOpenAiTeacher={handleOpenAiTeacher}
              onInterestsUpdated={setUserInterests}
              onProfileLoaded={setLiveCognitiveProfile}
              onProfileSnapshotSync={(profile) => {
                setLiveCognitiveProfile(profile);
                void import('./services/firebaseDb.ts')
                  .then((m) => m.syncUserAndCognitiveSnapshot(currentUser, profile))
                  .catch(() => {});
              }}
            />
          </Suspense>
        </ErrorBoundary>

        <ErrorBoundary fallbackTitle="Ошибка отображения графа знаний">
          <Suspense fallback={<div id="knowledge-graph" className="py-16 min-h-[320px]" />}>
            <KnowledgeGraphSection
              knowledgeDecayTopics={liveCognitiveProfile?.knowledgeDecay}
              userInterests={userInterests}
              presetAction={knowledgePreset}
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
          </Suspense>
        </ErrorBoundary>

        <ErrorBoundary fallbackTitle="Ошибка отображения 3D-лаборатории физики и химии">
          <Suspense fallback={<div id="lab-3d" className="py-16 min-h-[480px]" />}>
            <PhysicsChemistry3DLab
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
          </Suspense>
        </ErrorBoundary>

        <ErrorBoundary fallbackTitle="Ошибка отображения научных симуляций">
          <Suspense fallback={<div id="simulation-labs" className="py-16 min-h-[320px]" />}>
            <SimulationLabsSection
              activeLabOverride={activeSimulationLab}
              onOpenAiTeacher={handleOpenAiTeacher}
              onOpen3DLab={() => scrollToSection('lab-3d')}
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
          </Suspense>
        </ErrorBoundary>

        <ErrorBoundary fallbackTitle="Ошибка отображения исследовательской лаборатории">
          <Suspense fallback={<div id="research-lab" className="py-16 min-h-[320px]" />}>
            <ResearchLabSection
              currentUser={currentUser}
              onOpenAiTeacher={handleOpenAiTeacher}
              onCognitiveUpdated={() => setCognitiveRefreshTrigger((n) => n + 1)}
            />
          </Suspense>
        </ErrorBoundary>

        <ErrorBoundary fallbackTitle="Ошибка отображения архитектуры AGI">
          <Suspense fallback={<div id="agi-architecture" className="py-16 min-h-[320px]" />}>
            <AgiResearchSection
              currentUser={currentUser}
              onOpenAuth={() => setIsAuthOpen(true)}
              onNavigateShiva={() => scrollToSection('shiva-lab')}
            />
          </Suspense>
        </ErrorBoundary>

        <ErrorBoundary fallbackTitle="Ошибка отображения генератора материалов">
          <Suspense fallback={<div id="generator" className="py-16 min-h-[320px]" />}>
            <MaterialGeneratorSection
              onOpenSchoolPresentations={() => setIsSchoolPresentationsOpen(true)}
              onOpenAiTeacher={handleOpenAiTeacher}
              userPlan={userPlan}
              requestsRemaining={maxRequests}
              maxRequests={maxRequests}
              onOpenPricing={() => setIsAboutOpen(true)}
              presetTopic={presentationPresetTopic}
            />
          </Suspense>
        </ErrorBoundary>

        <FeaturesSection />
        </ErrorBoundary>
      </main>

      <ErrorBoundary fallbackTitle="Ошибка отображения нижней панели">
        <Footer onNavigate={scrollToSection} onOpenAbout={() => setIsAboutOpen(true)} />
      </ErrorBoundary>

      <ErrorBoundary fallbackTitle="Ошибка диалогового окна">
        <Suspense fallback={null}>
          {selectedDiscovery && (
            <DiscoveryDetailModal
              discovery={selectedDiscovery}
              onClose={() => setSelectedDiscovery(null)}
              isSaved={savedDiscoveryIds.includes(selectedDiscovery.id)}
              onToggleSave={toggleSaveDiscovery}
              onAskAi={(title) => {
                setSelectedDiscovery(null);
                handleOpenAiTeacher(`Объясни подробно научное открытие «${title}» от Первых Принципов.`);
              }}
            />
          )}

          {isBookmarksOpen && (
            <BookmarksModal
              isOpen={isBookmarksOpen}
              onClose={() => setIsBookmarksOpen(false)}
              savedIds={savedDiscoveryIds}
              onSelectDiscovery={(d) => setSelectedDiscovery(d)}
              onToggleSave={toggleSaveDiscovery}
            />
          )}

          {selectedSubject && (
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
          )}

          {isCameraSolverOpen && (
            <CameraSolverModal
              isOpen={isCameraSolverOpen}
              onClose={() => setIsCameraSolverOpen(false)}
              onAskAiTutor={(problem) => {
                setIsCameraSolverOpen(false);
                handleOpenAiTeacher(problem);
              }}
            />
          )}

          {isSearchOpen && (
            <SearchModal
              isOpen={isSearchOpen}
              onClose={() => setIsSearchOpen(false)}
              onSelectDiscovery={(d) => setSelectedDiscovery(d)}
              onSelectSubject={(s) => handleOpenLesson(s)}
            />
          )}

          {isAboutOpen && (
            <AboutModal
              isOpen={isAboutOpen}
              onClose={() => setIsAboutOpen(false)}
              onOpenPricing={() => setIsAboutOpen(false)}
              cognitiveProfile={liveCognitiveProfile}
              onNavigateSection={scrollToSection}
            />
          )}

          {isJuryDemoOpen && (
            <JuryDemoDock
              isOpen={isJuryDemoOpen}
              onClose={() => setIsJuryDemoOpen(false)}
              cognitiveProfile={liveCognitiveProfile}
              isAuthenticated={Boolean(currentUser)}
              onRunAct1Socrates={() => {
                setSelectedAgentId('auto');
                setPresetTeacherMode('socrates');
                setAiPresetPrompt(
                  'Почему лёгкая тележка разгоняется быстрее тяжёлой, если толкать одинаково? Сразу скажи формулу, мне некогда.'
                );
                setAiPresetAttempt(
                  'Наверное, сила равна массе плюс ускорение (F = m + a), потому что чем тяжелее и быстрее, тем больше силы.'
                );
                setAiPresetToken((t) => t + 1);
                scrollToSection('ai-teacher');
              }}
              onRunAct2OpenStand={() => {
                setCognitiveTabOverride('simulation');
                setCognitiveTabToken((t) => t + 1);
                setSimulationPreset({
                  token: Date.now(),
                  scenarioId: 'newton_second_law',
                  confidencePercent: 75,
                });
                scrollToSection('cognitive-engine');
              }}
              onRunAct2NaiveFormula={() => {
                setCognitiveTabOverride('simulation');
                setCognitiveTabToken((t) => t + 1);
                setSimulationPreset({
                  token: Date.now(),
                  scenarioId: 'newton_second_law',
                  hypothesis: 'Сила складывается из массы и ускорения: чем больше масса и ускорение, тем больше сумма.',
                  formula: 'F = m + a',
                  reasoning: 'По ощущениям массы и ускорения складываются, но размерности я ещё не проверял.',
                  confidencePercent: 75,
                });
                scrollToSection('cognitive-engine');
              }}
              onRunAct2CorrectFormula={() => {
                setCognitiveTabOverride('simulation');
                setCognitiveTabToken((t) => t + 1);
                setSimulationPreset({
                  token: Date.now(),
                  scenarioId: 'newton_second_law',
                  hypothesis: 'При удвоении силы ускорение удваивается, а при удвоении массы уменьшается вдвое: ускорение прямо пропорционально силе и обратно пропорционально массе.',
                  formula: 'F = m * a',
                  reasoning: 'При F = 0 ускорение равно нулю (тело движется по инерции); размерность кг * м / с^2 = Н; модель верна при постоянной массе и скоростях много меньше скорости света.',
                  confidencePercent: 85,
                });
                scrollToSection('cognitive-engine');
              }}
              onRunAct3VerifyMyth={() => {
                setKnowledgePreset({
                  token: Date.now(),
                  tab: 'verify',
                  claimDomain: 'Физика',
                  claim: 'Если на тело действует постоянная сила, оно всегда движется с постоянной скоростью.',
                });
                scrollToSection('knowledge-graph');
              }}
              onRunAct3KnowledgeGraph={() => {
                setKnowledgePreset({
                  token: Date.now(),
                  tab: 'graph',
                  domainFilter: 'Физика',
                  nodeId: 'newton2',
                });
                scrollToSection('knowledge-graph');
              }}
              onOpenSimulationLab={(labId) => {
                setActiveSimulationLab(labId);
                scrollToSection('simulation-labs');
              }}
              onRunAct4AmarLab={() => {
                setCognitiveTabOverride('amar_lab');
                setCognitiveTabToken((t) => t + 1);
                scrollToSection('cognitive-engine');
              }}
              onRunAct4Profile={() => {
                setCognitiveTabOverride('protocol');
                setCognitiveTabToken((t) => t + 1);
                scrollToSection('cognitive-engine');
              }}
              onRunAct4Shiva={() => {
                scrollToSection('shiva-lab');
              }}
            />
          )}

          {isAuthOpen && (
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
          )}

          {isOwlQuizOpen && (
            <OwlQuizModal isOpen={isOwlQuizOpen} onClose={() => setIsOwlQuizOpen(false)} />
          )}

          {isSchoolPresentationsOpen && (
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
          )}
        </Suspense>
      </ErrorBoundary>
    </div>
  );
}
