import type { Discovery } from './data/discoveries.ts';
import type { Subject, Lesson } from './data/subjects.ts';
import type { Category } from './data/categories.ts';
import type { PlatformFeature } from './data/features.ts';

export type { Discovery, Subject, Lesson, Category, PlatformFeature };

export type TeacherMode = 'teacher' | 'socrates' | 'examiner' | 'checker' | 'trainer' | 'researcher';

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: string;
  mode?: TeacherMode;
}

export type MaterialFormat = 'presentation' | 'lesson' | 'summary' | 'test' | 'flashcards' | 'explanation';

  | 'theme-dark'
  | 'theme-bento'
  | 'theme-ivory'
  | 'theme-biotech'
  | 'theme-cyber'
  | 'theme-academic'
  | 'theme-nova'
  | 'theme-momentum'
  | 'theme-verdant'
  | 'theme-dynamic'
  | 'theme-pulse'
  | 'theme-executive'
  | 'neuroslide-dark'
  | 'neuroslide-bento'
  | 'neuroslide-ivory'
  | 'neuroslide-biotech'
  | 'neuroslide-cyber'
  | 'neuroslide-academic'
  | 'business-graphic' 
  | 'bento-ui' 
  | 'black-fold' 
  | 'premium-research' 
  | 'rainbow-gradient' 
  | 'electric-red-blue' 
  | 'monochrome' 
  | 'bold-banner' 
  | 'electric-blue' 
  | 'architectural';

export interface ThemeConfig {
  name: string;
  bg: string;
  title: string;
  subtitle: string;
  text: string;
  accent: string;
  isDark: boolean;
  styleDescription?: string;
}

export type PresentationFontFamily = 
  | 'montserrat' 
  | 'playfair' 
  | 'space' 
  | 'jetbrains' 
  | 'jakarta' 
  | 'inter';

export interface FontPairingConfig {
  id: PresentationFontFamily;
  name: string;
  badge: string;
  titleFont: string;
  bodyFont: string;
  description: string;
  previewClass: string;
}

export type SlideTransitionType = 
  | 'morph'
  | 'fade'
  | 'push'
  | 'wipe'
  | 'split'
  | 'reveal'
  | 'zoom'
  | 'cover'
  | 'uncover'
  | 'none';

export type TransitionDirection = 'left' | 'right' | 'top' | 'bottom';

export interface SlideTransitionConfig {
  type: SlideTransitionType;
  duration: number; // in seconds (0.3 - 2.5)
  direction?: TransitionDirection;
  delay?: number;
  easing?: 'ease' | 'ease-in-out' | 'anticipate' | 'spring';
}

export type ElementAnimationType = 
  | 'fade'
  | 'fly'
  | 'slide'
  | 'zoom'
  | 'grow'
  | 'shrink'
  | 'float'
  | 'wipe'
  | 'none';

export type AnimationTrigger = 'on-enter' | 'after-previous' | 'on-click';

export interface ElementAnimationConfig {
  id: string;
  target: 'title' | 'subtitle' | 'image' | 'bullets' | 'fact' | 'notes';
  type: ElementAnimationType;
  direction?: TransitionDirection;
  duration: number;
  delay: number;
  trigger?: AnimationTrigger;
  order: number;
  morphId?: string;
}

export interface MotionDirectorConfig {
  intent: string;
  pace: 'cinematic' | 'dynamic' | 'minimal' | 'academic';
  staggerDelay?: number;
  autoPlayInterval?: number; // seconds (0 = disabled)
}

export interface PresentationSlide {
  slideNumber: number;
  title: string;
  subtitle?: string;
  bulletPoints: string[];
  highlightFact?: string;
  speakerNotes?: string;
  imageUrl?: string;
  imageThumbnailUrl?: string;
  imageProxyUrl?: string;
  backupUrls?: string[];
  imageAuthor?: string;
  imageSource?: string;
  imageTitle?: string;
  layout?: 'hero-split' | 'bento-grid' | 'stat-highlight' | 'chronicle-step' | 'key-concept' | 'timeline-roadmap' | 'metric-cards' | 'comparison-table' | 'process-cycle';
  webSearchQuery?: string;
  searchTerms?: string[];
  visualConcept?: string;
  // Professional Animation & Transition System
  transition?: SlideTransitionConfig;
  elementAnimations?: ElementAnimationConfig[];
  morphId?: string;
  imageMorphId?: string;
}

export interface GeneratedPresentation {
  title: string;
  topic: string;
  template?: TemplateId;
  templateName?: string;
  stylePreset?: string;
  fontFamily?: PresentationFontFamily;
  engine?: string;
  gammaUrl?: string;
  globalAnimationsEnabled?: boolean;
  defaultTransition?: SlideTransitionConfig;
  motionDirector?: MotionDirectorConfig;
  slides: PresentationSlide[];
}

export interface TestQuestion {
  id: number;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface GeneratedTest {
  testTitle: string;
  questions: TestQuestion[];
}

export interface FlashCard {
  id: number;
  front: string;
  back: string;
  hint?: string;
}

export interface GeneratedFlashcards {
  deckTitle: string;
  cards: FlashCard[];
}

export type UserPlan = 'free' | 'pro' | 'ultra';

export interface UserAccount {
  email: string;
  name: string;
  role: 'admin' | 'user';
  plan: 'free' | 'pro' | 'ultra' | 'admin';
}

export interface ServerQuotaInfo {
  userPlan: UserPlan;
  requestsRemaining: number;
  maxRequests: number;
  requestsToday: number;
  isAdmin: boolean;
  hasUsedTrial: boolean;
  subscriptionExpiresAt?: string | null;
  canUseTrialProSlides?: boolean;
}

export interface PlanLimits {
  plan: UserPlan;
  dailyRequestsMax: number;
  dailyRequestsRemaining: number;
  price: number;
  expiresAt?: string;
}

export interface ProblemSolution {
  originalProblem: string;
  identifiedTopic: string;
  stepByStepSolution: Array<{
    stepNumber: number;
    title: string;
    explanation: string;
    mathExpression?: string;
  }>;
  finalAnswer: string;
  tipsAndCommonPitfalls?: string[];
  selfCheckQuestion?: {
    question: string;
    answer: string;
  };
}
