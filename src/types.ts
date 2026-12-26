import type { Discovery } from './data/discoveries.ts';
import type { Subject, Lesson } from './data/subjects.ts';
import type { Category } from './data/categories.ts';
import type { PlatformFeature } from './data/features.ts';

export type { Discovery, Subject, Lesson, Category, PlatformFeature };

export type TeacherMode =
  | 'teacher'
  | 'socrates'
  | 'examiner'
  | 'checker'
  | 'trainer'
  | 'researcher'
  | 'architect'
  | 'debater'
  | 'inventor'
  | 'proof'
  | 'reverse'
  | 'challenge';

export interface ChatVerificationCertificate {
  status: 'verified' | 'si_verified' | 'mismatch' | 'invalid_syntax' | 'incomplete';
  mode: 'equivalence' | 'derivative' | 'dimensions';
  input: string;
  reproChecksum: string;
  steps: string[];
  origin?: 'user_input' | 'assistant_output';
}

export interface ChatResponseEvaluation {
  isSocraticCompliant: boolean;
  hallucinationRisk: 'low' | 'moderate' | 'unverified';
  pedagogicalQualityScore: number;
  notes?: string[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: string;
  mode?: TeacherMode;
  studentAttempt?: string;
  activeAgent?: ActiveAgentMeta;
  verificationCertificates?: ChatVerificationCertificate[];
  orchestrationWarnings?: string[];
  evaluation?: ChatResponseEvaluation;
  imageUrl?: string;
  imageMimeType?: string;
  imagePrompt?: string;
  isStreaming?: boolean;
  finishReason?: string;
  truncated?: boolean;
}

export interface SavedConversationMeta {
  id: string;
  title: string;
  preview: string;
  mode: TeacherMode;
  messageCount: number;
  isResearch?: boolean;
  researchSessionId?: string;
  createdAt: string;
  updatedAt: string;
  source?: 'cloud' | 'local';
}

export type DeepResearchStatus =
  | 'running'
  | 'paused'
  | 'paused_error'
  | 'completed'
  | 'stopped';

export interface DeepResearchRound {
  roundNumber: number;
  lensId: string;
  lensTitle: string;
  startedAt: string;
  completedAt: string;
  durationMs: number;
  summary: string;
  candidateFormula?: string;
  content: string;
}

export interface DeepResearchSession {
  id: string;
  title: string;
  prompt: string;
  lang: 'ru' | 'mn' | 'en';
  targetDurationMinutes: number;
  elapsedActiveMs: number;
  status: DeepResearchStatus;
  currentLensTitle?: string;
  statusMessage?: string;
  roundCount: number;
  maxRounds: number;
  lastError?: string;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
  currentHypothesis?: string;
  currentFormula?: string;
  finalReport?: string;
  rounds: DeepResearchRound[];
}

export type MaterialFormat = 'presentation' | 'lesson' | 'summary' | 'test' | 'flashcards' | 'explanation';

export type TemplateId =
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

export type SlideLayoutType =
  | 'hero-split'
  | 'bento-grid'
  | 'stat-highlight'
  | 'chronicle-step'
  | 'key-concept'
  | 'timeline-roadmap'
  | 'metric-cards'
  | 'comparison-table'
  | 'process-cycle'
  | 'data-chart';

export interface SlideBentoCard {
  title: string;
  body: string;
  metric?: string;
}

export interface SlideTimelineStep {
  period: string;
  title: string;
  detail: string;
}

export interface SlideComparison {
  leftTitle: string;
  leftItems: string[];
  rightTitle: string;
  rightItems: string[];
}

export interface SlideChartData {
  title: string;
  unit?: string;
  chartType?: 'bar' | 'line';
  items: Array<{ label: string; value: number }>;
}

export interface SlideQuote {
  text: string;
  author: string;
}

export interface PresentationSlide {
  slideNumber: number;
  kicker?: string;
  title: string;
  subtitle?: string;
  bulletPoints: string[];
  highlightFact?: string;
  speakerNotes?: string;
  statValue?: string;
  statLabel?: string;
  statContext?: string;
  cards?: SlideBentoCard[];
  timelineSteps?: SlideTimelineStep[];
  comparison?: SlideComparison;
  chartData?: SlideChartData;
  formula?: string;
  quote?: SlideQuote;
  imageUrl?: string;
  imageThumbnailUrl?: string;
  imageProxyUrl?: string;
  backupUrls?: string[];
  imageAuthor?: string;
  imageSource?: string;
  imageTitle?: string;
  layout?: SlideLayoutType;
  webSearchQuery?: string;
  searchTerms?: string[];
  visualConcept?: string;
  // Professional Animation & Transition System
  transition?: SlideTransitionConfig;
  elementAnimations?: ElementAnimationConfig[];
  morphId?: string;
  imageMorphId?: string;
  motionIntent?: string;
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

export interface UserSafetyPolicyClient {
  ageCategory: 'under_13' | 'teen_13_17' | 'adult';
  accountType: 'standard' | 'school';
  schoolDomain?: string;
  parentalConsentStatus: 'not_required' | 'pending' | 'verified';
  parentConsentUpdatedAt?: string;
  chatRetentionDays: number;
  lastPrunedAt?: string;
  aiInteractionAllowed: boolean;
  safeAcademicFilterEnforced: boolean;
  webSearchAllowed: boolean;
  maxDailyMinutesHint: number;
  maskedParentEmail?: string;
}

export interface UserAccount {
  userId?: string;
  email: string;
  name: string;
  nickname?: string;
  preferredLang?: 'ru' | 'mn' | 'en';
  emailVerified?: boolean;
  authProviders?: Array<'password' | 'google' | 'otp'>;
  role: 'admin' | 'user';
  plan: 'free' | 'pro' | 'ultra' | 'admin';
  safetyPolicy?: UserSafetyPolicyClient;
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

// --- Phase 2: Cognitive Engine & Human First Protocol ---
export type CognitiveSkillId =
  | 'logical_reasoning'
  | 'analytical_thinking'
  | 'critical_thinking'
  | 'abstract_thinking'
  | 'mathematical_reasoning'
  | 'problem_solving'
  | 'scientific_reasoning'
  | 'creative_thinking'
  | 'metacognition'
  | 'systems_thinking';

export type ErrorDnaCategory =
  | 'arithmetic'
  | 'algebraic'
  | 'logic'
  | 'condition_understanding'
  | 'formula_application'
  | 'argumentation'
  | 'scientific_assumption';

export interface CognitiveSkillEntry {
  id: CognitiveSkillId;
  name: string;
  description: string;
  level: number;
  tasksCompleted: number;
  history: Array<{ date: string; delta: number; level: number; source: string }>;
  strengths: string[];
  difficulties: string[];
  recommendedExercises: string[];
}

export interface ErrorDnaRecord {
  category: ErrorDnaCategory;
  label: string;
  count: number;
  lastSeenAt: string | null;
  examples: string[];
  remediationTip: string;
}

export interface KnowledgeDecayTopic {
  id: string;
  subject: string;
  topic: string;
  masteryScore: number;
  intervalDays: number;
  repetitions: number;
  lastReviewedAt: string;
  nextReviewAt: string;
}

export interface CognitiveMirrorReport {
  id: string;
  createdAt: string;
  subject: string;
  problemText: string;
  studentApproach: string;
  methodsUsed: string[];
  assumptionsMade: string[];
  validTransitions: string[];
  errorSpots: Array<{ category: ErrorDnaCategory; detail: string; fix: string }>;
  alternativeSolutions: string[];
  improvementPlan: string[];
  skillsImpacted: Array<{ skill: CognitiveSkillId; delta: number }>;
  usedAiHelp: boolean;
}

export interface HumanFirstMetrics {
  selfSolvedCount: number;
  assistedSolvedCount: number;
  directAnswerRequests: number;
  hintsUsedTotal: number;
  reverseLearningSessions: number;
  errorsFoundCount: number;
  transferTasksSolved: number;
  transferTasksAttempted: number;
  argumentationScore: number;
  explanationScore: number;
  independenceRatio: number;
}

export interface LearnerPersonalProfile {
  ageCategory: 'school_junior' | 'school_senior' | 'university' | 'researcher' | 'self_learner';
  currentLevel: 'beginner' | 'intermediate' | 'advanced' | 'olympiad';
  goals: string;
  preferredMethod: 'socratic' | 'examples' | 'formal_proof' | 'practice';
  learningPace: 'measured' | 'standard' | 'intensive';
  interests?: string[];
}

export interface ConfidenceCalibrationSummary {
  avgError: number;
  samples: number;
  avgConfidence?: number;
  avgAccuracy?: number;
  lastSelfConfidence?: number;
  lastActualScore?: number;
}

export interface QualitativeThinkingRow {
  index: number;
  thinkingType: string;
  assessment: string;
  focusTag?: 'strong' | 'developing' | 'priority_drill';
}

export interface UserCognitiveProfile {
  userId: string;
  updatedAt: string;
  personalProfile: LearnerPersonalProfile;
  humanFirst: HumanFirstMetrics;
  skills: Record<CognitiveSkillId, CognitiveSkillEntry>;
  errorDna: Record<ErrorDnaCategory, ErrorDnaRecord>;
  knowledgeDecay: KnowledgeDecayTopic[];
  mirrorHistory: CognitiveMirrorReport[];
  confidenceCalibration?: ConfidenceCalibrationSummary;
  qualitativeAssessment?: QualitativeThinkingRow[];
}

// --- Phases 3–5 Modular Scaling Architecture Contracts & Phase 3/4 Live Types ---
export interface KnowledgeGraphNodeContract {
  id: string;
  subject: string;
  title: string;
  prerequisites: string[];
  unlocks: string[];
}

export interface DiscoveryHypothesisContract {
  id: string;
  field: string;
  problemStatement: string;
  hypothesis: string;
  status: 'proposed' | 'tested' | 'refuted' | 'preliminary';
}

export interface TransferChallenge {
  title: string;
  sourceConcept: string;
  newContext: string;
  problemText: string;
  guidingHint: string;
}

export interface TransferEvaluationResult {
  passed: boolean;
  score: number;
  correctPrincipleTransfer: string[];
  missingLinks: string[];
  nextChallengeHint: string;
}

export interface ReverseLearningEvaluation {
  topic: string;
  clarityScore: number;
  strengths: string[];
  gapsAndMisconceptions: string[];
  boundaryConditionsMissed: string[];
  followUpQuestion: string;
}

export interface ClaimVerificationReport {
  claim: string;
  classification:
    | 'established_law'
    | 'model_dependent'
    | 'unverified_hypothesis'
    | 'contains_error';
  verifiedFacts: string[];
  assumptionsAndBoundaries: string[];
  logicalGaps: string[];
  openQuestions: string[];
  verificationExperiment: string;
}

export interface EcosystemModuleRoadmapStatus {
  phase: 'phase_1_core' | 'phase_2_cognitive' | 'phase_3_knowledge' | 'phase_4_research' | 'phase_5_global';
  title: string;
  implemented: boolean;
  plannedCapabilities: string[];
}

export type AgentDivisionId =
  | 'featured'
  | 'education'
  | 'mathematics'
  | 'science'
  | 'research'
  | 'ai_coding'
  | 'cognitive'
  | 'verification'
  | 'engineering'
  | 'orchestration';

export interface AgentDivisionMeta {
  id: AgentDivisionId;
  code: string;
  titleRu: string;
  titleEn: string;
  divisionName: string;
  description: string;
}

export interface BilimoraAgent {
  id: string;
  name: string;
  divisionId: AgentDivisionId;
  purpose: string;
  defaultMode: TeacherMode;
  recommendedSubject: string;
  systemDirective: string;
  starterPrompt: string;
  keywords: string[];
  featured?: boolean;
}

export interface ActiveAgentMeta {
  id: string;
  name: string;
  divisionId: AgentDivisionId;
  divisionTitle: string;
  routedBy: 'manual' | 'router';
}

// ============================================================================
// 1. Universal Thinking Engine Modalities
// ============================================================================
export type ThinkingModalityId =
  | 'abstract'
  | 'critical'
  | 'logical'
  | 'spatial'
  | 'systems'
  | 'analytical'
  | 'creative'
  | 'scientific'
  | 'metacognition';

export interface ThinkingModalityScore {
  id: ThinkingModalityId;
  nameRu: string;
  nameEn: string;
  level: number; // 0..100
  tasksAttempted: number;
  tasksMastered: number;
  lastPracticedAt: string | null;
  keyStrategies: string[];
  evidenceCount?: number;
  isPreliminary?: boolean;
}

// ============================================================================
// 2. Cognitive Capabilities (Task Dynamics, non-IQ)
// ============================================================================
export type CognitiveCapabilityId =
  | 'memory'
  | 'attention'
  | 'concentration'
  | 'logic'
  | 'abstract_thinking'
  | 'spatial_thinking'
  | 'critical_thinking';

export interface CognitiveCapabilityMetric {
  id: CognitiveCapabilityId;
  nameRu: string;
  nameEn: string;
  score: number; // 0..100
  trend: 'rising' | 'stable' | 'needs_practice';
  history: Array<{ date: string; score: number; taskType: string }>;
  scientificNote: string;
}

// ============================================================================
// 3. Mental Simulation Engine: Pattern Discovery & Formula Derivation
// ============================================================================
export interface SimulationDataPoint {
  inputs: Record<string, number | string>;
  outputs: Record<string, number | string>;
  note?: string;
}

export interface MentalSimulationScenario {
  id: string;
  title: string;
  domain: 'physics' | 'mathematics' | 'algorithms' | 'systems' | 'chemistry';
  description: string;
  coreQuestion: string;
  parameters: Array<{
    name: string;
    label: string;
    unit?: string;
    min: number;
    max: number;
    step: number;
    defaultValue: number;
  }>;
  sampleObservations: SimulationDataPoint[];
  targetPatternHint: string;
  canonicalFormula: string;
  boundaryConditions: string[];
}

export interface FormulaCounterexampleSummary {
  inputs: Record<string, number>;
  observed: number;
  predicted: number;
  relativeErrorPct: number;
}

export interface FormulaCheckSummary {
  validSyntax: boolean;
  parseError?: string;
  variablesUsed: string[];
  matchesAllObservations: boolean;
  maxRelativeErrorPct: number;
  counterexample: FormulaCounterexampleSummary | null;
}

export interface MentalSimulationHypothesis {
  scenarioId: string;
  studentHypothesis: string;
  derivedFormulaCandidate?: string;
  testedScenarios?: SimulationDataPoint[];
  observations?: SimulationDataPoint[];
  confidencePercent?: number;
  reasoningTrace: string;
}

export interface MentalSimulationEvaluation {
  scenarioId: string;
  hypothesisSoundnessScore: number; // 0..100
  patternRecognitionPassed: boolean;
  formulaDerivationQuality: 'exact' | 'proportional_correct' | 'heuristic' | 'needs_revision';
  boundaryChecksPassed: boolean;
  feedback: string[];
  socraticNextPrompt: string;
  modalityImpact: { modality: ThinkingModalityId; delta: number };
  verification?: {
    formulaCheck?: FormulaCheckSummary;
    confidencePercent?: number;
    calibrationNote?: string;
  };
}

// ============================================================================
// 4. Metacognitive Reflection & Bias Detection
// ============================================================================
export interface MetacognitiveReflection {
  reasoningTrace: string;
  identifiedBias?: string;
  chosenStrategy: string;
  alternativeConsidered?: string;
  confidenceScore: number; // 0..100
  reflectionNotes: string;
}

// ============================================================================
// 5. Development Programs: 30 DAYS & 90 DAYS
// ============================================================================
export type ProgramTrack = '30_days' | '90_days';

export interface ProgramDayMission {
  day: number;
  title: string;
  focusModality: ThinkingModalityId;
  goal: string;
  taskType:
    | 'mental_simulation'
    | 'socratic_inquiry'
    | 'counterexample_hunt'
    | 'algorithm_trace'
    | 'metacognitive_reflection';
  targetScenarioId?: string;
  completed: boolean;
  score?: number;
  completedAt?: string;
  reflection?: string;
  timeSpentMinutes?: number;
}

export interface ProgramCheckpoint {
  checkpointDay: number;
  title: string;
  baselineComparison: Record<string, { baseline: number; current: number; delta: number }>;
  summary: string;
  recommendations: string[];
}

export interface DevelopmentProgramState {
  track: ProgramTrack;
  enrolled: boolean;
  startDate: string | null;
  currentDay: number;
  completedDaysCount: number;
  baselineScore: number;
  currentScore: number;
  missions: ProgramDayMission[];
  checkpoints: ProgramCheckpoint[];
}

// ============================================================================
// 6. AMAR LABORATORY — Future Infrastructure Architecture Hooks
// ============================================================================
export interface AmarLaboratorySpec {
  workstationCluster: {
    nodeId: string;
    status: 'ready' | 'planned';
    inferenceEndpoint: string;
    localModels: string[];
  };
  vrChemistryLab: {
    enabled: boolean;
    features: string[];
  };
  roboticsInterface: {
    protocolVersion: string;
    supportedKinematics: string[];
  };
}




