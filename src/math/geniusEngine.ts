/**
 * Bilimora Genius Forge — Evidence-Based Scientific Mastery Engine.
 *
 * Implements real cognitive science & statistical algorithms without fake IQ numbers:
 * 1. Bayesian Knowledge Tracing (BKT) per scientific reasoning skill.
 * 2. Brier Score & Calibration Gap (reliability diagram bins) measuring epistemic calibration.
 * 3. Deterministic CAS/SI formula verification via src/math/casVerifier.ts.
 * 4. SM-2-inspired spaced transfer scheduling targeting weakest mastery × due interval.
 */

import { verifyFormulaOrEquation, type VerificationCertificate } from './casVerifier.ts';

export type GeniusSkillId =
  | 'first_principles'
  | 'dimensional_intuition'
  | 'falsification'
  | 'symbolic_rigor'
  | 'cross_domain_transfer';

export interface LocalizedText {
  ru: string;
  mn: string;
  en: string;
}

export interface BktParams {
  pL0: number; // initial mastery prior
  pT: number; // transition (learning) probability
  pG: number; // guess probability
  pS: number; // slip probability
}

export interface SkillMasteryState {
  id: GeniusSkillId;
  pL: number; // current posterior P(mastered) in (0, 1)
  attempts: number;
  correct: number;
  lastUpdatedAt: string | null;
}

export interface GeniusChallengeBase {
  id: string;
  skill: GeniusSkillId;
  difficulty: 1 | 2 | 3; // 1 = foundational, 2 = olympiad, 3 = research
  domain: 'physics' | 'math' | 'biology' | 'systems' | 'chemistry';
  title: LocalizedText;
  prompt: LocalizedText;
  firstPrinciplesHint: LocalizedText;
  explanation: LocalizedText;
  modelLimitNote: LocalizedText;
}

export interface FormulaGeniusChallenge extends GeniusChallengeBase {
  kind: 'formula';
  verifyMode: 'dimensions' | 'equivalence' | 'derivative';
  placeholder: string;
  exampleAnswer: string;
  /** Expected lhs=rhs prefix when user enters only RHS, or full equation */
  expectedPrefix?: string;
  expectedTargetExpr?: string;
  unitOverrides?: Record<string, string>;
}

export interface ChoiceGeniusChallenge extends GeniusChallengeBase {
  kind: 'choice';
  options: Array<{
    id: string;
    label: LocalizedText;
    isCorrect: boolean;
    trapDiagnosis: LocalizedText;
  }>;
}

export type GeniusChallenge = FormulaGeniusChallenge | ChoiceGeniusChallenge;

export interface GeniusAttemptRecord {
  id: string;
  timestamp: string;
  challengeId: string;
  skill: GeniusSkillId;
  correct: boolean;
  confidencePct: number; // 50..100
  brierTerm: number; // (p - y)^2
  usedHint: boolean;
  pLBefore: number;
  pLAfter: number;
  submittedValue: string;
  checksum?: string;
}

export interface ReviewScheduleEntry {
  challengeId: string;
  streak: number;
  intervalHours: number;
  nextDueAt: string;
}

export interface GeniusForgeState {
  version: 1;
  skills: Record<GeniusSkillId, SkillMasteryState>;
  attempts: GeniusAttemptRecord[];
  schedule: Record<string, ReviewScheduleEntry>;
}

export interface CalibrationBin {
  label: string;
  minPct: number;
  maxPct: number;
  count: number;
  meanConfidence: number; // 0..1
  meanAccuracy: number; // 0..1
}

export interface CalibrationMetrics {
  sampleCount: number;
  brierScore: number | null; // 0 = perfect, 0.25 = uninformative coin-flip at 50%
  meanConfidence: number | null; // 0..1
  meanAccuracy: number | null; // 0..1
  calibrationGap: number | null; // confidence - accuracy (+ = overconfident, - = underconfident)
  status: 'insufficient_data' | 'well_calibrated' | 'overconfident' | 'underconfident';
  bins: CalibrationBin[];
}

export const GENIUS_SKILLS_META: Record<
  GeniusSkillId,
  { id: GeniusSkillId; title: LocalizedText; short: LocalizedText; desc: LocalizedText; bkt: BktParams }
> = {
  first_principles: {
    id: 'first_principles',
    title: {
      ru: 'Вывод из первых принципов',
      mn: 'Анхдагч зарчмаар гаргах',
      en: 'First-Principles Derivation',
    },
    short: { ru: 'Принципы', mn: 'Зарчим', en: 'Principles' },
    desc: {
      ru: 'Сведение задачи к базовым законам сохранения и инвариантам вместо заучивания.',
      mn: 'Цээжлэхийн оронд суурь хууль, инвариантаас бодлогыг задлан гаргах.',
      en: 'Reducing problems to conservation laws and invariants instead of rote formulas.',
    },
    bkt: { pL0: 0.2, pT: 0.16, pG: 0.1, pS: 0.1 },
  },
  dimensional_intuition: {
    id: 'dimensional_intuition',
    title: {
      ru: 'Размерностная интуиция СИ',
      mn: 'СИ хэмжээсийн мэдрэмж',
      en: 'SI Dimensional Intuition',
    },
    short: { ru: 'СИ / Масштаб', mn: 'СИ / Масштаб', en: 'SI / Scaling' },
    desc: {
      ru: 'Мгновенная проверка законов через вектор размерностей [M, L, T, I, Θ, N, J] и скейлинг.',
      mn: '[M, L, T, I, Θ, N, J] хэмжээсийн вектороор хуулийг шууд шалгах.',
      en: 'Instant validation of scaling laws using SI base dimension vectors.',
    },
    bkt: { pL0: 0.25, pT: 0.18, pG: 0.08, pS: 0.08 },
  },
  falsification: {
    id: 'falsification',
    title: {
      ru: 'Фальсификация (метод Поппера)',
      mn: 'Няцаалт (Попперын арга)',
      en: 'Popperian Falsification',
    },
    short: { ru: 'Фальсификация', mn: 'Няцаалт', en: 'Falsification' },
    desc: {
      ru: 'Поиск скрытых допущений, контрпримеров и границ, где формула перестаёт работать.',
      mn: 'Томьёо үйлчлэхээ болих далд таамаг, сөрөг жишээг олох.',
      en: 'Exposing hidden assumptions, counterexamples, and model breakdown limits.',
    },
    bkt: { pL0: 0.2, pT: 0.15, pG: 0.22, pS: 0.1 },
  },
  symbolic_rigor: {
    id: 'symbolic_rigor',
    title: {
      ru: 'Символьная строгость (CAS)',
      mn: 'Тэмдэгт нарийвчлал (CAS)',
      en: 'Symbolic Rigor (CAS)',
    },
    short: { ru: 'Символьный анализ', mn: 'Тэмдэгт шинжилгээ', en: 'Symbolic' },
    desc: {
      ru: 'Тождественность выражений, производные и доказательство без алгебраических ошибок.',
      mn: 'Илэрхийллийн тэнцүү байдал ба уламжлалын яг шалгалт.',
      en: 'Exact algebraic equivalence and symbolic differentiation checked via AST.',
    },
    bkt: { pL0: 0.2, pT: 0.17, pG: 0.05, pS: 0.1 },
  },
  cross_domain_transfer: {
    id: 'cross_domain_transfer',
    title: {
      ru: 'Кросс-доменный перенос',
      mn: 'Салбар дамнасан шилжилт',
      en: 'Cross-Domain Homology',
    },
    short: { ru: 'Гомология', mn: 'Гомологи', en: 'Transfer' },
    desc: {
      ru: 'Распознавание одного и того же уравнения в физике, биологии, цепях и экономике.',
      mn: 'Физик, биологи, хэлхээн дэх ижил тэгшитгэлийг таних.',
      en: 'Recognizing isomorphic equations across physics, biology, circuits, and economics.',
    },
    bkt: { pL0: 0.18, pT: 0.15, pG: 0.22, pS: 0.1 },
  },
};

export const GENIUS_SKILL_ORDER: GeniusSkillId[] = [
  'first_principles',
  'dimensional_intuition',
  'falsification',
  'symbolic_rigor',
  'cross_domain_transfer',
];

export const GENIUS_CHALLENGES: GeniusChallenge[] = [
  {
    id: 'si_pendulum_scaling',
    kind: 'formula',
    verifyMode: 'dimensions',
    skill: 'dimensional_intuition',
    difficulty: 1,
    domain: 'physics',
    title: {
      ru: 'Период маятника из размерностей',
      mn: 'Дүүжингийн үеийг хэмжээсээс гаргах',
      en: 'Pendulum Period via Dimensions',
    },
    prompt: {
      ru: 'Не вспоминая учебник, составь формулу периода T математического маятника через длину L и ускорение свободного падения g (масса m сокращается). Введи полное уравнение с T = ...',
      mn: 'Сурах бичиг сөхөлгүйгээр математик дүүжингийн үе T-г урт L ба хурдатгал g-ээр илэрхийл (T = ...).',
      en: 'Without memorizing, construct the SI-valid equation for simple pendulum period T using length L and gravity g (enter T = ...).',
    },
    placeholder: 'T = 2*pi*sqrt(L/g)',
    exampleAnswer: 'T = 2*pi*sqrt(L/g)',
    expectedPrefix: 'T =',
    firstPrinciplesHint: {
      ru: 'Размерность T — [s], L — [m], g — [m/s²]. Какая комбинация L и g даст [s]?',
      mn: 'T нь [s], L нь [m], g нь [m/s²]. Ямар хослол [s] өгөх вэ?',
      en: 'T is [s], L is [m], g is [m/s^2]. Which ratio of L and g yields [s]?',
    },
    explanation: {
      ru: 'Отношение L/g имеет размерность [m] / [m/s²] = [s²], поэтому корень √(L/g) — единственный масштаб времени. Точный коэффициент 2π возникает из решения уравнения малых колебаний.',
      mn: 'L/g нь [s²] хэмжээстэй тул √(L/g) нь цагийн цорын ганц масштаб. 2π коэффициент нь бага хэлбэлзлийн тэгшитгэлээс гардаг.',
      en: 'L/g carries units [s^2], so sqrt(L/g) is the unique time scale; 2π comes from integrating the small-angle harmonic equation.',
    },
    modelLimitNote: {
      ru: 'Размерностный анализ не фиксирует безразмерную константу 2π и предполагает малый угол θ ≪ 1 рад.',
      mn: 'Хэмжээсийн шинжилгээ 2π тогтмолыг тогтоохгүй ба бага өнцөг θ ≪ 1 рад гэж үздэг.',
      en: 'Dimensional analysis cannot fix the dimensionless 2π factor and assumes small angles θ ≪ 1 rad.',
    },
  },
  {
    id: 'si_kinetic_energy',
    kind: 'formula',
    verifyMode: 'dimensions',
    skill: 'first_principles',
    difficulty: 1,
    domain: 'physics',
    title: {
      ru: 'Кинетическая энергия (размерность + работа)',
      mn: 'Кинетик энерги (хэмжээс ба ажил)',
      en: 'Kinetic Energy Scaling',
    },
    prompt: {
      ru: 'Выведи и введи уравнение кинетической энергии E тела массы m со скоростью v (проверяется точная размерность Дж = кг·м²/с²).',
      mn: 'Масс m, хурд v-тэй биеийн кинетик энерги E-ийн томьёог оруул (Ж = кг·м²/с²).',
      en: 'Write the equation for kinetic energy E of mass m moving at speed v (verified against SI Joules = kg·m²/s²).',
    },
    placeholder: 'E = m*v^2/2',
    exampleAnswer: 'E = m*v^2/2',
    expectedPrefix: 'E =',
    firstPrinciplesHint: {
      ru: 'Работа силы W = F·s = m·a·s. При равноускоренном разгоне v² = 2·a·s → a·s = v²/2.',
      mn: 'Хүчний ажил W = F·s = m·a·s. Хурдатгалт хөдөлгөөнд v² = 2·a·s.',
      en: 'Work W = F·s = m·a·s. From v² = 2·a·s, substitute a·s = v²/2.',
    },
    explanation: {
      ru: 'Квадратичная зависимость от скорости означает, что удвоение скорости требует в 4 раза большего тормозного пути и энергии.',
      mn: 'Хурднаас квадрат хамаарах тул хурдыг 2 дахин өсгөхөд тоормосны зам 4 дахин уртасна.',
      en: 'Quadratic velocity scaling means doubling speed quadruples required stopping energy and braking distance.',
    },
    modelLimitNote: {
      ru: 'Нерелятивистское приближение: работает при v ≪ c (при v → c требуется E = (γ − 1)mc²).',
      mn: 'Релятивист бус дөхөлт: v ≪ c үед л үйлчилнэ.',
      en: 'Non-relativistic limit: valid for v ≪ c.',
    },
  },
  {
    id: 'si_escape_velocity',
    kind: 'formula',
    verifyMode: 'dimensions',
    skill: 'first_principles',
    difficulty: 2,
    domain: 'physics',
    title: {
      ru: 'Вторая космическая скорость',
      mn: 'Хоёрдугаар сансрын хурд',
      en: 'Escape Velocity Derivation',
    },
    prompt: {
      ru: 'Приравняй кинетическую энергию (m·v²/2) к гравитационной потенциальной (G·M·m/r) и запиши формулу второй космической скорости v = ...',
      mn: 'Кинетик энерги (m·v²/2)-ийг татах орны потенциал (G·M·m/r)-тай тэнцүүлж v = ... томьёог оруул.',
      en: 'Equate kinetic energy m*v^2/2 to gravitational potential G*M*m/r and write escape velocity v = ...',
    },
    placeholder: 'v = sqrt(2*G*M/r)',
    exampleAnswer: 'v = sqrt(2*G*M/r)',
    expectedPrefix: 'v =',
    firstPrinciplesHint: {
      ru: 'Масса космического корабля m сокращается с обеих сторон! Остаётся v² = 2·G·M / r.',
      mn: 'Хөлгийн масс m хоёр талаас хураагдана. v² = 2·G·M / r үлдэнэ.',
      en: 'Spacecraft mass m cancels from both sides, leaving v^2 = 2*G*M/r.',
    },
    explanation: {
      ru: 'Символьная проверка СИ подтверждает: [G·M/r] = (m³/(kg·s²))·kg/m = m²/s², корень даёт [m/s] — скорость отрыва не зависит от массы спутника.',
      mn: 'СИ шалгалтаар [G·M/r] = м²/с² тул хөлгийн массаас үл хамаарна.',
      en: 'SI check confirms [G*M/r] = m²/s², whose square root is m/s — independent of spacecraft mass.',
    },
    modelLimitNote: {
      ru: 'Без учёта сопротивления атмосферы и вращения планеты.',
      mn: 'Агаар мандлын эсэргүүцэл, гаригийн эргэлтийг тооцоогүй.',
      en: 'Neglects atmospheric drag and planetary rotation boost.',
    },
  },
  {
    id: 'cas_chain_rule',
    kind: 'formula',
    verifyMode: 'derivative',
    skill: 'symbolic_rigor',
    difficulty: 2,
    domain: 'math',
    title: {
      ru: 'Цепное правило без подсказки',
      mn: 'Давхар функцийн уламжлал',
      en: 'Chain Rule Symbolic Proof',
    },
    prompt: {
      ru: 'Вычисли производную d/dx(sin(x^2)) и запиши полное равенство d/dx(sin(x^2)) = ... (проверяется точным символьным AST-дифференцированием).',
      mn: 'd/dx(sin(x^2)) уламжлалыг олж d/dx(sin(x^2)) = ... хэлбэрээр оруул.',
      en: 'Compute d/dx(sin(x^2)) and enter the full equation (checked by our exact symbolic AST differentiator).',
    },
    placeholder: 'd/dx(sin(x^2)) = 2*x*cos(x^2)',
    exampleAnswer: 'd/dx(sin(x^2)) = 2*x*cos(x^2)',
    expectedTargetExpr: 'd/dx(sin(x^2))',
    firstPrinciplesHint: {
      ru: 'Сначала дифференцируй внешнюю функцию sin(u) → cos(u), затем умножь на u′ = d/dx(x²).',
      mn: 'Эхлээд гадаад функц sin(u)-г, дараа нь дотоод x²-ийн уламжлалыг үржүүл.',
      en: 'Differentiate outer sin(u) to cos(u), then multiply by inner derivative du/dx = 2*x.',
    },
    explanation: {
      ru: 'AST-верификатор дифференцирует дерево выражения и сравнивает твой ответ в 32 детерминированных точках — любая пропущенная двойка или x мгновенно ловится контрпримером.',
      mn: 'AST шалгагч уламжлалыг бодоод 32 цэг дээр харьцуулж алдааг сөрөг жишээгээр илрүүлдэг.',
      en: 'The AST verifier differentiates symbolically and tests equivalence across 32 deterministic points, exposing missing factors immediately.',
    },
    modelLimitNote: {
      ru: 'Численная проверка подтверждает совпадение на вещественной оси, не заменяя формальный вывод в точках разрыва.',
      mn: 'Тоон шалгалт нь тасархай цэгээс бусад бодит тэнхлэг дээрх тэнцүү байдлыг батална.',
      en: 'Multipoint equivalence verifies real-domain agreement outside singularities.',
    },
  },
  {
    id: 'cas_exp_product',
    kind: 'formula',
    verifyMode: 'derivative',
    skill: 'symbolic_rigor',
    difficulty: 3,
    domain: 'math',
    title: {
      ru: 'Произведение и экспонента',
      mn: 'Үржвэр ба экспонентийн уламжлал',
      en: 'Product Rule with Exponential',
    },
    prompt: {
      ru: 'Найди производную d/dx(x^2 * exp(x)) и введи полное равенство d/dx(x^2 * exp(x)) = ...',
      mn: 'd/dx(x^2 * exp(x)) уламжлалыг олж тэгшитгэл хэлбэрээр оруул.',
      en: 'Find d/dx(x^2 * exp(x)) and enter the full equality.',
    },
    placeholder: 'd/dx(x^2*exp(x)) = (2*x + x^2)*exp(x)',
    exampleAnswer: 'd/dx(x^2*exp(x)) = (2*x + x^2)*exp(x)',
    expectedTargetExpr: 'd/dx(x^2*exp(x))',
    firstPrinciplesHint: {
      ru: 'Правило произведения: (u·v)′ = u′·v + u·v′. Можно вынести exp(x) за скобки.',
      mn: 'Үржвэрийн дүрэм: (u·v)′ = u′·v + u·v′.',
      en: 'Product rule: (u*v)\' = u\'*v + u*v\'. Factor out exp(x).',
    },
    explanation: {
      ru: 'Любая алгебраически эквивалентная запись — 2*x*exp(x) + x^2*exp(x) или x*(2+x)*exp(x) — будет признана верной благодаря проверке эквивалентности AST.',
      mn: 'Аль ч эквивалент бичлэгийг (жишээ нь 2*x*exp(x)+x^2*exp(x)) AST зөв гэж хүлээн авна.',
      en: 'Any algebraically equivalent form (e.g., 2*x*exp(x) + x^2*exp(x) or x*(2+x)*exp(x)) passes AST equivalence.',
    },
    modelLimitNote: {
      ru: 'Используй стандартные символы: exp(x), *, ^, скобки.',
      mn: 'exp(x), *, ^, хаалт ашиглана уу.',
      en: 'Use standard syntax: exp(x), *, ^, and parentheses.',
    },
  },
  {
    id: 'cas_binomial_identity',
    kind: 'formula',
    verifyMode: 'equivalence',
    skill: 'symbolic_rigor',
    difficulty: 1,
    domain: 'math',
    title: {
      ru: 'Тождественность разности кубов',
      mn: 'Кубын ялгаврын адилтгал',
      en: 'Difference of Cubes Identity',
    },
    prompt: {
      ru: 'Разложи x^3 - 1 на множители и введи полное тождество x^3 - 1 = ... (частая ошибка — знак в среднем члене!).',
      mn: 'x^3 - 1 илэрхийллийг үржигдэхүүнд задалж x^3 - 1 = ... хэлбэрээр оруул.',
      en: 'Factor x^3 - 1 completely and enter the identity (watch the middle sign!).',
    },
    placeholder: 'x^3 - 1 = (x - 1)*(x^2 + x + 1)',
    exampleAnswer: 'x^3 - 1 = (x - 1)*(x^2 + x + 1)',
    expectedPrefix: 'x^3 - 1 =',
    firstPrinciplesHint: {
      ru: 'При подстановке x = 1 скобка (x−1) обнуляет выражение; при раскрытии перекрёстные члены +x² и −x² должны взаимно уничтожиться.',
      mn: 'Задлахад +x² ба −x² хоорондоо устаж алга болох ёстой.',
      en: 'Expanding must cancel the +x² and -x² cross terms cleanly.',
    },
    explanation: {
      ru: 'У квадратного трёхчлена (x² + x + 1) дискриминант D = −3 < 0, поэтому над ℝ разложение необратимо (его корни — комплексные корни из единицы).',
      mn: 'x² + x + 1 нь D = −3 < 0 тул бодит тооны олонлогт дахин задрахгүй.',
      en: 'The quadratic factor has discriminant -3 < 0, so it is irreducible over ℝ (complex cube roots of unity).',
    },
    modelLimitNote: {
      ru: 'Разложение приведено над полем вещественных чисел ℝ.',
      mn: 'Бодит тооны ℝ олонлог дахь задаргаа.',
      en: 'Factored over the real numbers ℝ.',
    },
  },
  {
    id: 'fals_momentum_force',
    kind: 'choice',
    skill: 'falsification',
    difficulty: 1,
    domain: 'physics',
    title: {
      ru: 'Аристотель против Ньютона: где ломается F = m·v?',
      mn: 'Аристотель ба Ньютон: F = m·v хаана алддаг вэ?',
      en: 'Falsifying Aristotle: Why F = m*v Fails',
    },
    prompt: {
      ru: 'Студент утверждает: «Чтобы тело двигалось с постоянной скоростью v, нужна постоянная сила F = m·v». Какой самый сильный аргумент фальсифицирует эту гипотезу?',
      mn: '«Бие тогтмол хурдтай явахад F = m·v хүч хэрэгтэй» гэсэн таамгийг хамгийн хүчтэй няцаах үндэслэл аль нь вэ?',
      en: 'A student claims "constant motion requires F = m*v." Which argument most strongly falsifies it?',
    },
    firstPrinciplesHint: {
      ru: 'Проверь сразу два уровня: размерность СИ и мысленный эксперимент в открытом космосе.',
      mn: 'СИ хэмжээс ба сансрын вакуум дахь туршилтыг зэрэг шалга.',
      en: 'Check both SI units and a frictionless deep-space thought experiment.',
    },
    explanation: {
      ru: 'Уравнение F = m·v проваливается одновременно по размерности ([кг·м/с²] ≠ [кг·м/с]) и по эксперименту: космический аппарат «Вояджер» летит без работающих двигателей с почти постоянной скоростью.',
      mn: 'F = m·v нь хэмжээсээр ч ([Н] ≠ [кг·м/с]), туршилтаар ч (сансрын хөлөг хөдөлгүүргүйгээр тогтмол нисдэг) няцаагдана.',
      en: 'F = m*v fails both dimensionally (N ≠ kg·m/s) and experimentally (Voyager coasts at nearly constant speed with zero thrust).',
    },
    modelLimitNote: {
      ru: 'В вязкой среде при малых скоростях (закон Стокса) сила трения пропорциональна v, но это именно уравновешивание сопротивления, а не закон инерции.',
      mn: 'Зуурамтгай орчинд эсэргүүцлийн хүч v-тэй пропорционал байх ч энэ нь инерцийн хууль биш.',
      en: 'In viscous drag (Stokes law) applied force balances drag ∝ v — not inertia itself.',
    },
    options: [
      {
        id: 'a',
        label: {
          ru: 'Несовпадение размерностей ([кг·м/с²] ≠ [кг·м/с]) и движение зонда по инерции без тяги в вакууме',
          mn: 'Хэмжээс зөрөх ([кг·м/с²] ≠ [кг·м/с]) ба вакуумд түлхэлтгүйгээр инерцээр нисэх',
          en: 'SI unit mismatch (kg·m/s² ≠ kg·m/s) and zero-thrust inertial coasting in vacuum',
        },
        isCorrect: true,
        trapDiagnosis: {
          ru: 'Точно: двойная фальсификация — логико-размерностная и эмпирическая.',
          mn: 'Зөв: хэмжээсийн ба туршилтын давхар няцаалт.',
          en: 'Exact: dual falsification via both dimensional analysis and empirical observation.',
        },
      },
      {
        id: 'b',
        label: {
          ru: 'Потому что в учебнике написана другая формула F = m·a',
          mn: 'Сурах бичигт F = m·a гэж бичсэн байдаг учраас',
          en: 'Because the textbook prints F = m*a instead',
        },
        isCorrect: false,
        trapDiagnosis: {
          ru: 'Апелляция к авторитету не является научным доказательством — всегда ищи проверяемый контрпример.',
          mn: 'Эх сурвалж дурдах нь шинжлэх ухааны няцаалт биш; сөрөг жишээ хай.',
          en: 'Appeal to authority is not falsification — seek a testable counterexample.',
        },
      },
      {
        id: 'c',
        label: {
          ru: 'Формула неверна только для очень тяжёлых тел, а для лёгких работает',
          mn: 'Зөвхөн хүнд биетэд л буруу, хөнгөн биетэд зөв',
          en: 'It only breaks for heavy objects, not light ones',
        },
        isCorrect: false,
        trapDiagnosis: {
          ru: 'Размерностная несовместимость ломает уравнение при любой ненулевой массе.',
          mn: 'Хэмжээсийн алдаа нь ямар ч массад тэгшитгэлийг буруу болгодог.',
          en: 'A dimensional error invalidates the law at every nonzero mass.',
        },
      },
    ],
  },
  {
    id: 'fals_correlation_ice',
    kind: 'choice',
    skill: 'falsification',
    difficulty: 1,
    domain: 'systems',
    title: {
      ru: 'Скрытая переменная (конфаундер)',
      mn: 'Далд хувьсагч (конфаундер)',
      en: 'Hidden Confounder Trap',
    },
    prompt: {
      ru: 'Статистика показывает сильную корреляцию r = +0.89 между ростом продаж мороженого и количеством солнечных ожогов. Какой шаг проверит причинность научно?',
      mn: 'Зайрмагны борлуулалт ба наранд түлэгдэлт хооронд r = +0.89 корреляци байна. Шалтгааныг шинжлэх ухаанчаар хэрхэн шалгах вэ?',
      en: 'Ice cream sales and sunburns correlate at r = +0.89. What tests causality scientifically?',
    },
    firstPrinciplesHint: {
      ru: 'Спроси: существует ли третий фактор, который одновременно управляет обеими переменными?',
      mn: 'Хоёр хувьсагчийг зэрэг хөдөлгөдөг гуравдагч хүчин зүйл бий юу?',
      en: 'Ask whether a third variable drives both simultaneously.',
    },
    explanation: {
      ru: 'Температура и солнечная инсоляция — общий конфаундер. Частичная корреляция при фиксированном UV-индексе или рандомизированное вмешательство обнуляет ложную связь.',
      mn: 'Нарны цацраг ба температур нь нийтлэг далд хүчин зүйл (конфаундер) юм.',
      en: 'Solar irradiance and temperature confound both metrics; conditioning on UV index or intervening collapses the spurious link.',
    },
    modelLimitNote: {
      ru: 'Высокий коэффициент корреляции Пирсона r фиксирует лишь линейную совместную изменчивость, но не направление причины.',
      mn: 'Пирсоны r нь зөвхөн шугаман хамт өөрчлөлтийг хэмжих бөгөөд шалтгааныг батлахгүй.',
      en: 'Pearson r measures linear co-variation, never causal direction.',
    },
    options: [
      {
        id: 'a',
        label: {
          ru: 'Проконтролировать общий фактор (UV-индекс / температуру) и проверить, исчезнет ли связь',
          mn: 'Нийтлэг хүчин зүйлийг (UV / температур) бэхлээд холбоо арилах эсэхийг шалгах',
          en: 'Condition on / control for UV index & temperature and check if correlation vanishes',
        },
        isCorrect: true,
        trapDiagnosis: {
          ru: 'Верно: контроль конфаундера отделяет причинность от ложной корреляции.',
          mn: 'Зөв: далд хүчин зүйлийг тусгаарлаж шалтгааныг ялгадаг.',
          en: 'Correct: controlling for the confounder separates causation from spurious correlation.',
        },
      },
      {
        id: 'b',
        label: {
          ru: 'Собрать в 10 раз больше данных, не меняя набор переменных',
          mn: 'Хувьсагчийг өөрчлөхгүйгээр 10 дахин их өгөгдөл цуглуулах',
          en: 'Collect 10x more rows with the exact same two variables',
        },
        isCorrect: false,
        trapDiagnosis: {
          ru: 'Ловушка больших данных: больший объём лишь точнее измерит ложную корреляцию r ≈ +0.89.',
          mn: 'Их өгөгдлийн урхи: өгөгдөл ихсэх тусам хуурамч холбоо улам «нарийн» харагдана.',
          en: 'Big-data trap: larger N only estimates the spurious correlation more precisely.',
        },
      },
      {
        id: 'c',
        label: {
          ru: 'Запретить мороженое в жаркие дни и ждать, что ожоги прекратятся',
          mn: 'Халуун өдөр зайрмаг хоривол түлэгдэлт зогсоно гэж үзэх',
          en: 'Ban ice cream on sunny days to reduce sunburns',
        },
        isCorrect: false,
        trapDiagnosis: {
          ru: 'Вмешательство в следствие (а не в причину) оставляет целевой исход неизменным.',
          mn: 'Үр дагаварт нөлөөлөх нь шалтгааныг өөрчлөхгүй.',
          en: 'Intervening on a sibling effect leaves the other effect unchanged.',
        },
      },
    ],
  },
  {
    id: 'hom_lc_spring',
    kind: 'choice',
    skill: 'cross_domain_transfer',
    difficulty: 2,
    domain: 'physics',
    title: {
      ru: 'Гомология систем: пружина ↔ LC-контур',
      mn: 'Системийн гомологи: пүрш ↔ LC хэлхээ',
      en: 'Structural Homology: Spring ↔ LC Circuit',
    },
    prompt: {
      ru: 'В механическом осцилляторе m·x″ + k·x = 0, в электрическом LC-контуре L·q″ + (1/C)·q = 0. Чему структурно соответствует жёсткость пружины k?',
      mn: 'Механик хэлбэлзэгч m·x″ + k·x = 0 ба LC хэлхээ L·q″ + (1/C)·q = 0 бол пүршний хатуу чанар k нь юутай адилтгагдах вэ?',
      en: 'Comparing m·x″ + k·x = 0 with L·q″ + (1/C)·q = 0, what electrical parameter plays the exact role of spring stiffness k?',
    },
    firstPrinciplesHint: {
      ru: 'Сравни потенциальные энергии: ½·k·x² ↔ ½·q²/C.',
      mn: 'Потенциал энергийг харьцуул: ½·k·x² ↔ ½·q²/C.',
      en: 'Compare stored potential energy: ½·k·x² ↔ ½·q²/C.',
    },
    explanation: {
      ru: 'Малая ёмкость C делает конденсатор «жёстким» — напряжение q/C быстро растёт при малом заряде, аналогично большой жёсткости k в законе Гука F = k·x. Поэтому частота ω = √(k/m) переходит в ω = √(1/(L·C)).',
      mn: 'Бага багтаамж C нь конденсаторыг «хатуу» болгодог тул k ↔ 1/C, ω = 1/√(L·C).',
      en: 'Small capacitance C acts like a stiff spring (voltage q/C climbs rapidly with charge q), giving exact mapping k ↔ 1/C and ω = 1/√(LC).',
    },
    modelLimitNote: {
      ru: 'Идеальные модели без потерь (в реальности добавляются трение b·x′ ↔ сопротивление R·q′).',
      mn: 'Алдагдалгүй идеал загвар (бодит байдалд R·q′ ба b·x′ нэмэгдэнэ).',
      en: 'Undamped ideal models; real systems add friction b·x′ ↔ resistance R·q′.',
    },
    options: [
      {
        id: 'a',
        label: {
          ru: 'Обратная ёмкость 1/C (чем меньше C, тем выше частота ω)',
          mn: 'Урвуу багтаамж 1/C (C бага байх тусам ω их)',
          en: 'Inverse capacitance 1/C (smaller C raises oscillation frequency ω)',
        },
        isCorrect: true,
        trapDiagnosis: {
          ru: 'Идеально: ты перенёс инвариант из механики в электродинамику.',
          mn: 'Яг зөв: механикийн инвариантыг цахилгаан хэлхээ рүү шилжүүллээ.',
          en: 'Exact structural transfer from mechanics to electromagnetism.',
        },
      },
      {
        id: 'b',
        label: {
          ru: 'Индуктивность L (она отвечает за накопление энергии)',
          mn: 'Индукцлэл L (энерги хуримтлуулдаг учраас)',
          en: 'Inductance L (because it stores energy)',
        },
        isCorrect: false,
        trapDiagnosis: {
          ru: 'Индуктивность L умножается на вторую производную q″ — это инертность (аналог массы m!), а не возвращающая жёсткость k.',
          mn: 'L нь q″-тэй үржигддэг тул масс m-ийн аналог юм.',
          en: 'L multiplies q″, so it plays the inertial role of mass m, not stiffness k.',
        },
      },
      {
        id: 'c',
        label: {
          ru: 'Прямая ёмкость C',
          mn: 'Багтаамж C өөрөө',
          en: 'Capacitance C directly',
        },
        isCorrect: false,
        trapDiagnosis: {
          ru: 'Ошибка инверсии: большая ёмкость C снижает частоту ω = 1/√(LC), значит ведёт себя как очень мягкая пружина (1/k).',
          mn: 'Урвуу алдаа: их C нь ω-г бууруулдаг тул зөөлөн пүрш (1/k) мэт.',
          en: 'Inversion trap: larger C lowers ω = 1/√(LC), behaving like compliance (1/k).',
        },
      },
    ],
  },
  {
    id: 'hom_decay_cooling',
    kind: 'choice',
    skill: 'cross_domain_transfer',
    difficulty: 2,
    domain: 'biology',
    title: {
      ru: 'Один закон природы: распад ↔ охлаждение ↔ RC-цепь',
      mn: 'Нэг ижил хууль: задрал ↔ хөргөлт ↔ RC хэлхээ',
      en: 'Universal Exponential Law: Decay ↔ Cooling ↔ RC',
    },
    prompt: {
      ru: 'Что объединяет радиоактивный распад, охлаждение кофе по Ньютону и разряд конденсатора через резистор?',
      mn: 'Цацраг идэвхт задрал, кофе хөрөх, конденсатор цэнэг алдах гурвыг юу нэгтгэдэг вэ?',
      en: 'What fundamental equation unites radioactive decay, Newton cooling, and RC capacitor discharge?',
    },
    firstPrinciplesHint: {
      ru: 'Как связана скорость изменения величины dx/dt с текущим запасом x?',
      mn: 'Өөрчлөлтийн хурд dx/dt нь одоогийн утга x-тэй ямар холбоотой вэ?',
      en: 'How does the rate of change dx/dt depend on the current excess x?',
    },
    explanation: {
      ru: 'Все три процесса описываются линейным ОДУ 1-го порядка dx/dt = −x/τ, решением которого служит x(t) = x₀·e^(−t/τ). Поэтому понятие «период полураспада» t₁/₂ = τ·ln(2) применимо ко всем трём областям.',
      mn: 'Гурвуулаа dx/dt = −x/τ тэгшитгэлтэй тул x(t) = x₀·e^(−t/τ) шийдтэй.',
      en: 'All three obey dx/dt = −x/τ with solution x(t) = x₀·e^(−t/τ), sharing an identical half-life concept t₁/₂ = τ·ln(2).',
    },
    modelLimitNote: {
      ru: 'Линейное ОДУ верно, пока среда не меняется (например, пока не меняется температура комнаты или сопротивление R).',
      mn: 'Орчны температур, эсэргүүцэл тогтмол үед л шугаман ОДУ үйлчилнэ.',
      en: 'Assumes constant environment temperature / resistance / decay rate.',
    },
    options: [
      {
        id: 'a',
        label: {
          ru: 'Скорость убывания пропорциональна текущему избытку: dx/dt = −x/τ (решение e^(−t/τ))',
          mn: 'Буурах хурд нь одоогийн үлдэгдэлтэй пропорционал: dx/dt = −x/τ',
          en: 'Rate of decay is proportional to current excess: dx/dt = −x/τ',
        },
        isCorrect: true,
        trapDiagnosis: {
          ru: 'Именно так мыслят исследователи: один математический шаблон закрывает три науки сразу.',
          mn: 'Яг зөв: нэг математик загвараар гурван салбарыг тайлбарлалаа.',
          en: 'Exact researcher mindset: one ODE template unifies three distinct sciences.',
        },
      },
      {
        id: 'b',
        label: {
          ru: 'Все три процесса полностью завершаются за фиксированное линейное время',
          mn: 'Гурвуулаа шугаман хуулиар бүрэн тэг болж дуусдаг',
          en: 'All three decay linearly and hit exactly zero in finite time',
        },
        isCorrect: false,
        trapDiagnosis: {
          ru: 'Экспонента e^(−t/τ) асимптотически приближается к нулю, но не достигает его за конечный шаг.',
          mn: 'Экспонент функц 0 рүү төгсгөлгүй ойртох болохоос шугаманаар огтолдоггүй.',
          en: 'Exponential decay approaches zero asymptotically rather than linearly hitting zero.',
        },
      },
      {
        id: 'c',
        label: {
          ru: 'У них одинаковые физические носители (атомы и электроны)',
          mn: 'Бүгд ижил төрлийн бөөмтэй (атом, электрон)',
          en: 'They are caused by the exact same microscopic particle mechanism',
        },
        isCorrect: false,
        trapDiagnosis: {
          ru: 'Физические механизмы разные, одинакова именно математическая структура обратной связи.',
          mn: 'Бичил механизм өөр, харин математик эргэх холбооны бүтэц ижил.',
          en: 'Microscopic mechanisms differ completely; the feedback equation structure is what is shared.',
        },
      },
    ],
  },
];

export function createInitialGeniusState(): GeniusForgeState {
  const skills = {} as Record<GeniusSkillId, SkillMasteryState>;
  for (const id of GENIUS_SKILL_ORDER) {
    skills[id] = {
      id,
      pL: GENIUS_SKILLS_META[id].bkt.pL0,
      attempts: 0,
      correct: 0,
      lastUpdatedAt: null,
    };
  }
  return {
    version: 1,
    skills,
    attempts: [],
    schedule: {},
  };
}

/**
 * Exact Bayesian Knowledge Tracing (BKT) posterior update.
 */
export function updateBktMastery(
  priorPL: number,
  isCorrect: boolean,
  params: BktParams
): number {
  const pL = Math.max(0.001, Math.min(0.999, priorPL));
  const { pT, pG, pS } = params;

  const pObsGivenL = isCorrect ? 1 - pS : pS;
  const pObsGivenNotL = isCorrect ? pG : 1 - pG;
  const denom = pL * pObsGivenL + (1 - pL) * pObsGivenNotL;
  const pLGivenObs = denom > 0 ? (pL * pObsGivenL) / denom : pL;
  const pNext = pLGivenObs + (1 - pLGivenObs) * pT;

  return Math.max(0.01, Math.min(0.99, pNext));
}

/**
 * Computes exact Brier Score, Calibration Gap, and reliability diagram bins.
 * Never fabricates scores when sampleCount === 0.
 */
export function computeCalibrationMetrics(attempts: GeniusAttemptRecord[]): CalibrationMetrics {
  const binsDef: Array<{ label: string; minPct: number; maxPct: number }> = [
    { label: '50–64%', minPct: 50, maxPct: 64 },
    { label: '65–79%', minPct: 65, maxPct: 79 },
    { label: '80–89%', minPct: 80, maxPct: 89 },
    { label: '90–100%', minPct: 90, maxPct: 100 },
  ];

  const bins: CalibrationBin[] = binsDef.map((b) => {
    const matched = attempts.filter((a) => a.confidencePct >= b.minPct && a.confidencePct <= b.maxPct);
    const count = matched.length;
    return {
      ...b,
      count,
      meanConfidence: count > 0 ? matched.reduce((s, a) => s + a.confidencePct / 100, 0) / count : 0,
      meanAccuracy: count > 0 ? matched.reduce((s, a) => s + (a.correct ? 1 : 0), 0) / count : 0,
    };
  });

  if (attempts.length === 0) {
    return {
      sampleCount: 0,
      brierScore: null,
      meanConfidence: null,
      meanAccuracy: null,
      calibrationGap: null,
      status: 'insufficient_data',
      bins,
    };
  }

  const n = attempts.length;
  const brierScore = attempts.reduce((s, a) => s + a.brierTerm, 0) / n;
  const meanConfidence = attempts.reduce((s, a) => s + a.confidencePct / 100, 0) / n;
  const meanAccuracy = attempts.reduce((s, a) => s + (a.correct ? 1 : 0), 0) / n;
  const calibrationGap = meanConfidence - meanAccuracy;

  let status: CalibrationMetrics['status'] = 'insufficient_data';
  if (n >= 3) {
    if (Math.abs(calibrationGap) <= 0.12) status = 'well_calibrated';
    else if (calibrationGap > 0.12) status = 'overconfident';
    else status = 'underconfident';
  }

  return {
    sampleCount: n,
    brierScore,
    meanConfidence,
    meanAccuracy,
    calibrationGap,
    status,
    bins,
  };
}

export function evaluateFormulaChallenge(
  challenge: FormulaGeniusChallenge,
  rawAnswer: string
): { correct: boolean; certificate: VerificationCertificate; feedback: string } {
  let candidate = rawAnswer.trim();
  if (challenge.expectedPrefix && !candidate.includes('=')) {
    candidate = `${challenge.expectedPrefix} ${candidate}`;
  }
  if (challenge.expectedTargetExpr && !candidate.includes('=')) {
    candidate = `${challenge.expectedTargetExpr} = ${candidate}`;
  }

  const cert = verifyFormulaOrEquation(candidate, {
    mode: challenge.verifyMode,
    unitOverrides: challenge.unitOverrides,
  });

  const correct =
    challenge.verifyMode === 'dimensions'
      ? cert.status === 'si_verified'
      : cert.status === 'verified';

  const feedback = cert.steps[cert.steps.length - 1] ?? cert.status;
  return { correct, certificate: cert, feedback };
}

export function recordGeniusAttempt(
  state: GeniusForgeState,
  input: {
    challenge: GeniusChallenge;
    correct: boolean;
    confidencePct: number;
    usedHint: boolean;
    submittedValue: string;
    checksum?: string;
    nowIso?: string;
  }
): GeniusForgeState {
  const nowIso = input.nowIso ?? new Date().toISOString();
  const confidencePct = Math.max(50, Math.min(100, Math.round(input.confidencePct)));
  const p = confidencePct / 100;
  const y = input.correct ? 1 : 0;
  const brierTerm = Math.pow(p - y, 2);

  const skillMeta = GENIUS_SKILLS_META[input.challenge.skill];
  const prevSkill = state.skills[input.challenge.skill] ?? {
    id: input.challenge.skill,
    pL: skillMeta.bkt.pL0,
    attempts: 0,
    correct: 0,
    lastUpdatedAt: null,
  };

  // Penalize hint slightly by raising effective guess rate during BKT update
  const adjustedBkt: BktParams = input.usedHint
    ? { ...skillMeta.bkt, pG: Math.min(0.65, skillMeta.bkt.pG + 0.25) }
    : skillMeta.bkt;

  const pLAfter = updateBktMastery(prevSkill.pL, input.correct, adjustedBkt);

  // SM-2-inspired spaced transfer scheduling
  const prevSched = state.schedule[input.challenge.id];
  const streak = input.correct ? (prevSched?.streak ?? 0) + 1 : 0;
  const intervalHours = input.correct
    ? streak === 1
      ? 24
      : streak === 2
      ? 72
      : Math.min(720, Math.round((prevSched?.intervalHours ?? 72) * 2.2))
    : 1;
  const nextDueAt = new Date(new Date(nowIso).getTime() + intervalHours * 3600_000).toISOString();

  const attempt: GeniusAttemptRecord = {
    id: `gf_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    timestamp: nowIso,
    challengeId: input.challenge.id,
    skill: input.challenge.skill,
    correct: input.correct,
    confidencePct,
    brierTerm,
    usedHint: input.usedHint,
    pLBefore: prevSkill.pL,
    pLAfter,
    submittedValue: input.submittedValue.slice(0, 140),
    checksum: input.checksum,
  };

  return {
    version: 1,
    skills: {
      ...state.skills,
      [input.challenge.skill]: {
        ...prevSkill,
        pL: pLAfter,
        attempts: prevSkill.attempts + 1,
        correct: prevSkill.correct + (input.correct ? 1 : 0),
        lastUpdatedAt: nowIso,
      },
    },
    attempts: [attempt, ...state.attempts].slice(0, 120),
    schedule: {
      ...state.schedule,
      [input.challenge.id]: {
        challengeId: input.challenge.id,
        streak,
        intervalHours,
        nextDueAt,
      },
    },
  };
}

/**
 * Recommends the highest-leverage next challenge:
 * prioritizes unattempted / overdue items in the lowest-mastery BKT skill.
 */
export function selectOptimalNextChallenge(
  state: GeniusForgeState,
  currentId?: string,
  nowMs: number = Date.now()
): GeniusChallenge {
  const scored = GENIUS_CHALLENGES.map((ch) => {
    const skillPL = state.skills[ch.skill]?.pL ?? 0.2;
    const sched = state.schedule[ch.id];
    const isDue = !sched || new Date(sched.nextDueAt).getTime() <= nowMs;
    const unattempted = !sched;
    let priority = (1 - skillPL) * 10;
    if (unattempted) priority += 4;
    if (isDue) priority += 3;
    if (ch.id === currentId) priority -= 5;
    return { ch, priority };
  });
  scored.sort((a, b) => b.priority - a.priority);
  return scored[0].ch;
}

const STORAGE_KEY = 'bilimora_genius_forge_v1';

export function loadGeniusState(): GeniusForgeState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialGeniusState();
    const parsed = JSON.parse(raw) as Partial<GeniusForgeState>;
    const base = createInitialGeniusState();
    if (parsed.skills) {
      for (const id of GENIUS_SKILL_ORDER) {
        const s = parsed.skills[id];
        if (s && Number.isFinite(s.pL)) {
          base.skills[id] = {
            id,
            pL: Math.max(0.01, Math.min(0.99, s.pL)),
            attempts: Number.isFinite(s.attempts) ? s.attempts : 0,
            correct: Number.isFinite(s.correct) ? s.correct : 0,
            lastUpdatedAt: s.lastUpdatedAt ?? null,
          };
        }
      }
    }
    base.attempts = Array.isArray(parsed.attempts) ? parsed.attempts.slice(0, 120) : [];
    base.schedule = parsed.schedule && typeof parsed.schedule === 'object' ? parsed.schedule : {};
    return base;
  } catch {
    return createInitialGeniusState();
  }
}

export function saveGeniusState(state: GeniusForgeState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore private browsing quota errors
  }
}
