/**
 * Bilimora Hypothesis & Proof Lab — Open-Ended Discovery Engine.
 *
 * Lets learners invent their own hypothesis, formulate an equation,
 * write a step-by-step proof, and propose a falsification test.
 * All mathematical verification is deterministic (zero fake LLM praise):
 * - Experimental observation table & hidden holdout validation via safeAst.
 * - Real mathematical induction step check: f(n) + term(n+1) === f(n+1).
 * - SI dimensional consistency & CAS checksums via casVerifier.
 * - Line-by-line verification of inline equations inside the written proof.
 */

import {
  checkAstEquivalence,
  evaluateAst,
  parseMathAst,
  type MathAstNode,
} from './safeAst.ts';
import { verifyFormulaOrEquation, type VerificationCertificate } from './casVerifier.ts';
import type { GeniusSkillId, LocalizedText } from './geniusEngine.ts';

export interface DataRow {
  inputs: Record<string, number>;
  output: number;
}

export interface HypothesisMission {
  id: string;
  mode: 'dataset_physics' | 'induction_math' | 'free';
  skill: GeniusSkillId;
  difficulty: 1 | 2 | 3;
  title: LocalizedText;
  phenomenon: LocalizedText;
  challengePrompt: LocalizedText;
  outputSymbol?: string;
  outputUnit?: string;
  inputLabels?: Array<{ symbol: string; unit: string; label: LocalizedText }>;
  /** Visible table shown to the learner so they can discover the law */
  visibleData?: DataRow[];
  /** Hidden holdout rows to defeat curve-fitting / lucky single-row matches */
  holdoutData?: DataRow[];
  /** For induction missions: recurrence increment as a function of n -> adds term at (n+1) */
  inductionStepExpr?: string; // e.g. "(n + 1)" or "(n + 1)^2"
  inductionBaseN?: number;
  inductionBaseValue?: number;
  /** Optional unit overrides for SI check */
  unitOverrides?: Record<string, string>;
  /** Tolerance for floating-point data matching */
  relativeTolerance?: number;
  formulaPlaceholder: string;
  proofPlaceholder: LocalizedText;
  falsificationPlaceholder: LocalizedText;
  hypothesisPlaceholder: LocalizedText;
  hint: LocalizedText;
  revealNote: LocalizedText;
}

export interface RowCheckResult {
  inputs: Record<string, number>;
  expected: number;
  predicted: number | null;
  relError: number | null;
  pass: boolean;
  isHoldout: boolean;
}

export interface ProofLineCheck {
  lineNumber: number;
  rawLine: string;
  extractedEquation: string;
  certificate: VerificationCertificate;
  pass: boolean;
}

export interface InductionReport {
  basePass: boolean;
  baseN: number;
  baseExpected: number;
  basePredicted: number | null;
  stepPass: boolean;
  stepDetails: string;
}

export interface PresentationSlideDraft {
  id: 'problem' | 'hypothesis' | 'formula' | 'proof' | 'limits';
  title: string;
  bullets: string;
  speakerNote: string;
}

export interface CriterionCheck {
  id:
    | 'hypothesis_claim'
    | 'formula_syntax'
    | 'data_fit'
    | 'holdout_fit'
    | 'si_or_induction'
    | 'proof_steps'
    | 'falsification'
    | 'presentation_deck';
  label: LocalizedText;
  passed: boolean;
  required: boolean;
  detail: string;
}

export interface HypothesisSubmission {
  hypothesisText: string;
  formulaText: string;
  proofText: string;
  falsificationText: string;
  presentationTitle?: string;
  presentationSlides?: PresentationSlideDraft[];
}

export interface HypothesisEvaluationOptions {
  requirePresentation?: boolean;
}

export interface HypothesisEvaluationReport {
  missionId: string;
  mode: HypothesisMission['mode'];
  passed: boolean;
  score: number; // 0..100 computed strictly from passed criteria
  criteria: CriterionCheck[];
  formulaCertificate: VerificationCertificate | null;
  rowResults: RowCheckResult[];
  inductionReport: InductionReport | null;
  proofLineChecks: ProofLineCheck[];
  brokenProofLines: number;
  reproChecksum: string;
  summary: string;
}

export const HYPOTHESIS_MISSIONS: HypothesisMission[] = [
  {
    id: 'disc_freefall',
    mode: 'dataset_physics',
    skill: 'first_principles',
    difficulty: 1,
    title: {
      ru: 'Открыть закон скорости падения',
      mn: 'Чөлөөт уналтын хурдны хуулийг нээх',
      en: 'Discover Free-Fall Impact Speed',
    },
    phenomenon: {
      ru: 'Лаборатория бросала стальной шар в вакууме с разной высоты h при гравитации g и замеряла скорость v у пола.',
      mn: 'Вакуумд янз бүрийн өндрөөс (h) бөмбөг унагаж, шал мөргөх хурдыг (v) хэмжжээ.',
      en: 'A vacuum drop tower released a steel sphere from different heights h under gravity g and recorded impact speed v.',
    },
    challengePrompt: {
      ru: 'Изучи таблицу измерений: сам сформулируй гипотезу, выведи формулу v = ..., докажи её через закон сохранения энергии и предложи эксперимент, который мог бы её опровергнуть.',
      mn: 'Хэмжилтийн хүснэгтээс өөрөө таамаг дэвшүүлж, v = ... томьёог гаргаад, энерги хадгалагдах хуулиар батал.',
      en: 'From the measurements alone, state your hypothesis, invent the formula v = ..., prove it from energy conservation, and design a falsification test.',
    },
    outputSymbol: 'v',
    outputUnit: 'm/s',
    inputLabels: [
      { symbol: 'h', unit: 'm', label: { ru: 'Высота', mn: 'Өндөр', en: 'Height' } },
      { symbol: 'g', unit: 'm/s^2', label: { ru: 'Гравитация', mn: 'Хурдатгал', en: 'Gravity' } },
    ],
    visibleData: [
      { inputs: { h: 5, g: 10 }, output: 10 },
      { inputs: { h: 20, g: 10 }, output: 20 },
      { inputs: { h: 45, g: 10 }, output: 30 },
      { inputs: { h: 10, g: 9.8 }, output: 14 },
    ],
    holdoutData: [
      { inputs: { h: 12.5, g: 10 }, output: 15.8113883 },
      { inputs: { h: 8, g: 1.62 }, output: 5.0911688 },
    ],
    relativeTolerance: 0.015,
    formulaPlaceholder: 'v = sqrt(2*g*h)',
    hypothesisPlaceholder: {
      ru: 'Например: скорость зависит не линейно от высоты h, а как корень из произведения g и h...',
      mn: 'Жишээ нь: хурд нь h ба g-ийн үржвэрээс язгуур хамааралтай...',
      en: 'Example: impact speed scales with the square root of height h and gravity g...',
    },
    proofPlaceholder: {
      ru: 'Шаг за шагом (каждое равенство проверит CAS):\nE_p = m*g*h\nE_k = m*v^2/2\nv = sqrt(2*g*h)',
      mn: 'Алхам бүрийг бичнэ үү (CAS тэгшитгэл бүрийг шалгана):\nE = m*g*h\nE = m*v^2/2',
      en: 'Step by step (CAS checks every inline equation):\nE = m*g*h\nE = m*v^2/2\nv = sqrt(2*g*h)',
    },
    falsificationPlaceholder: {
      ru: 'Как опровергнуть? Например: добавить сопротивление воздуха при большой h или проверить скорость, близкую к c...',
      mn: 'Хэрхэн няцаах вэ? Жишээ нь: агаарын эсэргүүцэл их үед хэмжих...',
      en: 'How would you falsify it? E.g., drop a feather in air, or test heights where drag/relativity break the model...',
    },
    hint: {
      ru: 'Посмотри на v² / (g·h) для каждой строки таблицы — это константа!',
      mn: 'Мөр бүр дээр v² / (g·h)-г бодож үз — тогтмол тоо гарна!',
      en: 'Compute v² / (g·h) for each row — notice the invariant constant!',
    },
    revealNote: {
      ru: 'Если формула верна на скрытых точках (включая Луну g=1.62 м/с²), проходит проверку СИ и все равенства доказательства корректны — модель подтверждена в вакуумном приближении.',
      mn: 'Нууц цэгүүд болон СИ шалгалтаар батлагдвал вакуум загварт хүчинтэй.',
      en: 'Passing hidden holdouts (including lunar gravity g=1.62 m/s²), SI check, and proof-line CAS validates the vacuum model.',
    },
  },
  {
    id: 'disc_pendulum',
    mode: 'dataset_physics',
    skill: 'dimensional_intuition',
    difficulty: 2,
    title: {
      ru: 'Открыть период маятника',
      mn: 'Дүүжингийн үеийн хуулийг нээх',
      en: 'Discover Pendulum Period Law',
    },
    phenomenon: {
      ru: 'Исследователь менял длину нити L (угол отклонения мал: 5°) на Земле и Марсе (g) и измерял период колебаний T.',
      mn: 'Утасны урт L ба хурдатгал g-г өөрчлөхөд бага өнцөгтэй дүүжингийн үе T хэрхэн өөрчлөгдсөн өгөгдөл.',
      en: 'Small-angle (5°) pendulum periods T were measured across cord lengths L and gravities g.',
    },
    challengePrompt: {
      ru: 'Определи зависимость T от L и g по данным, запиши формулу T = ..., обоснуй размерностями СИ и назови границу, где она сломается.',
      mn: 'Өгөгдлөөс T-ийн хуулийг олж, СИ хэмжээсээр батлаад, үйлчлэхгүй болох хязгаарыг бич.',
      en: 'Discover T(L, g) from data, justify via SI dimensions and dynamics, and name where it fails.',
    },
    outputSymbol: 'T',
    outputUnit: 's',
    inputLabels: [
      { symbol: 'L', unit: 'm', label: { ru: 'Длина', mn: 'Урт', en: 'Length' } },
      { symbol: 'g', unit: 'm/s^2', label: { ru: 'Гравитация', mn: 'Хурдатгал', en: 'Gravity' } },
    ],
    visibleData: [
      { inputs: { L: 0.25, g: 9.81 }, output: 1.003 },
      { inputs: { L: 1.0, g: 9.81 }, output: 2.006 },
      { inputs: { L: 2.25, g: 9.81 }, output: 3.009 },
      { inputs: { L: 1.0, g: 3.72 }, output: 3.257 },
    ],
    holdoutData: [
      { inputs: { L: 4.0, g: 9.81 }, output: 4.0121 },
      { inputs: { L: 0.5, g: 1.62 }, output: 3.4907 },
    ],
    relativeTolerance: 0.02,
    formulaPlaceholder: 'T = 2*pi*sqrt(L/g)',
    hypothesisPlaceholder: {
      ru: 'Период пропорционален корню из отношения длины нити к g и не зависит от массы груза...',
      mn: 'Үе нь L/g харьцааны язгууртай пропорционал ба массаас хамаарахгүй...',
      en: 'Period scales as sqrt(L/g) and is independent of bob mass...',
    },
    proofPlaceholder: {
      ru: 'T = 2*pi*sqrt(L/g)\nОпишите, как L/g даёт [s²], а sin(θ) ≈ θ при малых углах...',
      mn: 'L/g нь [s²] өгөх ба бага өнцөгт sin(θ) ≈ θ болохыг бичнэ үү...',
      en: 'Show [L/g] = [s^2] and explain the small-angle approximation sin(θ) ≈ θ...',
    },
    falsificationPlaceholder: {
      ru: 'Например: увеличить угол отклонения до 60–90° или менять массу груза в 10 раз...',
      mn: 'Жишээ нь: өнцгийг 60–90° болгох эсвэл массыг өөрчлөн турших...',
      en: 'E.g., release at θ = 60°–90° (violating sin(θ)≈θ) or vary bob mass 10×...',
    },
    hint: {
      ru: 'Вычисли T / sqrt(L/g) для каждой строки — получится знакомая геометрическая константа!',
      mn: 'Мөр бүр дээр T / sqrt(L/g)-г бодвол танил тогтмол тоо гарна!',
      en: 'Compute T / sqrt(L/g) on each row — recognize the geometric constant!',
    },
    revealNote: {
      ru: 'Формула T = 2π√(L/g) проверяется одновременно по таблице (включая Марс и Луну) и по вектору размерностей СИ.',
      mn: 'T = 2π√(L/g) нь өгөгдлийн хүснэгт болон СИ хэмжээсээр давхар шалгагдана.',
      en: 'T = 2*pi*sqrt(L/g) is cross-verified against hidden planetary holdouts and SI base units.',
    },
  },
  {
    id: 'disc_gauss_sum',
    mode: 'induction_math',
    skill: 'symbolic_rigor',
    difficulty: 1,
    title: {
      ru: 'Открыть и доказать сумму Гаусса',
      mn: 'Гауссын нийлбэрийг нээж индукцээр батлах',
      en: 'Discover & Prove Gauss Sum by Induction',
    },
    phenomenon: {
      ru: 'Вычисляется сумма первых n натуральных чисел: S(n) = 1 + 2 + 3 + ... + n.',
      mn: 'Эхний n натурал тооны нийлбэр: S(n) = 1 + 2 + 3 + ... + n.',
      en: 'Consider the sum of the first n positive integers: S(n) = 1 + 2 + 3 + ... + n.',
    },
    challengePrompt: {
      ru: 'Придумай замкнутую формулу S(n), докажи её методом математической индукции (база + шаг) и сформулируй, при каких n/условиях она может нарушаться.',
      mn: 'S(n)-ийн томьёог өөрөө зохиогоод индукцээр (суурь ба алхам) баталж, хязгаарыг бич.',
      en: 'Conjecture the closed form for S(n); our engine verifies the base case AND the symbolic induction step S(n) + (n+1) = S(n+1).',
    },
    outputSymbol: 'S',
    outputUnit: '',
    inputLabels: [
      { symbol: 'n', unit: '', label: { ru: 'Число слагаемых', mn: 'Тоо', en: 'Count n' } },
    ],
    visibleData: [
      { inputs: { n: 1 }, output: 1 },
      { inputs: { n: 2 }, output: 3 },
      { inputs: { n: 3 }, output: 6 },
      { inputs: { n: 4 }, output: 10 },
      { inputs: { n: 5 }, output: 15 },
      { inputs: { n: 10 }, output: 55 },
    ],
    holdoutData: [
      { inputs: { n: 17 }, output: 153 },
      { inputs: { n: 25 }, output: 325 },
      { inputs: { n: 100 }, output: 5050 },
    ],
    inductionStepExpr: 'n + 1',
    inductionBaseN: 1,
    inductionBaseValue: 1,
    relativeTolerance: 1e-6,
    formulaPlaceholder: 'S = n*(n+1)/2',
    hypothesisPlaceholder: {
      ru: 'Сумма пар (1+n), (2+n-1)... даёт произведение n на (n+1) пополам...',
      mn: 'Эхний ба сүүлийн тооны хослолоор n(n+1)/2 гэж таамаглаж байна...',
      en: 'Pairing (1+n), (2+n-1)... suggests a quadratic closed form proportional to n*(n+1)...',
    },
    proofPlaceholder: {
      ru: 'База n=1: 1*(1+1)/2 = 1\nШаг: n*(n+1)/2 + (n+1) = (n+1)*(n+2)/2',
      mn: 'Суурь n=1: 1*(1+1)/2 = 1\nАлхам: n*(n+1)/2 + (n+1) = (n+1)*(n+2)/2',
      en: 'Base n=1: 1*(1+1)/2 = 1\nStep: n*(n+1)/2 + (n+1) = (n+1)*(n+2)/2',
    },
    falsificationPlaceholder: {
      ru: 'Отрицательные или дробные n, либо проверка несоответствия при n = 1, 2, 100...',
      mn: 'Бутархай, сөрөг n үед эсвэл n=100 дээр зөрвөл няцаагдана...',
      en: 'Non-integer/negative n breaks the discrete sum interpretation; any mismatch at any n ≥ 1 falsifies it...',
    },
    hint: {
      ru: 'Сложи ряд сам с собой в обратном порядке: S + S = n·(n+1).',
      mn: 'Дарааллыг урвуугаар нь өөр дээр нь нэмж үз: S + S = n·(n+1).',
      en: 'Add the sequence to itself reversed: 2S = n*(n+1).',
    },
    revealNote: {
      ru: 'CAS проверяет не только таблицу, но и настоящий индуктивный переход S(n) + (n+1) ≡ S(n+1) символьно!',
      mn: 'CAS нь хүснэгтээс гадна S(n) + (n+1) ≡ S(n+1) индукцийн алхмыг яг шалгана.',
      en: 'The verifier proves both the base case and the symbolic induction step S(n) + (n+1) ≡ S(n+1).',
    },
  },
  {
    id: 'disc_squares_sum',
    mode: 'induction_math',
    skill: 'symbolic_rigor',
    difficulty: 3,
    title: {
      ru: 'Открыть и доказать сумму квадратов',
      mn: 'Квадратуудын нийлбэрийг нээж батлах',
      en: 'Discover & Prove Sum of Squares',
    },
    phenomenon: {
      ru: 'Рассматривается сумма квадратов первых n натуральных чисел: Q(n) = 1² + 2² + ... + n².',
      mn: 'Эхний n натурал тооны квадратуудын нийлбэр: Q(n) = 1² + 2² + ... + n².',
      en: 'Consider Q(n) = 1² + 2² + 3² + ... + n².',
    },
    challengePrompt: {
      ru: 'Сформулируй гипотезу о степени полинома, выведи формулу Q(n), докажи индукционный переход и проверь её на контрпримерах/границах.',
      mn: 'Олон гишүүнтийн зэргийг таамаглаж, Q(n) томьёог гаргаад индукцээр батал.',
      en: 'Conjecture the polynomial degree, derive Q(n), and pass the automated symbolic induction proof Q(n) + (n+1)^2 ≡ Q(n+1).',
    },
    outputSymbol: 'Q',
    outputUnit: '',
    inputLabels: [
      { symbol: 'n', unit: '', label: { ru: 'Число слагаемых', mn: 'Тоо', en: 'Count n' } },
    ],
    visibleData: [
      { inputs: { n: 1 }, output: 1 },
      { inputs: { n: 2 }, output: 5 },
      { inputs: { n: 3 }, output: 14 },
      { inputs: { n: 4 }, output: 30 },
      { inputs: { n: 5 }, output: 55 },
    ],
    holdoutData: [
      { inputs: { n: 8 }, output: 204 },
      { inputs: { n: 12 }, output: 650 },
    ],
    inductionStepExpr: '(n + 1)^2',
    inductionBaseN: 1,
    inductionBaseValue: 1,
    relativeTolerance: 1e-6,
    formulaPlaceholder: 'Q = n*(n+1)*(2*n+1)/6',
    hypothesisPlaceholder: {
      ru: 'Сумма квадратов растёт как кубический полином (интеграл от x² даёт n³/3)...',
      mn: 'Квадратуудын нийлбэр нь гуравдугаар зэргийн олон гишүүнтээр (n³/3) өснө...',
      en: 'Since ∫x²dx = x³/3, Q(n) should be a degree-3 polynomial with leading term n³/3...',
    },
    proofPlaceholder: {
      ru: 'База n=1: 1*(2)*(3)/6 = 1\nШаг: n*(n+1)*(2*n+1)/6 + (n+1)^2 = (n+1)*(n+2)*(2*n+3)/6',
      mn: 'Суурь n=1: 1*(2)*(3)/6 = 1\nАлхам: n*(n+1)*(2*n+1)/6 + (n+1)^2 = (n+1)*(n+2)*(2*n+3)/6',
      en: 'Base n=1: 1*2*3/6 = 1\nStep: n*(n+1)*(2*n+1)/6 + (n+1)^2 = (n+1)*(n+2)*(2*n+3)/6',
    },
    falsificationPlaceholder: {
      ru: 'Если разность Q(n+1) - Q(n) ≠ (n+1)² или формула нецелая при целом n ≥ 1...',
      mn: 'Хэрэв Q(n+1) - Q(n) ≠ (n+1)² бол шууд няцаагдана...',
      en: 'If Q(n+1) - Q(n) fails to equal (n+1)² for any integer n ≥ 1, the conjecture is refuted...',
    },
    hint: {
      ru: 'Вычисли Q(n) / S(n), где S(n) = n(n+1)/2 — отношение линейно по n!',
      mn: 'Q(n) / S(n) харьцааг бодож үз — энэ нь n-ээс шугаман хамаарна!',
      en: 'Compute the ratio Q(n) / (n*(n+1)/2) — it grows linearly with n!',
    },
    revealNote: {
      ru: 'Проверяются скрытые точки (n=8, 12), база n=1 и символьное тождество шага индукции.',
      mn: 'Нууц цэгүүд (n=8, 12), суурь n=1 ба индукцийн алхмыг CAS шалгалаа.',
      en: 'Checked against holdouts (n=8, 12), base case n=1, and the symbolic induction step.',
    },
  },
  {
    id: 'disc_centripetal',
    mode: 'dataset_physics',
    skill: 'cross_domain_transfer',
    difficulty: 2,
    title: {
      ru: 'Открыть центростремительное ускорение',
      mn: 'Төв рүү тэмүүлэх хурдатгалын хуулийг нээх',
      en: 'Discover Centripetal Acceleration',
    },
    phenomenon: {
      ru: 'Спутник или груз на нити движется по окружности радиуса r с постоянной по модулю скоростью v. Измерено ускорение a к центру.',
      mn: 'r радиустай тойргоор тогтмол v хурдтай эргэх биеийн төв рүү тэмүүлэх хурдатгал a хэмжигдсэн.',
      en: 'An object moves in uniform circular motion of radius r and speed v; inward acceleration a is logged below.',
    },
    challengePrompt: {
      ru: 'Выведи закон a(v, r) из данных, докажи через изменение вектора скорости Δv/Δt (или размерности СИ) и укажи предельный случай проверки.',
      mn: 'Өгөгдлөөс a(v, r) хуулийг гаргаж, хурдны вектор ба СИ хэмжээсээр батал.',
      en: 'Infer a(v, r) from observations, prove via similar velocity triangles or SI units, and state a falsifying limit case.',
    },
    outputSymbol: 'a',
    outputUnit: 'm/s^2',
    inputLabels: [
      { symbol: 'v', unit: 'm/s', label: { ru: 'Скорость', mn: 'Хурд', en: 'Speed' } },
      { symbol: 'r', unit: 'm', label: { ru: 'Радиус', mn: 'Радиус', en: 'Radius' } },
    ],
    visibleData: [
      { inputs: { v: 2, r: 2 }, output: 2 },
      { inputs: { v: 4, r: 2 }, output: 8 },
      { inputs: { v: 6, r: 3 }, output: 12 },
      { inputs: { v: 10, r: 5 }, output: 20 },
    ],
    holdoutData: [
      { inputs: { v: 3, r: 0.5 }, output: 18 },
      { inputs: { v: 12, r: 4 }, output: 36 },
    ],
    relativeTolerance: 0.01,
    formulaPlaceholder: 'a = v^2/r',
    hypothesisPlaceholder: {
      ru: 'При удвоении скорости v ускорение растёт в 4 раза, а при удвоении радиуса r падает вдвое...',
      mn: 'v-г 2 дахин өсгөхөд a нь 4 дахин өсөж, r-г 2 дахин өсгөхөд 2 дахин буурна...',
      en: 'Doubling v quadruples inward acceleration while doubling r halves it...',
    },
    proofPlaceholder: {
      ru: 'a = v^2/r\nПодобие треугольников: Δv/v = Δs/r → a = Δv/Δt = v*(v/r) = v^2/r',
      mn: 'Гурвалжны төсөөлөл: Δv/v = Δs/r тул a = v^2/r',
      en: 'Similar triangles: Δv/v = Δs/r, dividing by Δt yields a = v^2/r',
    },
    falsificationPlaceholder: {
      ru: 'Если v растёт по модулю (неравномерное вращение) появляется тангенциальное ускорение; при r → ∞ движение прямолинейное и a → 0...',
      mn: 'r → ∞ үед шулуун хөдөлгөөн болж a → 0 болох ёстой; эс тэгвэл няцаагдана...',
      en: 'If r → ∞, motion becomes straight and a must tend to 0; changing speed |v| adds tangential acceleration...',
    },
    hint: {
      ru: 'Сравни строки (v=2, r=2) и (v=4, r=2): скорость выросла в 2 раза, а ускорение — во сколько?',
      mn: '(v=2, r=2) ба (v=4, r=2) мөрүүдийг харьцуулж үз.',
      en: 'Compare (v=2, r=2) and (v=4, r=2): v doubled, by what factor did a change?',
    },
    revealNote: {
      ru: 'Закон a = v²/r проверяется скрытыми точками и вектором размерностей СИ [м/с²].',
      mn: 'a = v²/r хууль нь нууц цэгүүд ба СИ [м/с²] хэмжээсээр шалгагдана.',
      en: 'Verified via hidden holdout points and SI acceleration vector [m/s^2].',
    },
  },
  {
    id: 'free_custom',
    mode: 'free',
    skill: 'falsification',
    difficulty: 3,
    title: {
      ru: 'Своя гипотеза и доказательство (свободный режим)',
      mn: 'Өөрийн таамаг ба баталгаа (чөлөөт горим)',
      en: 'Custom Hypothesis & Proof (Free Lab)',
    },
    phenomenon: {
      ru: 'Полная свобода исследования: придумай собственную физическую или математическую гипотезу, запиши формулу и докажи её шаг за шагом.',
      mn: 'Судалгааны бүрэн эрх чөлөө: өөрийн таамаг, томьёо, баталгааг бичиж шалгуул.',
      en: 'Full research freedom: invent your own physics or math hypothesis, derive any formula, and verify every step of your proof.',
    },
    challengePrompt: {
      ru: 'Система детерминированно проверит: 1) фальсифицируемость гипотезы, 2) формулу через CAS/СИ (и выдаст чек-сумму), 3) КАЖДОЕ равенство внутри твоего доказательства (поймает любую скрытую ошибку с контрпримером!), 4) границы применимости.',
      mn: 'Систем таамгийн няцаагдах шинж, томьёоны CAS/СИ зөв байдал, баталгааны мөр бүрийн тэгшитгэлийг яг шалгана.',
      en: 'The engine deterministically checks: (1) falsifiability, (2) formula via CAS/SI with checksum, (3) every inline equation inside your proof (catching hidden errors with counterexamples!), and (4) model limits.',
    },
    formulaPlaceholder: 'E = m*v^2/2   |   (x+1)^2 = x^2 + 2*x + 1   |   d/dx(sin(x^2)) = 2*x*cos(x^2)',
    hypothesisPlaceholder: {
      ru: 'Сформулируй проверяемое утверждение (что зависит от чего и как изменится при росте параметра)...',
      mn: 'Шалгах боломжтой таамагаа бичнэ үү...',
      en: 'Write a testable claim (what depends on what, and how it changes under a specific condition)...',
    },
    proofPlaceholder: {
      ru: 'Запиши вывод по строкам (все "=" проверятся CAS):\n(a + b)^2 = a^2 + 2*a*b + b^2\nP = F/A\nd/dx(x^3) = 3*x^2',
      mn: 'Алхмуудаа мөр мөрөөр бичнэ үү (бүх "=" тэмдгийг CAS шалгана):\n(a + b)^2 = a^2 + 2*a*b + b^2',
      en: 'Write derivation steps line by line (every "=" is verified by CAS):\n(a + b)^2 = a^2 + 2*a*b + b^2',
    },
    falsificationPlaceholder: {
      ru: 'Какой эксперимент, предел (→ 0, → ∞) или контрпример опровергнет твою гипотезу?',
      mn: 'Ямар туршилт эсвэл хязгаар таамгийг чинь няцаах вэ?',
      en: 'Which experiment, boundary limit (→ 0, → ∞), or counterexample would disprove your hypothesis?',
    },
    hint: {
      ru: 'Настоящая научная гипотеза всегда называет условие, при котором она могла бы оказаться ложной (критерий Поппера).',
      mn: 'Жинхэнэ шинжлэх ухааны таамаг нь буруу болж болох нөхцөлийг заавал агуулдаг.',
      en: 'A true scientific hypothesis always states the condition that would prove it wrong (Popper criterion).',
    },
    revealNote: {
      ru: 'В свободном режиме оценка строится строго по верифицированным проверкам CAS/СИ и структуре доказательства — после этого можно передать отчёт Archi для сократического разбора допущений.',
      mn: 'Чөлөөт горимд CAS/СИ ба баталгааны бүтцийг шалгаад Archi-тай гүнзгийрүүлж ярилцаж болно.',
      en: 'Free mode grades strictly on verified CAS/SI checks and proof structure; you can then escalate the report to Archi for Socratic critique.',
    },
  },
];

function computeChecksum(str: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return `HYP-${(h >>> 0).toString(16).toUpperCase().padStart(8, '0')}`;
}

function replaceVarInAst(node: MathAstNode, varName: string, replacement: MathAstNode): MathAstNode {
  switch (node.type) {
    case 'num':
      return node;
    case 'var':
      return node.name === varName ? replacement : node;
    case 'unary':
      return { type: 'unary', op: node.op, arg: replaceVarInAst(node.arg, varName, replacement) };
    case 'binary':
      return {
        type: 'binary',
        op: node.op,
        left: replaceVarInAst(node.left, varName, replacement),
        right: replaceVarInAst(node.right, varName, replacement),
      };
    case 'call':
      return { type: 'call', fn: node.fn, arg: replaceVarInAst(node.arg, varName, replacement) };
  }
}

/**
 * Splits a user formula into RHS AST (accepts either "v = sqrt(2*g*h)" or bare "sqrt(2*g*h)").
 */
function extractRhsExpression(raw: string): { lhsVar?: string; rhsRaw: string } {
  const trimmed = raw.trim();
  const eqIdx = trimmed.indexOf('=');
  if (eqIdx === -1) return { rhsRaw: trimmed };
  const lhs = trimmed.slice(0, eqIdx).trim();
  const rhs = trimmed.slice(eqIdx + 1).trim();
  return { lhsVar: lhs, rhsRaw: rhs };
}

/**
 * Scans every line of a written proof and deterministically verifies every inline
 * equation or derivative statement (catching algebra errors with counterexamples).
 */
export function auditProofLines(
  proofText: string,
  unitOverrides?: Record<string, string>
): ProofLineCheck[] {
  const lines = proofText.split(/\r?\n/);
  const checks: ProofLineCheck[] = [];

  const derivPattern = /d\s*\/\s*d[a-zA-Z]\s*\([^)]{1,80}\)\s*=\s*[-+*/^()a-zA-Z0-9._\s]{1,80}/;
  const atom = '(?:[a-zA-Z0-9_.()]+(?:\\s*[+\\-*/^]\\s*[a-zA-Z0-9_.()]+)*)';
  const eqPattern = new RegExp(`(${atom}\\s*=\\s*${atom})`);

  lines.forEach((rawLine, idx) => {
    const trimmed = rawLine.trim();
    if (!trimmed) return;

    // Normalize common mathematical prose glyphs before scanning
    const cleaned = trimmed
      .replace(/→|=>|⇒/g, ' ; ')
      .replace(/·|×|⋅/g, '*')
      .replace(/−|–/g, '-')
      .replace(/²/g, '^2')
      .replace(/³/g, '^3')
      .replace(/√/g, 'sqrt')
      .replace(/π/g, 'pi');

    const segments = cleaned.split(';').map((s) => s.trim()).filter(Boolean);
    for (const seg of segments) {
      let candidate: string | null = null;
      const dMatch = derivPattern.exec(seg);
      if (dMatch) {
        candidate = dMatch[0].trim();
      } else if (seg.includes('=')) {
        // Ignore prose clauses with multiple "=" or plain substitution labels like "n=1: 1*(1+1)/2 = 1"
        const afterColon = seg.includes(':') ? seg.slice(seg.indexOf(':') + 1).trim() : seg;
        const eqMatch = eqPattern.exec(afterColon);
        if (eqMatch) {
          const cand = eqMatch[1].trim();
          // Skip simple parameter declarations like "m = 2"
          const sides = cand.split('=');
          if (
            sides.length === 2 &&
            cand.length >= 4 &&
            (/[+\-*/^()]/.test(sides[0]) || /[+\-*/^()]/.test(sides[1]))
          ) {
            candidate = cand;
          }
        }
      }

      if (!candidate) continue;
      const cert = verifyFormulaOrEquation(candidate, { unitOverrides });
      if (cert.status === 'invalid_syntax' || cert.status === 'incomplete') continue;

      const pass = cert.status === 'verified' || cert.status === 'si_verified';
      checks.push({
        lineNumber: idx + 1,
        rawLine: trimmed,
        extractedEquation: candidate,
        certificate: cert,
        pass,
      });
    }
  });

  return checks;
}

function hasCausalOrRelationalClaim(text: string): boolean {
  const t = text.trim();
  if (t.length < 18) return false;
  return /(завис|пропорц|если|тогда|раст|уменьш|увелич|равн|сохран|не\s+завис|корень|квадрат|полином|степен|хамаар|өснө|буур|хэрэв|тэнц| пропорц|depends|scales|proportional|if\s+|then\s+|increases|decreases|independent|square|root|linear|quadratic|cubic|conservation|leads|implies|conjecture|→|=>|=)/i.test(
    t
  );
}

function hasFalsificationOrLimit(text: string): boolean {
  const t = text.trim();
  if (t.length < 15) return false;
  return /(опроверг|слома|наруш|неверн|контрпример|предел|грани|вакуум|сопротивлен|трени|угол|релятив|отрицат|дробн|няцаа|зөр|хязгаар|эсэргүүц|өнцөг|сөрөг|бутархай|falsif|disprove|refute|counterexample|break|fail|limit|boundary|drag|friction|relativ|angle|negative|non-integer|infinity|∞|→\s*0|→\s*∞|≫|≪|!=|≠)/i.test(
    t
  );
}

export const PRESENTATION_SLIDE_META: Array<{
  id: PresentationSlideDraft['id'];
  label: LocalizedText;
  defaultTitle: LocalizedText;
  prompt: LocalizedText;
}> = [
  {
    id: 'problem',
    label: { ru: 'Слайд 1 · Проблема', mn: 'Слайд 1 · Асуудал', en: 'Slide 1 · Problem' },
    defaultTitle: { ru: 'Проблема и постановка задачи', mn: 'Асуудал ба зорилго', en: 'Research Problem & Context' },
    prompt: { ru: 'Что именно исследуется и зачем это важно?', mn: 'Ямар үзэгдлийг судалж байна вэ?', en: 'What phenomenon is studied and why does it matter?' },
  },
  {
    id: 'hypothesis',
    label: { ru: 'Слайд 2 · Гипотеза', mn: 'Слайд 2 · Таамаг', en: 'Slide 2 · Hypothesis' },
    defaultTitle: { ru: 'Моя гипотеза', mn: 'Миний таамаг', en: 'My Hypothesis' },
    prompt: { ru: 'Краткая формулировка проверяемой гипотезы и ожидаемый эффект.', mn: 'Шалгах боломжтой таамгийн товч бичлэг.', en: 'Concise testable claim and predicted scaling.' },
  },
  {
    id: 'formula',
    label: { ru: 'Слайд 3 · Формула', mn: 'Слайд 3 · Томьёо', en: 'Slide 3 · Formula' },
    defaultTitle: { ru: 'Математическая модель и формула', mn: 'Математик загвар ба томьёо', en: 'Derived Formula & Model' },
    prompt: { ru: 'Главная формула, единицы СИ и проверка на опытах.', mn: 'Гол томьёо, СИ нэгж ба өгөгдлийн шалгалт.', en: 'Core equation, SI dimensions, and data validation.' },
  },
  {
    id: 'proof',
    label: { ru: 'Слайд 4 · Доказательство', mn: 'Слайд 4 · Баталгаа', en: 'Slide 4 · Proof' },
    defaultTitle: { ru: 'Пошаговое доказательство', mn: 'Алхамчилсан баталгаа', en: 'Step-by-Step Proof' },
    prompt: { ru: 'Ключевые шаги вывода из первых принципов или индукции.', mn: 'Анхдагч зарчим эсвэл индукцийн алхмууд.', en: 'Key derivation steps from first principles or induction.' },
  },
  {
    id: 'limits',
    label: { ru: 'Слайд 5 · Границы и выводы', mn: 'Слайд 5 · Хязгаар ба дүгнэлт', en: 'Slide 5 · Limits & Conclusion' },
    defaultTitle: { ru: 'Критерий опровержения и выводы', mn: 'Няцаах нөхцөл ба дүгнэлт', en: 'Falsification Limits & Conclusion' },
    prompt: { ru: 'Где модель перестаёт работать и какой эксперимент это проверит?', mn: 'Загвар хаана үйлчлэхээ болих вэ?', en: 'Where does the model break and what experiment tests it?' },
  },
];

export function createEmptyPresentationSlides(lang: 'ru' | 'mn' | 'en' = 'ru'): PresentationSlideDraft[] {
  return PRESENTATION_SLIDE_META.map((meta) => ({
    id: meta.id,
    title: meta.defaultTitle[lang],
    bullets: '',
    speakerNote: '',
  }));
}

export function buildPresentationDraftFromSubmission(
  mission: HypothesisMission,
  submission: HypothesisSubmission,
  lang: 'ru' | 'mn' | 'en' = 'ru'
): { title: string; slides: PresentationSlideDraft[] } {
  const title = mission.title[lang];
  const slides: PresentationSlideDraft[] = [
    {
      id: 'problem',
      title: PRESENTATION_SLIDE_META[0].defaultTitle[lang],
      bullets: mission.phenomenon[lang],
      speakerNote:
        lang === 'mn'
          ? 'Судалгааны асуудлыг өгөгдлийн хүснэгтээр тайлбарла.'
          : lang === 'en'
          ? 'Introduce the observed phenomenon before revealing any formula.'
          : 'Начните защиту с описания явления и почему нужен точный закон, а не догадка.',
    },
    {
      id: 'hypothesis',
      title: PRESENTATION_SLIDE_META[1].defaultTitle[lang],
      bullets: submission.hypothesisText.trim(),
      speakerNote:
        lang === 'mn'
          ? 'Таамгаа ямар хувьсагчаас хэрхэн хамаарахыг тод хэл.'
          : lang === 'en'
          ? 'State clearly which variable drives the effect and how you expect it to scale.'
          : 'Чётко назовите проверяемую связь между переменными и предсказание до опыта.',
    },
    {
      id: 'formula',
      title: PRESENTATION_SLIDE_META[2].defaultTitle[lang],
      bullets: submission.formulaText.trim()
        ? `${submission.formulaText.trim()}${
            mission.outputUnit ? `\nSI: [${mission.outputUnit}]` : ''
          }`
        : '',
      speakerNote:
        lang === 'mn'
          ? 'Томьёоны нэгж ба нууц цэгүүдийн шалгалтыг харуул.'
          : lang === 'en'
          ? 'Walk the jury through units and how the equation held up on unseen holdout points.'
          : 'Покажите жюри размерности СИ и совпадение на скрытых проверочных точках.',
    },
    {
      id: 'proof',
      title: PRESENTATION_SLIDE_META[3].defaultTitle[lang],
      bullets: submission.proofText.trim(),
      speakerNote:
        lang === 'mn'
          ? 'Мөр бүрийн шилжилт CAS-аар баталгаажсаныг онцол.'
          : lang === 'en'
          ? 'Highlight that each transition was independently audited by our deterministic CAS.'
          : 'Подчеркните, что каждый алгебраический переход проверен независимо через CAS.',
    },
    {
      id: 'limits',
      title: PRESENTATION_SLIDE_META[4].defaultTitle[lang],
      bullets: submission.falsificationText.trim(),
      speakerNote:
        lang === 'mn'
          ? 'Шинжлэх ухааны шударга байдал: загвар хаана эвдэрч болохыг өөрөө хэл.'
          : lang === 'en'
          ? 'Show epistemic honesty: explicitly state where your model fails.'
          : 'Главный признак сильного исследователя — честно назвать границу применимости модели.',
    },
  ];
  return { title, slides };
}

export function evaluateHypothesisSubmission(
  mission: HypothesisMission,
  submission: HypothesisSubmission,
  options?: HypothesisEvaluationOptions
): HypothesisEvaluationReport {
  const hyp = submission.hypothesisText.trim();
  const formulaRaw = submission.formulaText.trim();
  const proof = submission.proofText.trim();
  const fals = submission.falsificationText.trim();

  const criteria: CriterionCheck[] = [];
  let formulaCertificate: VerificationCertificate | null = null;
  const rowResults: RowCheckResult[] = [];
  let inductionReport: InductionReport | null = null;

  // 1. Hypothesis statement check
  const hypOk = hasCausalOrRelationalClaim(hyp);
  criteria.push({
    id: 'hypothesis_claim',
    label: {
      ru: 'Проверяемая гипотеза',
      mn: 'Шалгах боломжтой таамаг',
      en: 'Testable Hypothesis Claim',
    },
    passed: hypOk,
    required: true,
    detail: hypOk
      ? `Hypothesis states a testable relationship (${hyp.length} chars).`
      : 'State a clear relationship between variables (e.g. if X doubles, how does Y change?).',
  });

  // 2. Formula syntax & CAS/SI certificate
  const { lhsVar, rhsRaw } = extractRhsExpression(formulaRaw);
  const rhsParsed = parseMathAst(rhsRaw);
  const hasFormula = formulaRaw.length > 0 && rhsParsed.ok;

  if (formulaRaw) {
    if (mission.mode === 'dataset_physics') {
      const normalizedEq = formulaRaw.includes('=')
        ? formulaRaw
        : `${mission.outputSymbol ?? 'y'} = ${formulaRaw}`;
      formulaCertificate = verifyFormulaOrEquation(normalizedEq, {
        mode: 'dimensions',
        unitOverrides: mission.unitOverrides,
      });
    } else if (mission.mode === 'free') {
      formulaCertificate = verifyFormulaOrEquation(formulaRaw, {
        unitOverrides: mission.unitOverrides,
      });
    } else {
      // induction_math: check expression parse + show normalized formula
      const normalizedEq = formulaRaw.includes('=')
        ? formulaRaw
        : `${mission.outputSymbol ?? 'S'} = ${formulaRaw}`;
      formulaCertificate = verifyFormulaOrEquation(normalizedEq, {
        mode: 'auto',
        unitOverrides: mission.unitOverrides,
      });
    }
  }

  const formulaValidForMode =
    hasFormula &&
    (mission.mode !== 'free' ||
      (formulaCertificate !== null &&
        (formulaCertificate.status === 'verified' ||
          formulaCertificate.status === 'si_verified')));

  criteria.push({
    id: 'formula_syntax',
    label: {
      ru: mission.mode === 'free' ? 'Формула подтверждена CAS/СИ' : 'Корректная запись формулы',
      mn: mission.mode === 'free' ? 'CAS/СИ томьёо баталгаажсан' : 'Зөв бичигдсэн томьёо',
      en: mission.mode === 'free' ? 'Formula Verified by CAS/SI' : 'Valid Formula Syntax',
    },
    passed: formulaValidForMode,
    required: true,
    detail: !formulaRaw
      ? 'Enter your derived formula.'
      : !rhsParsed.ok
      ? `Parse error: ${rhsParsed.error}`
      : formulaCertificate
      ? `${formulaCertificate.status.toUpperCase()} (${formulaCertificate.reproChecksum}) — ${formulaCertificate.steps[formulaCertificate.steps.length - 1] ?? ''}`
      : `Parsed: ${rhsParsed.normalized}`,
  });

  // 3. Observation table & Holdout validation (for dataset & induction missions)
  if ((mission.visibleData || mission.holdoutData) && rhsParsed.ok) {
    const tol = mission.relativeTolerance ?? 0.02;
    const evalRows = (rows: DataRow[] | undefined, isHoldout: boolean) => {
      if (!rows) return;
      for (const row of rows) {
        const predicted = evaluateAst(rhsParsed.ast, row.inputs);
        if (predicted === null || !Number.isFinite(predicted)) {
          rowResults.push({
            inputs: row.inputs,
            expected: row.output,
            predicted: null,
            relError: null,
            pass: false,
            isHoldout,
          });
          continue;
        }
        const denom = Math.max(Math.abs(row.output), 1e-6);
        const relError = Math.abs(predicted - row.output) / denom;
        rowResults.push({
          inputs: row.inputs,
          expected: row.output,
          predicted,
          relError,
          pass: relError <= tol,
          isHoldout,
        });
      }
    };
    evalRows(mission.visibleData, false);
    evalRows(mission.holdoutData, true);

    const visibleRows = rowResults.filter((r) => !r.isHoldout);
    const holdoutRows = rowResults.filter((r) => r.isHoldout);
    const visiblePassed = visibleRows.length > 0 && visibleRows.every((r) => r.pass);
    const holdoutPassed = holdoutRows.length > 0 && holdoutRows.every((r) => r.pass);
    const visOkCount = visibleRows.filter((r) => r.pass).length;
    const holdOkCount = holdoutRows.filter((r) => r.pass).length;

    criteria.push({
      id: 'data_fit',
      label: {
        ru: 'Совпадение с таблицей опытов',
        mn: 'Хэмжилтийн хүснэгттэй таарах',
        en: 'Fits Experimental Data',
      },
      passed: visiblePassed,
      required: true,
      detail: `${visOkCount}/${visibleRows.length} observation rows matched within ±${(tol * 100).toFixed(tol < 0.001 ? 4 : 1)}%.`,
    });

    criteria.push({
      id: 'holdout_fit',
      label: {
        ru: 'Скрытая проверочная выборка (holdout)',
        mn: 'Нууц шалгах өгөгдөл (holdout)',
        en: 'Hidden Holdout Validation',
      },
      passed: holdoutPassed,
      required: true,
      detail: `${holdOkCount}/${holdoutRows.length} unseen holdout points matched (prevents guessing/overfitting).`,
    });
  } else if (mission.mode !== 'free') {
    criteria.push({
      id: 'data_fit',
      label: {
        ru: 'Совпадение с таблицей опытов',
        mn: 'Хэмжилтийн хүснэгттэй таарах',
        en: 'Fits Experimental Data',
      },
      passed: false,
      required: true,
      detail: 'Provide a valid parseable formula to test against the experimental rows.',
    });
    criteria.push({
      id: 'holdout_fit',
      label: {
        ru: 'Скрытая проверочная выборка (holdout)',
        mn: 'Нууц шалгах өгөгдөл (holdout)',
        en: 'Hidden Holdout Validation',
      },
      passed: false,
      required: true,
      detail: 'Provide a valid formula to validate on unseen holdout points.',
    });
  }

  // 4. SI Dimensional Check (physics) OR Real Symbolic Induction Proof (math)
  if (mission.mode === 'dataset_physics') {
    const siPass =
      formulaCertificate !== null &&
      formulaCertificate.status === 'si_verified' &&
      (!lhsVar || !mission.outputSymbol || lhsVar === mission.outputSymbol);
    criteria.push({
      id: 'si_or_induction',
      label: {
        ru: 'Проверка размерностей СИ',
        mn: 'СИ хэмжээсийн шалгалт',
        en: 'SI Dimensional Proof',
      },
      passed: siPass,
      required: true,
      detail:
        formulaCertificate?.dimensionReport?.summary ??
        'Enter an equation with consistent SI units (e.g. ' + mission.formulaPlaceholder + ').',
    });
  } else if (mission.mode === 'induction_math' && mission.inductionStepExpr) {
    if (rhsParsed.ok) {
      const baseN = mission.inductionBaseN ?? 1;
      const baseExpected = mission.inductionBaseValue ?? 1;
      const basePred = evaluateAst(rhsParsed.ast, { n: baseN });
      const basePass =
        basePred !== null && Number.isFinite(basePred) && Math.abs(basePred - baseExpected) < 1e-6;

      // Build symbolic AST for induction step:
      // LHS = f(n) + step(n)
      // RHS = f(n + 1)
      const stepParsed = parseMathAst(mission.inductionStepExpr);
      let stepPass = false;
      let stepDetails = 'Could not construct induction step.';
      if (stepParsed.ok) {
        const lhsAst: MathAstNode = {
          type: 'binary',
          op: '+',
          left: rhsParsed.ast,
          right: stepParsed.ast,
        };
        const nPlusOneAst: MathAstNode = {
          type: 'binary',
          op: '+',
          left: { type: 'var', name: 'n' },
          right: { type: 'num', value: 1 },
        };
        const rhsAst = replaceVarInAst(rhsParsed.ast, 'n', nPlusOneAst);
        const eq = checkAstEquivalence(lhsAst, rhsAst);
        stepPass = eq.equivalent;
        stepDetails = eq.equivalent
          ? `Base n=${baseN} holds (${basePred}), and induction step f(n) + ${mission.inductionStepExpr} ≡ f(n+1) verified across ${eq.validSamples} deterministic points.`
          : eq.counterexample
          ? `Induction step failed at n=${Object.values(eq.counterexample.env)[0]?.toFixed(2)}: f(n)+${mission.inductionStepExpr} = ${eq.counterexample.lhs.toFixed(4)} ≠ f(n+1) = ${eq.counterexample.rhs.toFixed(4)}.`
          : 'Induction step could not be verified.';
      }

      inductionReport = {
        basePass,
        baseN,
        baseExpected,
        basePredicted: basePred,
        stepPass,
        stepDetails,
      };
    }

    const indOk = Boolean(inductionReport && inductionReport.basePass && inductionReport.stepPass);
    criteria.push({
      id: 'si_or_induction',
      label: {
        ru: 'Символьное доказательство индукцией',
        mn: 'Индукцийн тэмдэгт баталгаа',
        en: 'Symbolic Induction Step Proof',
      },
      passed: indOk,
      required: true,
      detail: inductionReport
        ? inductionReport.stepDetails
        : 'Enter a formula in variable n to run automated base + induction step verification.',
    });
  }

  // 5. Written proof line-by-line CAS audit
  const proofLineChecks = auditProofLines(proof, mission.unitOverrides);
  const brokenProofLines = proofLineChecks.filter((p) => !p.pass).length;
  const proofHasSubstance = proof.length >= 25;
  const proofOk = proofHasSubstance && brokenProofLines === 0 && (mission.mode !== 'free' || proofLineChecks.length >= 1);

  criteria.push({
    id: 'proof_steps',
    label: {
      ru: 'Цепочка доказательства (проверка строк CAS)',
      mn: 'Баталгааны алхмууд (CAS мөр бүрээр)',
      en: 'Proof Chain (Line-by-Line CAS Audit)',
    },
    passed: proofOk,
    required: true,
    detail: !proofHasSubstance
      ? 'Write out your derivation steps clearly (minimum 25 characters).'
      : brokenProofLines > 0
      ? `Found ${brokenProofLines} invalid intermediate equation(s) inside your proof! Fix them below.`
      : proofLineChecks.length > 0
      ? `All ${proofLineChecks.length} inline equation(s) in your proof passed CAS/SI verification.`
      : 'Written derivation present (add explicit "=" steps to verify each algebraic transition automatically).',
  });

  // 6. Popperian Falsification / Boundary condition
  const falsOk = hasFalsificationOrLimit(fals);
  criteria.push({
    id: 'falsification',
    label: {
      ru: 'Критерий опровержения / граница модели',
      mn: 'Няцаах туршилт / загварын хязгаар',
      en: 'Falsification Test / Model Limit',
    },
    passed: falsOk,
    required: true,
    detail: falsOk
      ? 'Includes an explicit falsification condition or regime limit.'
      : 'Name a concrete experiment, counterexample, or limit (e.g., drag, large angle, → 0, → ∞, negative n) that would break your hypothesis.',
  });

  // 7. Defense Presentation Deck (5 slides + speaker notes + CAS check on inline slide equations)
  const shouldEvaluateDeck = Boolean(options?.requirePresentation || submission.presentationSlides);
  if (shouldEvaluateDeck) {
    const deckTitle = (submission.presentationTitle ?? '').trim();
    const slides = submission.presentationSlides ?? [];
    const filledSlides = slides.filter(
      (s) => s.title.trim().length >= 3 && s.bullets.trim().length >= 8
    );
    const notedSlides = slides.filter((s) => s.speakerNote.trim().length >= 10);
    const slideEquationAudits = slides.flatMap((s) => auditProofLines(s.bullets, mission.unitOverrides));
    const brokenSlideEq = slideEquationAudits.filter((a) => !a.pass).length;
    const deckPassed =
      deckTitle.length >= 5 &&
      filledSlides.length >= 4 &&
      notedSlides.length >= 2 &&
      brokenSlideEq === 0;

    criteria.push({
      id: 'presentation_deck',
      label: {
        ru: 'Презентация для защиты перед жюри (5 слайдов)',
        mn: 'Хамгаалалтын презентаци (5 слайд)',
        en: 'Jury Defense Presentation (5 Slides)',
      },
      passed: deckPassed,
      required: true,
      detail:
        brokenSlideEq > 0
          ? `Found ${brokenSlideEq} invalid equation(s) inside your slides — fix them before defending!`
          : deckTitle.length < 5
          ? 'Add a clear presentation title (≥ 5 chars).'
          : `Slides ready: ${filledSlides.length}/5 (need ≥ 4), speaker notes: ${notedSlides.length}/5 (need ≥ 2).`,
    });
  }

  const requiredCriteria = criteria.filter((c) => c.required);
  const passedCount = requiredCriteria.filter((c) => c.passed).length;
  const score = Math.round((passedCount / Math.max(1, requiredCriteria.length)) * 100);
  const passed = requiredCriteria.every((c) => c.passed);

  const reproChecksum = computeChecksum(
    `${mission.id}|${formulaRaw}|${passed}|${score}|${proofLineChecks.length}:${brokenProofLines}`
  );

  const summary = passed
    ? `All ${requiredCriteria.length}/${requiredCriteria.length} verification gates passed (${reproChecksum}).`
    : `Passed ${passedCount}/${requiredCriteria.length} gates — inspect failed checks${brokenProofLines > 0 ? ' and broken proof lines' : ''} below.`;

  return {
    missionId: mission.id,
    mode: mission.mode,
    passed,
    score,
    criteria,
    formulaCertificate,
    rowResults,
    inductionReport,
    proofLineChecks,
    brokenProofLines,
    reproChecksum,
    summary,
  };
}
