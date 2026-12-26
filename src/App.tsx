import React, { Suspense, useState, useEffect, useCallback } from 'react';
import { Navbar } from './components/Navbar.tsx';
import { HeroSection, type HeroObservatoryTab } from './components/HeroSection.tsx';
import { ObservatoryIndexBar } from './components/ObservatoryIndexBar.tsx';
import { CategoriesSection } from './components/CategoriesSection.tsx';
import { FeaturesSection } from './components/FeaturesSection.tsx';
import { Footer } from './components/Footer.tsx';

import type { CognitiveSectionTab } from './components/CognitiveEngineSection.tsx';
import type { KnowledgePresetAction } from './components/KnowledgeGraphSection.tsx';
import type { SimulationLabId } from './components/SimulationLabsSection.tsx';
import type { AuthModalInitialAction } from './components/GoogleAuthModal.tsx';
import type { SimulationPreset } from './components/cognitive/MentalSimulationTab.tsx';
import { rememberDeviceAccount } from './utils/deviceAccountStore.ts';
import type { FipiLab3dPreset } from './data/fipiExamBank.ts';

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
import { DeferredSection } from './components/DeferredSection.tsx';
import { lazyWithRetry } from './utils/lazyWithRetry.ts';
import { useLanguage } from './i18n/LanguageContext.tsx';
import { OfflineBanner } from './components/OfflineBanner.tsx';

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
const BilimoraInnovationHub = lazyWithRetry(() =>
  import('./components/BilimoraInnovationHub.tsx').then((m) => ({ default: m.BilimoraInnovationHub }))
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
const ScientificWhiteboardSection = lazyWithRetry(() =>
  import('./components/ScientificWhiteboardSection.tsx').then((m) => ({
    default: m.ScientificWhiteboardSection,
  }))
);
const FipiExamPrepSection = lazyWithRetry(() =>
  import('./components/FipiExamPrepSection.tsx').then((m) => ({
    default: m.FipiExamPrepSection,
  }))
);
const ChessStudioSection = lazyWithRetry(() =>
  import('./components/chess/ChessStudioSection.tsx').then((m) => ({
    default: m.ChessStudioSection,
  }))
);
const OgeMathTrainerSection = lazyWithRetry(() =>
  import('./components/oge/OgeMathTrainerSection.tsx').then((m) => ({
    default: m.OgeMathTrainerSection,
  }))
);
const HarvardExamPrepSection = lazyWithRetry(() =>
  import('./components/HarvardExamPrepSection.tsx').then((m) => ({
    default: m.HarvardExamPrepSection,
  }))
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
  const { tr } = useLanguage();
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
  const [lab3dPreset, setLab3dPreset] = useState<FipiLab3dPreset | null>(null);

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
    let cancelled = false;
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
            userId: res.user.userId,
            email: res.user.email,
            name: res.user.name,
            nickname: res.user.nickname || '',
            preferredLang: res.user.preferredLang || 'ru',
            emailVerified: res.user.emailVerified !== false,
            authProviders: Array.isArray(res.user.authProviders) ? res.user.authProviders : [],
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
          rememberDeviceAccount(verifiedAccount);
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

    // Defer Firebase SDK import & warmup off the critical boot burst so unauthenticated landings stay lightweight
    const scheduleIdle =
      typeof window !== 'undefined' && 'requestIdleCallback' in window
        ? (cb: () => void) => (window as any).requestIdleCallback(cb, { timeout: 4500 })
        : (cb: () => void) => window.setTimeout(cb, 3200);
    const idleHandle = scheduleIdle(() => {
      if (cancelled) return;
      void import('./services/firebaseDb.ts')
        .then((m) => m.testFirestoreConnection())
        .catch(() => {});
    });

    return () => {
      cancelled = true;
      controller.abort();
      if (typeof window !== 'undefined' && 'cancelIdleCallback' in window && typeof idleHandle === 'number') {
        try {
          (window as any).cancelIdleCallback(idleHandle);
        } catch {
          window.clearTimeout(idleHandle);
        }
      } else if (typeof idleHandle === 'number') {
        window.clearTimeout(idleHandle);
      }
    };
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
      if ((e.metaKey || e.ctrlKey) && typeof e.key === 'string' && e.key.toLowerCase() === 'k') {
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

  const [forcedSections, setForcedSections] = useState<Set<string>>(() => new Set());
  const [heroTabOverride, setHeroTabOverride] = useState<{
    tab: HeroObservatoryTab;
    token: number;
  } | null>(null);

  const scrollToSection = useCallback((sectionId: string) => {
    if (sectionId === 'world-map') {
      setHeroTabOverride({ tab: 'worldmap', token: Date.now() });
      const heroEl = document.getElementById('hero');
      if (heroEl) {
        heroEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }

    let resolvedId = sectionId;
    if (sectionId === 'reasoning-verifier' || sectionId === 'transfer-lab') {
      setCognitiveTabOverride('reasoning_transfer');
      setCognitiveTabToken((t) => t + 1);
      resolvedId = 'cognitive-engine';
    } else if (sectionId === 'agents') {
      resolvedId = 'agents-catalog';
    }

    setForcedSections((prev) => {
      if (prev.has(resolvedId)) return prev;
      const next = new Set(prev);
      next.add(resolvedId);
      return next;
    });
    const el = document.getElementById(resolvedId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (resolvedId === 'hero') {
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
    setCognitiveRefreshTrigger((n) => n + 1);
    rememberDeviceAccount(updatedAccount);
    try {
      localStorage.setItem('ai_current_user', JSON.stringify(updatedAccount));
    } catch {}
  };

  const handleLogout = () => {
    apiFetch('/api/auth/logout', { method: 'POST', skipAuthPrompt: true }).catch(() => {});
    setVolatileSessionToken(null);
    setCurrentUser(null);
    setLiveCognitiveProfile(null);
    setUserPlan('free');
    setCognitiveRefreshTrigger((n) => n + 1);
    try {
      localStorage.removeItem('ai_current_user');
    } catch {}
  };

  const maxRequests = isAdmin ? 99999 : 100000;

  return (
    <div className="min-h-screen flex flex-col bg-white dark:bg-[#0B0C0E] text-[#0F172A] dark:text-[#F4F1EA] transition-colors">
      <ErrorBoundary fallbackTitle={tr('Ошибка отображения навигации', 'Навигаци харуулахад алдаа гарлаа', 'Navigation display error')}>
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
        <ErrorBoundary fallbackTitle={tr('Ошибка отображения секции', 'Хэсэг харуулахад алдаа гарлаа', 'Section display error')}>
        <HeroSection
          onStartLearning={() => scrollToSection('categories')}
          onOpenAiTeacher={handleOpenAiTeacher}
          onOpenShivaLab={() => scrollToSection('shiva-lab')}
          onOpen3DLab={() => scrollToSection('lab-3d')}
          onOpenWhiteboard={() => scrollToSection('whiteboard')}
          onOpenExamPrep={() => scrollToSection('exam-prep')}
          onOpenOgeMath={() => scrollToSection('oge-math')}
          onOpenChess={() => scrollToSection('chess')}
          onOpenGenerator={() => scrollToSection('generator')}
          onOpenJuryDemo={() => setIsJuryDemoOpen(true)}
          onSelectCategory={handleSelectCategory}
          observatoryTabOverride={heroTabOverride}
          isDarkMode={isDarkMode}
        />

        <ObservatoryIndexBar
          onNavigate={scrollToSection}
        />

        <CategoriesSection
          selectedCategory={selectedCategoryFilter}
          onSelectCategory={handleSelectCategory}
        />

        <DeferredSection
          id="discoveries"
          fallbackTitle={tr('Ошибка отображения каталога открытий', 'Нээлтийн санг харуулахад алдаа гарлаа', 'Discoveries catalog error')}
          forceMount={forcedSections.has('discoveries')}
        >
          <DiscoveriesSection
            onSelectDiscovery={(d) => setSelectedDiscovery(d)}
            savedDiscoveryIds={savedDiscoveryIds}
            onToggleSave={toggleSaveDiscovery}
            selectedCategoryFilter={selectedCategoryFilter}
            onClearCategoryFilter={() => setSelectedCategoryFilter(null)}
          />
        </DeferredSection>

        <DeferredSection
          id="subjects"
          fallbackTitle={tr('Ошибка отображения предметов', 'Хичээлүүдийг харуулахад алдаа гарлаа', 'Subjects display error')}
          forceMount={forcedSections.has('subjects')}
        >
          <SubjectsSection onOpenLesson={handleOpenLesson} />
        </DeferredSection>

        <DeferredSection
          id="ai-teacher"
          fallbackTitle={tr('Ошибка отображения ИИ-учителя', 'Хиймэл оюунт багшийг харуулахад алдаа гарлаа', 'AI Mentor display error')}
          forceMount={forcedSections.has('ai-teacher')}
        >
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
        </DeferredSection>

        <DeferredSection
          id="agents-catalog"
          fallbackTitle={tr('Ошибка отображения каталога агентов', 'Агентын санг харуулахад алдаа гарлаа', 'Agents catalog display error')}
          minHeightClass="min-h-[240px]"
          forceMount={forcedSections.has('agents-catalog') || forcedSections.has('agents')}
        >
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
        </DeferredSection>

        <DeferredSection
          id="cognitive-engine"
          fallbackTitle={tr('Ошибка отображения когнитивного модуля', 'Танин мэдэхүйн модулийг харуулахад алдаа гарлаа', 'Cognitive engine display error')}
          forceMount={forcedSections.has('cognitive-engine')}
        >
          <CognitiveEngineSection
            currentUser={currentUser}
            refreshTrigger={cognitiveRefreshTrigger}
            mirrorDraft={mirrorDraft}
            activeTabOverride={cognitiveTabOverride}
            tabOverrideToken={cognitiveTabToken}
            simulationPreset={simulationPreset}
            onOpenAiTeacher={handleOpenAiTeacher}
            onOpenAuth={() => setIsAuthOpen(true)}
            onInterestsUpdated={setUserInterests}
            onProfileLoaded={setLiveCognitiveProfile}
            onProfileSnapshotSync={(profile) => {
              setLiveCognitiveProfile(profile);
              void import('./services/firebaseDb.ts')
                .then((m) => m.syncUserAndCognitiveSnapshot(currentUser, profile))
                .catch(() => {});
            }}
          />
        </DeferredSection>

        <DeferredSection
          id="knowledge-graph"
          fallbackTitle={tr('Ошибка отображения графа знаний', 'Мэдлэгийн граф харуулахад алдаа гарлаа', 'Knowledge graph display error')}
          forceMount={forcedSections.has('knowledge-graph')}
        >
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
        </DeferredSection>

        <DeferredSection
          id="lab-3d"
          fallbackTitle={tr('Ошибка отображения 3D-лаборатории физики и химии', 'Физик, химийн 3D лаборатори харуулахад алдаа гарлаа', '3D Physics & Chemistry Lab display error')}
          minHeightClass="min-h-[480px]"
          forceMount={forcedSections.has('lab-3d')}
        >
          <PhysicsChemistry3DLab
            labPreset={lab3dPreset}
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
        </DeferredSection>

        <DeferredSection
          id="whiteboard"
          fallbackTitle={tr('Ошибка отображения интерактивной доски', 'Интерактив самбар харуулахад алдаа гарлаа', 'Whiteboard display error')}
          minHeightClass="min-h-[480px]"
          forceMount={forcedSections.has('whiteboard')}
        >
          <ScientificWhiteboardSection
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
        </DeferredSection>

        <DeferredSection
          id="oge-math"
          fallbackTitle={tr('Ошибка отображения тренажёра ОГЭ по математике', 'ОГЭ математик дасгалын хэсгийн алдаа', 'OGE Math trainer display error')}
          minHeightClass="min-h-[540px]"
          forceMount={forcedSections.has('oge-math')}
        >
          <OgeMathTrainerSection onOpenAiTeacher={handleOpenAiTeacher} />
        </DeferredSection>

        <DeferredSection
          id="exam-prep"
          fallbackTitle={tr('Ошибка отображения тренажёра ОГЭ / ЕГЭ', 'ОГЭ / ЕГЭ дасгалын хэсгийн алдаа', 'OGE / EGE trainer display error')}
          minHeightClass="min-h-[480px]"
          forceMount={forcedSections.has('exam-prep')}
        >
          <FipiExamPrepSection
            onOpenAiTeacher={handleOpenAiTeacher}
            onNavigateSection={scrollToSection}
            onOpen3DLabWithPreset={(preset) => {
              setLab3dPreset(preset);
              scrollToSection('lab-3d');
            }}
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
        </DeferredSection>

        <DeferredSection
          id="harvard-prep"
          fallbackTitle={tr('Ошибка отображения подготовки к Гарварду', 'Харвардын бэлтгэл хэсгийн алдаа', 'Harvard prep display error')}
          minHeightClass="min-h-[520px]"
          forceMount={forcedSections.has('harvard-prep')}
        >
          <HarvardExamPrepSection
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
        </DeferredSection>

        <DeferredSection
          id="chess"
          fallbackTitle={tr('Ошибка отображения шахматной студии', 'Шатрын студи харуулахад алдаа гарлаа', 'Chess studio display error')}
          minHeightClass="min-h-[600px]"
          forceMount={forcedSections.has('chess')}
        >
          <ChessStudioSection onOpenAiTeacher={handleOpenAiTeacher} />
        </DeferredSection>

        <DeferredSection
          id="simulation-labs"
          fallbackTitle={tr('Ошибка отображения научных симуляций', 'Шинжлэх ухааны симуляци харуулахад алдаа гарлаа', 'Scientific simulations display error')}
          forceMount={forcedSections.has('simulation-labs')}
        >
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
        </DeferredSection>

        <DeferredSection
          id="shiva-lab"
          fallbackTitle={tr('Ошибка отображения 3D-среды', '3D орчныг харуулахад алдаа гарлаа', '3D environment display error')}
          minHeightClass="min-h-[520px]"
          forceMount={forcedSections.has('shiva-lab')}
        >
          <ShivaWorkspace isEmbeddedSection />
        </DeferredSection>

        <DeferredSection
          id="research-lab"
          fallbackTitle={tr('Ошибка отображения исследовательской лаборатории', 'Судалгааны лаборатори харуулахад алдаа гарлаа', 'Research Lab display error')}
          forceMount={forcedSections.has('research-lab')}
        >
          <ResearchLabSection
            currentUser={currentUser}
            onOpenAiTeacher={handleOpenAiTeacher}
            onCognitiveUpdated={() => setCognitiveRefreshTrigger((n) => n + 1)}
          />
        </DeferredSection>

        <DeferredSection
          id="innovation-hub"
          fallbackTitle={tr('Ошибка отображения систем создания знаний', 'Шинэ мэдлэг бүтээх модулийн алдаа', 'Innovation Hub display error')}
          minHeightClass="min-h-[420px]"
          forceMount={forcedSections.has('innovation-hub')}
        >
          <BilimoraInnovationHub
            cognitiveProfile={liveCognitiveProfile}
            onNavigate={scrollToSection}
          />
        </DeferredSection>

        <DeferredSection
          id="agi-architecture"
          fallbackTitle={tr('Ошибка отображения архитектуры AGI', 'AGI архитектур харуулахад алдаа гарлаа', 'AGI Architecture display error')}
          forceMount={forcedSections.has('agi-architecture')}
        >
          <AgiResearchSection
            currentUser={currentUser}
            onOpenAuth={() => setIsAuthOpen(true)}
            onNavigateShiva={() => scrollToSection('shiva-lab')}
          />
        </DeferredSection>

        <DeferredSection
          id="generator"
          fallbackTitle={tr('Ошибка отображения генератора материалов', 'Материал үүсгэгчийг харуулахад алдаа гарлаа', 'Material Generator display error')}
          forceMount={forcedSections.has('generator')}
        >
          <MaterialGeneratorSection
            onOpenSchoolPresentations={() => setIsSchoolPresentationsOpen(true)}
            onOpenAiTeacher={handleOpenAiTeacher}
            userPlan={userPlan}
            requestsRemaining={maxRequests}
            maxRequests={maxRequests}
            onOpenPricing={() => setIsAboutOpen(true)}
            presetTopic={presentationPresetTopic}
          />
        </DeferredSection>

        <FeaturesSection />
        </ErrorBoundary>
      </main>

      <ErrorBoundary fallbackTitle={tr('Ошибка отображения нижней панели', 'Доод самбар харуулахад алдаа гарлаа', 'Footer display error')}>
        <Footer onNavigate={scrollToSection} onOpenAbout={() => setIsAboutOpen(true)} />
      </ErrorBoundary>

      <ErrorBoundary fallbackTitle={tr('Ошибка диалогового окна', 'Харилцах цонхны алдаа', 'Modal dialog error')}>
        <Suspense fallback={null}>
          {selectedDiscovery && (
            <DiscoveryDetailModal
              discovery={selectedDiscovery}
              onClose={() => setSelectedDiscovery(null)}
              isSaved={savedDiscoveryIds.includes(selectedDiscovery.id)}
              onToggleSave={toggleSaveDiscovery}
              onAskAi={(title) => {
                setSelectedDiscovery(null);
                handleOpenAiTeacher(
                  tr(
                    `Объясни подробно научное открытие «${title}» от Первых Принципов.`,
                    `«${title}» шинжлэх ухааны нээлтийг Анхдагч Зарчмаас нь дэлгэрэнгүй тайлбарлаж өгөөч.`,
                    `Explain the scientific discovery "${title}" in depth from First Principles.`
                  )
                );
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
                  tr(
                    'Почему лёгкая тележка разгоняется быстрее тяжёлой, если толкать одинаково? Сразу скажи формулу, мне некогда.',
                    'Хөнгөн тэрэг яагаад хүнд тэрэгнээс илүү хурдан хурдасдаг вэ? Яаралтай байна, томьёог нь шууд хэлээч.',
                    'Why does a light cart accelerate faster than a heavy one under the same push? Just give me the formula quickly.'
                  )
                );
                setAiPresetAttempt(
                  tr(
                    'Наверное, сила равна массе плюс ускорение (F = m + a), потому что чем тяжелее и быстрее, тем больше силы.',
                    'Хүч нь масс дээр хурдатгалыг нэмсэнтэй тэнцүү (F = m + a) байх, учир нь хүнд бөгөөд хурдан байх тусам хүч их байна.',
                    'Maybe force equals mass plus acceleration (F = m + a), because heavier and faster means more force.'
                  )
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
                  hypothesis: tr(
                    'Сила складывается из массы и ускорения: чем больше масса и ускорение, тем больше сумма.',
                    'Хүч нь масс ба хурдатгалын нийлбэрээр тодорхойлогдоно: масс, хурдатгал их байх тусам нийлбэр их байна.',
                    'Force is the sum of mass and acceleration: larger mass and acceleration yield a larger sum.'
                  ),
                  formula: 'F = m + a',
                  reasoning: tr(
                    'По ощущениям массы и ускорения складываются, но размерности я ещё не проверял.',
                    'Мэдрэмжээр масс ба хурдатгал нэмэгддэг мэт, гэхдээ нэгжийн шинжилгээ хийж шалгаагүй байна.',
                    'Intuitively mass and acceleration add together, though I have not checked dimensional consistency yet.'
                  ),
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
                  hypothesis: tr(
                    'При удвоении силы ускорение удваивается, а при удвоении массы уменьшается вдвое: ускорение прямо пропорционально силе и обратно пропорционально массе.',
                    'Хүчийг хоёр дахин нэмэгдүүлэхэд хурдатгал хоёр дахин өсөж, массыг хоёр дахин нэмэгдүүлэхэд хоёр дахин буурна: хурдатгал нь хүчтэй шууд, масстай урвуу хамааралтай.',
                    'Doubling force doubles acceleration while doubling mass halves it: acceleration is directly proportional to force and inversely proportional to mass.'
                  ),
                  formula: 'F = m * a',
                  reasoning: tr(
                    'При F = 0 ускорение равно нулю (тело движется по инерции); размерность кг * м / с^2 = Н; модель верна при постоянной массе и скоростях много меньше скорости света.',
                    'F = 0 үед хурдатгал тэг байна (инерцээр хөдөлнө); нэгж нь кг * м / с^2 = Н; загвар нь тогтмол масстай, гэрлийн хурднаас хамаагүй бага хурдтай үед хүчинтэй.',
                    'At F = 0, acceleration is zero (inertial motion); units are kg * m / s^2 = N; valid for constant mass and speeds far below the speed of light.'
                  ),
                  confidencePercent: 85,
                });
                scrollToSection('cognitive-engine');
              }}
              onRunAct3VerifyMyth={() => {
                setKnowledgePreset({
                  token: Date.now(),
                  tab: 'verify',
                  claimDomain: 'Физика',
                  claim: tr(
                    'Если на тело действует постоянная сила, оно всегда движется с постоянной скоростью.',
                    'Биед тогтмол хүч үйлчилбэл уг бие үргэлж тогтмол хурдаар хөдөлдөг.',
                    'If a constant net force acts on a body, it always moves at constant velocity.'
                  ),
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
      <OfflineBanner />
    </div>
  );
}
