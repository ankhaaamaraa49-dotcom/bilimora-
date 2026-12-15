/**
 * Minor Safety, PII Redaction, and Prompt-Fencing Utilities
 * Protects school learners (especially 5-8th grade) before any text leaves the server,
 * and isolates untrusted student input from AI system instructions.
 */

export interface PiiScrubResult {
  sanitized: string;
  redactedCount: number;
  flaggedCategories: Array<'email' | 'phone' | 'national_id'>;
}

const EMAIL_RE = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;
const PHONE_RE = /(?:(?:\+|00)\d{1,3}[\s.-]?)?(?:\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{2}[\s.-]?\d{2}|\+\d[\d\s()-]{8,16}\d)/g;
const LONG_ID_RE = /\b\d{11,16}\b/g;

export function scrubPiiFromText(rawText: string): PiiScrubResult {
  if (!rawText) {
    return { sanitized: '', redactedCount: 0, flaggedCategories: [] };
  }

  let redactedCount = 0;
  const flagged = new Set<'email' | 'phone' | 'national_id'>();

  let sanitized = rawText.replace(EMAIL_RE, () => {
    redactedCount += 1;
    flagged.add('email');
    return '[EMAIL_REDACTED]';
  });

  sanitized = sanitized.replace(PHONE_RE, (match) => {
    const digits = match.replace(/\D/g, '');
    // Avoid masking pure decimal constants or mathematical expressions without phone formatting
    if (digits.length < 10 || digits.length > 15) return match;
    redactedCount += 1;
    flagged.add('phone');
    return '[PHONE_REDACTED]';
  });

  sanitized = sanitized.replace(LONG_ID_RE, () => {
    redactedCount += 1;
    flagged.add('national_id');
    return '[ID_REDACTED]';
  });

  return {
    sanitized,
    redactedCount,
    flaggedCategories: Array.from(flagged),
  };
}

/**
 * Wraps untrusted learner content inside explicit XML-style delimiters and neutralizes
 * any closing tag injection attempts so system prompts stay isolated from user data.
 */
export function wrapUntrustedStudentAttempt(label: string, content: string): string {
  const safeLabel = label.replace(/[^a-zA-Z0-9_-]/g, '_');
  const escaped = scrubPiiFromText(content).sanitized
    .replace(/<\/student_attempt/gi, '&lt;/student_attempt')
    .replace(/<student_attempt/gi, '&lt;student_attempt');

  return `<student_attempt type="${safeLabel}">\n${escaped.trim()}\n</student_attempt>`;
}

export interface LearnerWellbeingGuidance {
  isMinor: boolean;
  requiresParentalNotice: boolean;
  recommendedSessionLimitMinutes: number;
  restStatus: 'fresh' | 'suggest_break' | 'rest_recommended';
  guidanceMessage: string;
}

export function assessLearnerWellbeing(
  ageCategory?: string,
  activeMinutesToday: number = 0
): LearnerWellbeingGuidance {
  const isJunior = ageCategory === 'school_junior';
  const isSenior = ageCategory === 'school_senior';
  const isMinor = isJunior || isSenior;
  const recommendedSessionLimitMinutes = isJunior ? 25 : isSenior ? 40 : 50;

  let restStatus: LearnerWellbeingGuidance['restStatus'] = 'fresh';
  let guidanceMessage =
    'Ритм занятий в норме. Делай короткие паузы между блоками для закрепления в памяти.';

  if (activeMinutesToday >= recommendedSessionLimitMinutes * 1.4) {
    restStatus = 'rest_recommended';
    guidanceMessage = isJunior
      ? 'Время для отдыха глаз и перезагрузки (10–15 минут без экрана). Продуктивность памяти растёт во время паузы, а не от перегрузки.'
      : 'Длительность сессии превысила рекомендуемый когнитивный цикл. Короткая прогулка или перерыв помогут перевести знания в долговременную память.';
  } else if (activeMinutesToday >= recommendedSessionLimitMinutes) {
    restStatus = 'suggest_break';
    guidanceMessage =
      'Хороший рабочий блок! Заверши текущую мысль и сделай 5-минутную паузу без потери прогресса.';
  }

  return {
    isMinor,
    requiresParentalNotice: isJunior,
    recommendedSessionLimitMinutes,
    restStatus,
    guidanceMessage,
  };
}
