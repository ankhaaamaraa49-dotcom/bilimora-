import { z } from 'zod';
import { HttpError } from '../middleware/security.ts';

export const TEACHER_MODES = [
  'teacher',
  'socrates',
  'examiner',
  'checker',
  'trainer',
  'researcher',
  'architect',
  'debater',
  'inventor',
  'proof',
  'reverse',
  'challenge',
] as const;

export const USER_PLANS = ['free', 'pro', 'ultra'] as const;

export const COGNITIVE_EVENT_TYPES = [
  'self_attempt',
  'hint_used',
  'direct_answer_request',
  'reverse_learning',
  'checker_audit',
  'transfer_attempt',
  'chat_turn',
] as const;

const trimmedEmail = z.string().trim().toLowerCase().email('Некорректный email').max(254);

export const strongPasswordSchema = z
  .string()
  .min(8, 'Пароль должен содержать минимум 8 символов')
  .max(128, 'Пароль слишком длинный')
  .refine(
    (val) => /\p{L}/u.test(val) && /[\d\W_]/u.test(val),
    'Пароль должен содержать хотя бы одну букву и одну цифру или спецсимвол'
  );

export const SUPPORTED_LANGS = ['ru', 'mn', 'en'] as const;
export type SupportedLang = (typeof SUPPORTED_LANGS)[number];

export const nicknameSchema = z
  .string()
  .trim()
  .min(2, 'Никнейм должен содержать минимум 2 символа')
  .max(32, 'Никнейм не должен превышать 32 символа')
  .regex(
    /^[a-zA-Z0-9_.\-а-яА-ЯёЁөӨүҮ]+$/,
    'Никнейм может содержать буквы (RU/MN/EN), цифры, точку, дефис или подчёркивание'
  );

export const authLoginSchema = z.object({
  email: trimmedEmail,
  password: z.string().min(4).max(128).optional(),
  name: z.string().trim().min(1).max(120).optional(),
  nickname: nicknameSchema.optional(),
  preferredLang: z.enum(SUPPORTED_LANGS).optional(),
  mode: z.enum(['login', 'register']).optional(),
  isGoogleAuth: z.boolean().optional(),
  idToken: z.string().min(10).max(8192).optional(),
});

export const authRegisterSchema = z
  .object({
    email: trimmedEmail,
    password: strongPasswordSchema,
    confirmPassword: z.string().min(1, 'Подтвердите пароль').max(128),
    name: z.string().trim().max(120).optional(),
    nickname: nicknameSchema.optional(),
    preferredLang: z.enum(SUPPORTED_LANGS).optional(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Пароли не совпадают',
    path: ['confirmPassword'],
  });

export const authProfileUpdateSchema = z.object({
  name: z.string().trim().min(1, 'Имя не может быть пустым').max(120).optional(),
  nickname: nicknameSchema.optional(),
  preferredLang: z.enum(SUPPORTED_LANGS).optional(),
});

export const authAdminClaimSchema = z
  .object({
    email: trimmedEmail,
    password: strongPasswordSchema,
    confirmPassword: z.string().min(1, 'Подтвердите пароль').max(128).optional(),
    name: z.string().trim().max(120).optional(),
    nickname: nicknameSchema.optional(),
  })
  .refine(
    (data) => data.confirmPassword === undefined || data.password === data.confirmPassword,
    {
      message: 'Пароли не совпадают',
      path: ['confirmPassword'],
    }
  );

export const authVerifyEmailSchema = z
  .object({
    email: trimmedEmail.optional(),
    code: z.string().trim().regex(/^\d{6}$/, 'Код должен состоять из 6 цифр').optional(),
    token: z.string().trim().min(20).max(4096).optional(),
  })
  .refine((data) => Boolean(data.token || (data.email && data.code)), {
    message: 'Укажите 6-значный код подтверждения или ссылку активации',
  });

export const authResendVerificationSchema = z.object({
  email: trimmedEmail,
  lang: z.enum(SUPPORTED_LANGS).optional(),
});

export const authForgotPasswordSchema = z.object({
  email: trimmedEmail,
  lang: z.enum(SUPPORTED_LANGS).optional(),
});

export const authSendTempPasswordSchema = z.object({
  email: trimmedEmail,
  lang: z.enum(SUPPORTED_LANGS).optional(),
});

export const authResetPasswordSchema = z
  .object({
    email: trimmedEmail.optional(),
    code: z.string().trim().regex(/^\d{6}$/, 'Код должен состоять из 6 цифр').optional(),
    token: z.string().trim().min(20).max(4096).optional(),
    newPassword: strongPasswordSchema,
    confirmPassword: z.string().min(1, 'Подтвердите новый пароль').max(128),
  })
  .refine((data) => Boolean(data.token || (data.email && data.code)), {
    message: 'Укажите код сброса из письма или токен восстановления',
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Новый пароль и подтверждение не совпадают',
    path: ['confirmPassword'],
  });

export const authSetPasswordSchema = z.object({
  newPassword: strongPasswordSchema,
  currentPassword: z.string().max(128).optional(),
});

export const authSendCodeSchema = z.object({
  email: trimmedEmail,
  name: z.string().trim().max(120).optional(),
  nickname: nicknameSchema.optional(),
  lang: z.enum(SUPPORTED_LANGS).optional(),
});

export const authVerifyCodeSchema = z.object({
  email: trimmedEmail,
  code: z.string().trim().regex(/^\d{6}$/, 'Код должен состоять из 6 цифр'),
  name: z.string().trim().max(120).optional(),
  nickname: nicknameSchema.optional(),
  preferredLang: z.enum(SUPPORTED_LANGS).optional(),
});

export const userUpgradeSchema = z.object({
  plan: z.enum(USER_PLANS),
  targetUserId: z.string().trim().max(128).optional(),
});

export const safetyConsentSchema = z.object({
  ageCategory: z.enum(['under_13', 'teen_13_17', 'adult']).optional(),
  accountType: z.enum(['standard', 'school']).optional(),
  schoolDomain: z.string().trim().max(120).optional(),
  parentEmail: z.string().trim().toLowerCase().email('Некорректный email родителя').max(254).optional().or(z.literal('')),
  confirmParentalConsent: z.boolean().optional(),
  chatRetentionDays: z.number().int().min(7).max(365).optional(),
});

export const safetyPruneSchema = z.object({
  retentionDaysOverride: z.number().int().min(1).max(365).optional(),
});

export const storageRestoreSchema = z.object({
  dryRun: z.boolean().optional().default(true),
  bundle: z.object({
    bundleVersion: z.literal(1),
    exportedAt: z.string().min(4).max(80),
    schemaVersions: z.record(z.string(), z.number().int().min(1)).optional().default({}),
    files: z
      .array(
        z.object({
          filename: z.string().regex(/^\.server_[a-z0-9_]+\.json$/i),
          sha256: z.string().regex(/^[a-f0-9]{64}$/i),
          sizeBytes: z.number().int().min(0),
          content: z.unknown(),
        })
      )
      .max(20),
    hmacSha256: z.string().regex(/^[a-f0-9]{64}$/i),
  }),
});

export const agiSafetyStopSchema = z.object({
  active: z.boolean(),
  reason: z.string().trim().max(300).optional(),
});

export const agiGravityCycleSchema = z.object({
  heightMeters: z.number().finite().min(0.5).max(250),
  planetGravity: z.number().finite().min(0.5).max(35),
  massKg: z.number().finite().min(0.1).max(100).optional().default(2),
  airDrag: z.boolean().optional().default(false),
  predictedTimeSec: z.number().finite().min(0.05).max(120).optional(),
});

export const chatSchema = z.object({
  message: z.string().trim().min(1, 'Сообщение не может быть пустым').max(80000),
  mode: z.enum(TEACHER_MODES).optional().default('teacher'),
  subject: z.string().trim().max(200).optional(),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'model']),
        parts: z.string().max(120000),
      })
    )
    .max(40)
    .optional()
    .default([]),
  aiVersion: z.string().trim().max(64).optional().default('ultra-3.8'),
  answerStyle: z.enum(['child', 'simple', 'ladder', 'academic', 'deep']).optional().default('simple'),
  deepReasoning: z.boolean().optional().default(false),
  lang: z.string().trim().max(16).optional().default('auto'),
  webSearch: z.boolean().optional().default(false),
  studentAttempt: z.string().max(16000).optional(),
  agentId: z.string().trim().max(80).optional(),
  independenceMode: z.enum(['independent', 'socrates', 'guided', 'demonstration']).optional(),
});

export const drawImageSchema = z.object({
  prompt: z.string().trim().min(2, 'Опишите, что нужно нарисовать').max(1500),
  aspectRatio: z.enum(['1:1', '4:3', '16:9', '3:4', '9:16']).optional().default('1:1'),
  style: z.enum(['illustration', 'diagram', 'concept', 'realistic', 'sketch']).optional().default('illustration'),
  lang: z.string().trim().max(16).optional().default('ru'),
});

export const ttsSchema = z.object({
  text: z.string().trim().min(1, 'Текст для озвучки пуст').max(5000),
  lang: z.string().trim().max(16).optional().default('ru'),
  voiceName: z.enum(['Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr']).optional().default('Charon'),
});

export const generateMaterialSchema = z.object({
  topic: z.string().trim().min(1, 'Тема не указана').max(500),
  format: z
    .enum(['presentation', 'lesson', 'summary', 'test', 'flashcards', 'explanation'])
    .optional()
    .default('presentation'),
  details: z.record(z.string(), z.unknown()).optional().default({}),
  model: z.string().trim().max(80).optional(),
  aiVersion: z.string().trim().max(80).optional(),
  imageStrategy: z.string().trim().max(80).optional(),
  slidesCount: z.number().int().min(1).max(60).optional(),
});

export const regenerateSlideSchema = z.object({
  topic: z.string().trim().min(1).max(500),
  slideNumber: z.number().int().min(1).max(100).optional(),
  slideIndex: z.number().int().min(0).max(100).optional(),
  totalSlides: z.number().int().min(1).max(100).optional().default(8),
  stylePreset: z.string().max(80).optional().default('Академический'),
  templateId: z.string().max(80).optional().default('theme-dark'),
  aiVersion: z.string().max(80).optional(),
});

export const refineSlideSchema = z.object({
  topic: z.string().trim().min(1).max(500),
  slide: z.record(z.string(), z.unknown()),
  instruction: z.string().trim().min(1, 'Укажите инструкцию').max(4000).optional(),
  customInstruction: z.string().max(4000).optional(),
  action: z.enum(['more_detailed', 'simpler', 'more_visual', 'academic', 'custom']).optional(),
  totalSlides: z.number().int().min(1).max(100).optional().default(8),
  stylePreset: z.string().max(80).optional().default('Академический'),
});

export const solveProblemSchema = z
  .object({
    problemText: z.string().trim().max(12000).optional().default(''),
    subject: z.string().max(200).optional().default('Математика / Физика'),
    lang: z.string().max(16).optional().default('ru'),
    solveMode: z
      .enum(['step_by_step', 'verify_attempt', 'theory_and_formula', 'describe_drawing'])
      .optional()
      .default('step_by_step'),
    studentDraft: z.string().trim().max(8000).optional(),
    independenceMode: z.enum(['independent', 'socrates', 'guided', 'demonstration']).optional(),
    imageDataUrl: z
      .string()
      .max(2_400_000, 'Изображение слишком велико (макс. 1.8 МБ)')
      .regex(/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/, 'Поддерживаются только PNG, JPEG или WebP')
      .optional(),
  })
  .refine((data) => Boolean(data.problemText.trim() || data.imageDataUrl), {
    message: 'Введите текст задачи или прикрепите изображение',
    path: ['problemText'],
  });

export const generateQuizSchema = z.object({
  subject: z.string().trim().max(200).optional().default('Общие знания'),
  count: z.number().int().min(1).max(25).optional().default(6),
  difficulty: z.string().trim().max(40).optional().default('средний'),
});

export const juryAnswerSchema = z.object({
  question: z
    .string()
    .trim()
    .min(3, 'Введите вопрос жюри (минимум 3 символа)')
    .max(1200, 'Вопрос слишком длинный (макс. 1200 символов)'),
  category: z
    .enum(['all', 'pedagogy', 'ai_tech', 'science_math', 'methodology', 'security', 'impact'])
    .optional()
    .default('all'),
  liveSnapshot: z
    .object({
      totalSessions: z.number().int().min(0).max(100000).optional(),
      selfSolvedCount: z.number().int().min(0).max(100000).optional(),
      independenceRatio: z.number().min(0).max(100).optional(),
      errorsFoundCount: z.number().int().min(0).max(100000).optional(),
      calibrationSamples: z.number().int().min(0).max(100000).optional(),
      activeSection: z.string().trim().max(80).optional(),
    })
    .optional(),
  history: z
    .array(
      z.object({
        question: z.string().max(400),
        thesis: z.string().max(500),
      })
    )
    .max(5)
    .optional()
    .default([]),
});

export const gmailSendSchema = z.object({
  to: trimmedEmail,
  subject: z.string().trim().min(1).max(300),
  body: z.string().trim().min(1).max(50000),
});

export const socraticStepSchema = z.object({
  topicId: z.string().trim().max(100).optional(),
  problemText: z.string().trim().min(1).max(12000),
  studentInput: z.string().trim().max(12000).optional(),
  studentMessage: z.string().trim().max(12000).optional(),
  action: z
    .enum([
      'ask_initial_question',
      'hint_level_1',
      'hint_level_2',
      'hint_level_3_full',
      'check_student_step',
      'transfer_problem',
      'active_recall',
      'reflection',
    ])
    .optional(),
  history: z
    .array(
      z.object({
        role: z.enum(['student', 'tutor', 'user', 'model']),
        text: z.string().max(12000).optional(),
        parts: z.string().max(12000).optional(),
      })
    )
    .max(40)
    .optional()
    .default([]),
  hintsUsedSoFar: z.number().int().min(0).max(20).optional(),
  hintsUsedCount: z.number().int().min(0).max(20).optional(),
  stepNumber: z.number().int().min(1).max(40).optional().default(1),
  requestedHintLevel: z.number().int().min(0).max(3).optional(),
});

export const pedagogyCompareSchema = z.object({
  topic: z.string().trim().min(1).max(300),
  problem: z.string().trim().min(1).max(6000),
});

export const recordResearchSessionSchema = z.object({
  userId: z.string().trim().max(128).optional(),
  userEmail: trimmedEmail.optional(),
  topicId: z.string().trim().min(1).max(100),
  topicTitle: z.string().trim().min(1).max(300),
  method: z.enum(['socratic_bilimora', 'direct_explanation']),
  isDemonstrationSample: z.boolean().optional().default(false),
  preTestResult: z.object({
    scorePercent: z.number().min(0).max(100),
    correctCount: z.number().int().min(0).max(50),
    totalCount: z.number().int().min(1).max(50),
    timeSeconds: z.number().min(0).max(86400),
    answers: z
      .array(
        z.object({
          questionId: z.number().int(),
          selectedIndex: z.number().int(),
          isCorrect: z.boolean(),
        })
      )
      .max(50),
  }),
  learningPhase: z.object({
    timeSeconds: z.number().min(0).max(86400),
    hintsUsedCount: z.number().int().min(0).max(50),
    independenceScore: z.number().min(0).max(100),
    studentStepsCount: z.number().int().min(0).max(100),
    diagnosedErrors: z
      .array(
        z.object({
          type: z.string().max(120),
          explanation: z.string().max(2000),
        })
      )
      .max(30)
      .default([]),
    activeRecallSubmitted: z.string().max(6000).optional(),
    reflectionText: z.string().max(6000).optional(),
  }),
  postTestResult: z.object({
    scorePercent: z.number().min(0).max(100),
    correctCount: z.number().int().min(0).max(50),
    totalCount: z.number().int().min(1).max(50),
    timeSeconds: z.number().min(0).max(86400),
    transferTaskSolved: z.boolean(),
    answers: z
      .array(
        z.object({
          questionId: z.number().int(),
          selectedIndex: z.number().int(),
          isCorrect: z.boolean(),
        })
      )
      .max(50),
  }),
  deltaScorePercent: z.number().min(-100).max(100).optional(),
});

export const predictiveQuerySchema = z.object({
  query: z.string().trim().min(1, 'Пустой запрос').max(4000),
  language: z.enum(['ru', 'mn']).optional().default('ru'),
  strategy: z.enum(['C_HYBRID_PREGEN', 'B_EXACT_CACHE', 'A_REALTIME_LLM']).optional().default('C_HYBRID_PREGEN'),
  userEmail: z.string().optional(),
});

export const predictiveBenchmarkSchema = z.object({
  queries: z.array(z.string().trim().min(1).max(1000)).max(20).optional(),
});

export const knowledgeVerifySchema = z.object({
  claim: z.string().trim().min(3, 'Укажите утверждение для проверки').max(6000),
  domain: z.string().trim().max(200).optional(),
  nodeTitle: z.string().trim().max(200).optional(),
  lang: z.string().trim().max(16).optional().default('ru'),
});

export const cognitivePersonalProfileSchema = z.object({
  userId: z.string().trim().max(128).optional(),
  personalProfile: z.object({
    ageCategory: z
      .enum(['school_junior', 'school_senior', 'university', 'researcher', 'self_learner'])
      .optional(),
    currentLevel: z.enum(['beginner', 'intermediate', 'advanced', 'olympiad']).optional(),
    goals: z.string().max(1000).optional(),
    preferredMethod: z.enum(['socratic', 'examples', 'formal_proof', 'practice']).optional(),
    learningPace: z.enum(['measured', 'standard', 'intensive']).optional(),
    interests: z.array(z.string().trim().min(1).max(40)).max(10).optional(),
  }),
});

export const cognitiveEventSchema = z.object({
  userId: z.string().trim().max(128).optional(),
  eventType: z.enum(COGNITIVE_EVENT_TYPES),
  mode: z.string().max(64).optional(),
  subject: z.string().max(120).optional(),
  topic: z.string().max(240).optional(),
  hintsUsed: z.number().int().min(0).max(50).optional(),
  hasStudentAttempt: z.boolean().optional(),
  foundErrors: z.number().int().min(0).max(50).optional(),
  transferSolved: z.boolean().optional(),
  rubricScore: z.number().min(0).max(100).optional(),
  skillsBoost: z.record(z.string(), z.number().min(-25).max(25)).optional(),
});

export const cognitiveMirrorSchema = z.object({
  userId: z.string().trim().max(128).optional(),
  subject: z.string().trim().max(120).optional().default('Математика / Физика'),
  problemText: z.string().trim().min(1, 'Условие задачи обязательно').max(10000),
  studentSolution: z.string().trim().min(1).max(12000).optional(),
  studentApproach: z.string().trim().min(1).max(12000).optional(),
  usedAiHelp: z.boolean().optional().default(false),
});

export const cognitiveErrorDrillSchema = z.object({
  userId: z.string().trim().max(128).optional(),
  subject: z.string().trim().max(120).optional().default('Физика и математика'),
  errorCategory: z
    .enum([
      'arithmetic',
      'algebraic',
      'logic',
      'condition_understanding',
      'formula_application',
      'argumentation',
      'scientific_assumption',
    ])
    .optional(),
  focusCategory: z
    .enum([
      'arithmetic',
      'algebraic',
      'logic',
      'condition_understanding',
      'formula_application',
      'argumentation',
      'scientific_assumption',
    ])
    .optional(),
});

export const cognitiveDecayReviewSchema = z.object({
  userId: z.string().trim().max(128).optional(),
  topicOrId: z.string().trim().max(240).optional(),
  topicId: z.string().trim().max(120).optional(),
  topic: z.string().trim().max(240).optional(),
  subject: z.string().trim().max(120).optional().default('Общие науки'),
  qualityScore: z.number().min(0).max(100).optional(),
  quality: z.number().min(0).max(100).optional(),
});

export const cognitiveTransferGenSchema = z.object({
  userId: z.string().trim().max(128).optional(),
  sourceTopic: z.string().trim().max(200).optional(),
  sourceConcept: z.string().trim().max(200).optional(),
  subject: z.string().trim().max(120).optional(),
});

export const cognitiveTransferEvalSchema = z.object({
  userId: z.string().trim().max(128).optional(),
  sourceConcept: z.string().trim().max(300).optional().default('Научный принцип'),
  problemText: z.string().trim().min(1).max(6000).optional(),
  challengePrompt: z.string().trim().min(1).max(6000).optional(),
  studentSolution: z.string().trim().min(1, 'Введите решение задачи').max(12000),
});

export const cognitiveReverseEvalSchema = z.object({
  userId: z.string().trim().max(128).optional(),
  topic: z.string().trim().min(1).max(300),
  studentExplanation: z.string().trim().min(1, 'Напишите своё объяснение темы').max(12000),
});

export const mentalSimulationRunSchema = z.object({
  scenarioId: z.string().trim().min(1).max(100),
  inputs: z.record(
    z.string(),
    z.number().finite('Параметры симуляции должны быть конечными числами')
  ),
  noisySensors: z.boolean().optional().default(false),
});

export const mentalSimulationHypothesisSchema = z.object({
  scenarioId: z.string().trim().min(1).max(100),
  studentHypothesis: z.string().trim().min(1, 'Сформулируйте свою гипотезу').max(4000),
  derivedFormulaCandidate: z.string().trim().max(1000).optional(),
  reasoningTrace: z.string().trim().min(1, 'Опишите ход мыслей и наблюдений').max(6000),
  confidencePercent: z.number().min(0).max(100).optional(),
  observations: z
    .array(
      z.object({
        inputs: z.record(z.string(), z.union([z.number().finite(), z.string()])),
        outputs: z.record(z.string(), z.union([z.number().finite(), z.string()])),
      })
    )
    .max(20)
    .optional(),
});

export const thinkingLoopSchema = z.object({
  taskTitle: z.string().trim().min(1).max(200),
  modality: z.enum([
    'abstract',
    'critical',
    'logical',
    'spatial',
    'systems',
    'analytical',
    'creative',
    'scientific',
    'metacognition',
  ]),
  studentReasoning: z.string().trim().min(1).max(6000),
  hintsUsed: z.number().int().min(0).max(10).optional().default(0),
  isSelfSolved: z.boolean().optional().default(true),
  reflection: z
    .object({
      reasoningTrace: z.string().trim().max(4000),
      identifiedBias: z.string().trim().max(200).optional(),
      chosenStrategy: z.string().trim().max(200),
      alternativeConsidered: z.string().trim().max(200).optional(),
      confidenceScore: z.number().min(0).max(100).optional().default(80),
      reflectionNotes: z.string().trim().max(2000).optional().default(''),
    })
    .optional(),
});

export const programCompleteDaySchema = z.object({
  day: z.number().int().min(1).max(90),
  score: z.number().min(0).max(100).optional().default(85),
  reflection: z.string().trim().max(4000).optional(),
  timeSpentMinutes: z.number().int().min(1).max(480).optional(),
});

export const INDEPENDENCE_MODES = ['independent', 'socrates', 'guided', 'demonstration'] as const;

export const TRANSFER_PRINCIPLES = [
  'exponential_half_life',
  'invariant_momentum',
  'marginal_optimum',
  'graph_degree_parity',
] as const;

export const TRANSFER_VARIANTS = [
  'familiar_practice',
  'reworded_context',
  'cross_domain',
  'extra_constraint',
  'incomplete_data',
] as const;

export const reasoningVerifySchema = z.object({
  userId: z.string().trim().max(128).optional(),
  problemStatement: z.string().trim().max(4000).optional().default(''),
  givenContext: z.string().trim().max(3000).optional().default(''),
  solutionText: z.string().trim().min(1, 'Введите хотя бы один шаг рассуждения').max(16000),
  statedConfidencePct: z.number().min(0).max(100).nullable().optional(),
  recordCalibration: z.boolean().optional().default(false),
});

export const independenceSessionSchema = z.object({
  userId: z.string().trim().max(128).optional(),
  topic: z.string().trim().min(1).max(160),
  mode: z.enum(INDEPENDENCE_MODES),
  startedIndependently: z.boolean().optional().default(true),
  hintsCount: z.number().int().min(0).max(50).optional().default(0),
  hintTypesUsed: z
    .array(z.enum(['conceptual', 'structural', 'worked_step', 'demonstration']))
    .max(20)
    .optional()
    .default([]),
  continuedWithoutFurtherHelp: z.boolean().optional().default(true),
  selfDetectedErrors: z.number().int().min(0).max(20).optional().default(0),
  selfCorrected: z.boolean().optional().default(false),
  explanationQualityScore: z.number().min(0).max(100).nullable().optional().default(null),
  solvedUnfamiliarTask: z.boolean().optional().default(false),
  transferredAcrossDomain: z.boolean().optional().default(false),
  solvedSuccessfully: z.boolean().optional().default(false),
});

export const independenceActionCheckSchema = z.object({
  mode: z.enum(INDEPENDENCE_MODES),
  requestedAction: z.enum(['ask_hint', 'show_solution', 'verify_attempt']),
});

export const independenceModeSetSchema = z.object({
  userId: z.string().trim().max(128).optional(),
  mode: z.enum(INDEPENDENCE_MODES).nullable(),
});

export const transferGenerateParametricSchema = z.object({
  userId: z.string().trim().max(128).optional(),
  principleId: z.enum(TRANSFER_PRINCIPLES).optional().default('exponential_half_life'),
  variantKind: z.enum(TRANSFER_VARIANTS).optional().default('cross_domain'),
  difficulty: z.union([z.literal(1), z.literal(2), z.literal(3)]).optional(),
  seed: z.number().int().min(0).max(2_000_000_000).optional(),
});

export const transferSubmitAttemptSchema = z.object({
  userId: z.string().trim().max(128).optional(),
  taskId: z.string().trim().min(3, 'Идентификатор задачи обязателен').max(120),
  answerText: z.string().trim().min(1, 'Введите ответ или вывод о неполноте данных').max(1000),
  explanationText: z.string().trim().max(2000).optional().default(''),
  usedHint: z.boolean().optional().default(false),
  independenceMode: z.enum(INDEPENDENCE_MODES).optional(),
});

export function validateInput<T>(schema: z.ZodType<T>, rawBody: unknown): T {
  const parsed = schema.safeParse(rawBody);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    throw new HttpError(
      400,
      firstIssue?.message || 'Некорректные входные данные запроса',
      'VALIDATION_ERROR',
      parsed.error.issues.map((i) => ({
        path: i.path.join('.'),
        message: i.message,
      }))
    );
  }
  return parsed.data;
}
