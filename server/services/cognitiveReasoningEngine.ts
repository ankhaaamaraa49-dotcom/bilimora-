import { KNOWLEDGE_GRAPH_NODES, type KnowledgeNode } from '../../src/data/knowledgeGraphData.ts';
import { SUBJECTS } from '../../src/data/subjects.ts';
import { ALL_700_DISCOVERIES, type FullDiscovery } from '../../src/data/discoveries700.ts';
import { getOrCreateProfile, type CognitiveSkillId } from '../cognitiveService.ts';
import { getShivaWorkspaceState } from './shivaEngine.ts';
import type { TeacherMode } from '../../src/types.ts';

export type QueryComplexityLevel = 'trivial' | 'standard' | 'analytical' | 'deep';

export interface QueryComplexityAssessment {
  level: QueryComplexityLevel;
  score: number;
  domains: string[];
  signals: string[];
  needsFirstPrinciples: boolean;
  needsQuantitativeVerification: boolean;
  isFrontierResearch?: boolean;
  isNovelFormula?: boolean;
}

const ALL_DISCOVERIES_FLAT: FullDiscovery[] = Object.values(ALL_700_DISCOVERIES).flat();

function tokenizeQuery(text: string): string[] {
  return String(text || '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}_+\-*/^.]+/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3);
}

/**
 * Classifies cognitive complexity of any incoming query so Archi allocates
 * System-2 thinking depth, timeout budget, and self-verification automatically.
 */
export function classifyQueryComplexity(
  message: string,
  context?: {
    mode?: TeacherMode;
    deepReasoning?: boolean;
    isCodingRequest?: boolean;
    isLargeProjectRequest?: boolean;
    isScienceLab?: boolean;
    isTheory?: boolean;
    isNovelFormula?: boolean;
    hasStudentAttempt?: boolean;
  }
): QueryComplexityAssessment {
  const input = String(message || '').trim();
  const lower = input.toLowerCase();
  const signals: string[] = [];
  const domains = new Set<string>();
  let score = 0;

  const isGreetingOnly =
    /^(?:привет(?:ик)?|здравствуй(?:те)?|салам|хай|салют|доброе?\s+(?:утро|день|вечер)|hi|hello|hey|спасибо|благодарю|спс|ок(?:ей)?|понял|ясно|да|нет|хаха+|ахах+|лол|хех|сайн\s+(?:байна\s+)?уу)[\s!.,?]*$/i.test(
      input
    ) &&
    !context?.hasStudentAttempt &&
    !context?.isCodingRequest;

  if (isGreetingOnly) {
    return {
      level: 'trivial',
      score: 0,
      domains: ['dialogue'],
      signals: ['casual_greeting'],
      needsFirstPrinciples: false,
      needsQuantitativeVerification: false,
      isFrontierResearch: false,
      isNovelFormula: false,
    };
  }

  if (input.length >= 140) {
    score += 18;
    signals.push('multi_constraint_prompt');
  }
  if (input.length >= 380) {
    score += 18;
    signals.push('long_problem_context');
  }

  if (/(?:почему|зачем|каким\s+образом|объясни\s+механизм|в\s+ч[её]м\s+разниц|сравни|плюсы\s+и\s+минусы|компромисс)/i.test(lower)) {
    score += 26;
    signals.push('causal_or_comparative');
  }
  if (/(?:докажи|доказательств|выведи|обоснуй|опровергн|контрпример|парадокс|противореч|аксиом|теорем|инвариант|предельн\w+\s+случа|лемм|от\s+противного|математическ\w+\s+индукц|г[её]дел|базельск|эллиптическ|когомолог)/i.test(lower)) {
    score += 34;
    domains.add('formal_proof');
    signals.push('proof_or_counterexample');
  }
  if (/(?:реши|найди|вычисли|интеграл|производн|дифференц|уравнен|матриц|вероятност|предел|система\s+уравн|оптимиз|\$=|\$\$|[=<>^]\s*\d)/i.test(lower)) {
    score += 26;
    domains.add('stem_quantitative');
    signals.push('quantitative_derivation');
  }
  if (/(?:физик|термодинам|квантов|относительност|электромагн|энтропи|орбит|закон\s+сохранения|механик|химия|реакц|стехиометр|равновеси|моль|биологи|генети|эволюц)/i.test(lower)) {
    score += 22;
    domains.add('natural_science');
    signals.push('scientific_laws');
  }
  if (/(?:спроектируй|архитектур|стратег|системн|масштаб|отказоустойчив|алгоритм|асимптотик|сложность\s+o\(|баз[ау]\s+данных|sql|код|отлад|уязвим)/i.test(lower)) {
    score += 28;
    domains.add('engineering');
    signals.push('systems_engineering');
  }
  if (/(?:agi|когнитив|метапознан|shiva|философ|эпистемолог|методолог|гипотез|исследован)/i.test(lower)) {
    score += 25;
    domains.add('research_cognition');
    signals.push('epistemic_synthesis');
  }

  if (context?.hasStudentAttempt) {
    score += 22;
    signals.push('student_attempt_audit');
  }
  if (context?.mode === 'proof' || context?.mode === 'researcher' || context?.mode === 'debater' || context?.mode === 'challenge' || context?.mode === 'architect') {
    score += 24;
    if (context.mode === 'proof') {
      domains.add('formal_proof');
    }
    signals.push(`deep_mode_${context.mode}`);
  }
  if (context?.isCodingRequest) {
    score += 26;
    domains.add('coding');
    signals.push('coding_task');
  }
  if (context?.isLargeProjectRequest || context?.isScienceLab || context?.isTheory || context?.deepReasoning) {
    score += 35;
    signals.push('explicit_deep_reasoning');
  }

  const isNovelFormula =
    Boolean(context?.isNovelFormula) ||
    /(?:(?:нов\p{L}*|оригинальн\p{L}*|неизвестн\p{L}*|никогда\s+не\s+существ\p{L}*|прорывн\p{L}*|сво[юйя]|собственн\p{L}*|novel|original|never\s+existed|new|шинэ)\s+(?:\p{L}+\s+){0,2}(?:ф?ормул\p{L}*|закон\p{L}*|уравнен\p{L}*|теорем\p{L}*|ги?е?поти?ез\p{L}*|formula|equation|law|conjecture|томьёо|хууль))|(?:(?:придум\p{L}*|изобрет\p{L}*|откро\p{L}*|вывед\p{L}*|созда\p{L}*|сдела\p{L}*|derive|invent|discover)\s+(?:\p{L}+\s+){0,3}(?:ф?ормул\p{L}*|закон\p{L}*|ги?е?поти?ез\p{L}*|formula|equation|conjecture|томьёо))/iu.test(
      lower
    );

  const isFrontierResearch =
    isNovelFormula ||
    /(?:задач\p{L}*\s+тысячел|проблем\p{L}*\s+тысячел|millennium\s+prize|институт\p{L}*\s+клэя|clay\s+math|гипотез\p{L}*\s+риман|riemann\s+hypothesis|дзет\p{L}*\s+функци\p{L}*\s+риман|\bp\s*(?:vs|против|=|!=|≠)\s*np\b|равенств\p{L}*\s+p\s+и\s+np|навье[\s–-]*стокс|navier[\s–-]*stokes|янг[\s–-]*миллс|yang[\s–-]*mills|щел\p{L}*\s+(?:в\s+спектре\s+)?масс|б[её]рч[\s–-]*суиннертон|birch[\s–-]*swinnerton|гипотез\p{L}*\s+ходж|hodge\s+conjecture|гипотез\p{L}*\s+пуанкаре|poincar[eé]\s+conjecture|гольдбах|goldbach|коллатц|collatz|нереш[её]нн\p{L}*\s+(?:проблем|задач)|олимпиад\p{L}*\s+(?:задач|уровн)|\b(?:imo|ipho|icho|ibo|ioi)\b|докажи\s+строг|высш\p{L}*\s+матем|тензорн\p{L}*\s+исчисл|квантов\p{L}*\s+теори\p{L}*\s+пол|общ\p{L}*\s+теори\p{L}*\s+относительн)/iu.test(
      lower
    );

  if (isNovelFormula) {
    score += 70;
    domains.add('novel_formula_synthesis');
    signals.push('novel_formula_discovery');
  }

  if (isFrontierResearch) {
    score += 65;
    domains.add('frontier_research');
    signals.push('frontier_millennium_or_olympiad');
  }

  let level: QueryComplexityLevel = 'standard';
  if (score >= 60) {
    level = 'deep';
  } else if (score >= 25) {
    level = 'analytical';
  }

  return {
    level,
    score: Math.min(100, score),
    domains: Array.from(domains),
    signals,
    needsFirstPrinciples: level === 'analytical' || level === 'deep' || isFrontierResearch,
    needsQuantitativeVerification:
      isFrontierResearch ||
      isNovelFormula ||
      domains.has('formal_proof') ||
      domains.has('stem_quantitative') ||
      domains.has('natural_science') ||
      Boolean(context?.isTheory),
    isFrontierResearch,
    isNovelFormula,
  };
}

function matchKnowledgeGraphNodes(words: string[], rawQuery: string, limit: number = 2): KnowledgeNode[] {
  if (words.length === 0) return [];
  const q = rawQuery.toLowerCase();
  const scored = KNOWLEDGE_GRAPH_NODES.map((node) => {
    let score = 0;
    const title = node.title.toLowerCase();
    const essence = node.essence.toLowerCase();
    const boundary = node.boundaryConditions.toLowerCase();
    const misc = node.misconception.toLowerCase();
    if (title.includes(q) || q.includes(title)) score += 12;
    for (const w of words) {
      if (title.includes(w)) score += 4;
      if (essence.includes(w)) score += 2;
      if (boundary.includes(w) || misc.includes(w)) score += 1.5;
    }
    return { node, score };
  });
  return scored
    .filter((s) => s.score >= 3.5)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((s) => s.node);
}

function matchCurriculumLessons(words: string[], rawQuery: string, limit: number = 2): string[] {
  if (words.length === 0) return [];
  const q = rawQuery.toLowerCase();
  const hits: Array<{ score: number; text: string }> = [];

  for (const sub of SUBJECTS) {
    for (const lesson of sub.sampleLessons) {
      let score = 0;
      const title = lesson.title.toLowerCase();
      const summary = lesson.summary.toLowerCase();
      if (title.includes(q)) score += 12;
      for (const w of words) {
        if (title.includes(w)) score += 4;
        if (summary.includes(w)) score += 1.5;
      }
      if (score >= 4) {
        hits.push({
          score,
          text: `${sub.name} (${lesson.title}): ${lesson.summary}${lesson.keyFormula ? ` | Формула: ${lesson.keyFormula}` : ''}`,
        });
      }
    }
  }

  return hits
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((h) => h.text);
}

function matchDiscoveries(words: string[], rawQuery: string, limit: number = 2): string[] {
  if (words.length === 0) return [];
  const q = rawQuery.toLowerCase();
  const scored = ALL_DISCOVERIES_FLAT.map((d) => {
    let score = 0;
    const title = d.discovery.toLowerCase();
    const who = d.who.toLowerCase();
    const expl = d.explanation.toLowerCase();
    if (title.includes(q) || who.includes(q)) score += 10;
    for (const w of words) {
      if (title.includes(w)) score += 3;
      if (who.includes(w)) score += 2;
      if (expl.includes(w)) score += 1.2;
    }
    return { d, score };
  });

  return scored
    .filter((s) => s.score >= 4)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((s) => `${s.d.discovery} (${s.d.who}, ${s.d.year}): ${s.d.explanation.slice(0, 180)}`);
}

/**
 * Retrieves grounded factual context from Bilimora's Knowledge Graph, 700 Discoveries,
 * 2,280-lesson curriculum, user Cognitive Error DNA, and SHIVA World Model when relevant.
 */
export function retrieveRichKnowledgeContext(
  query: string,
  options?: { userKey?: string; complexityLevel?: QueryComplexityLevel }
): {
  contextBlock: string;
  matchedNodes: string[];
  hasUserProfileHints: boolean;
} {
  if (options?.complexityLevel === 'trivial') {
    return { contextBlock: '', matchedNodes: [], hasUserProfileHints: false };
  }

  const words = tokenizeQuery(query);
  const sections: string[] = [];

  const graphNodes = matchKnowledgeGraphNodes(words, query, 2);
  if (graphNodes.length > 0) {
    sections.push(
      'УЗЛЫ ГРАФА ЗНАНИЙ (опирайся на точные формулы, границы применимости и предупреждай частые ошибки):',
      ...graphNodes.map(
        (n) =>
          `• ${n.title} [${n.domain}]: ${n.coreFormula} — ${n.essence} | Границы: ${n.boundaryConditions} | Частая ошибка: ${n.misconception}`
      )
    );
  }

  const lessons = matchCurriculumLessons(words, query, 2);
  if (lessons.length > 0) {
    sections.push('ОПОРА НА КУРСЫ BILIMORA:', ...lessons.map((l) => `• ${l}`));
  }

  const discoveries = matchDiscoveries(words, query, 2);
  if (discoveries.length > 0) {
    sections.push('ПРОВЕРЕННЫЕ ОТКРЫТИЯ И ИСТОЧНИКИ:', ...discoveries.map((d) => `• ${d}`));
  }

  let hasUserProfileHints = false;
  if (options?.userKey) {
    try {
      const profile = getOrCreateProfile(options.userKey);
      const skills = Object.values(profile.skills) as Array<{
        id: CognitiveSkillId;
        name: string;
        level: number;
        tasksCompleted: number;
      }>;
      const weakSkills = skills
        .filter((s) => s.tasksCompleted > 0)
        .sort((a, b) => a.level - b.level)
        .slice(0, 2);
      const topErrors = Object.values(profile.errorDna)
        .filter((e) => e.count > 0)
        .sort((a, b) => b.count - a.count)
        .slice(0, 2);

      if (weakSkills.length > 0 || topErrors.length > 0) {
        hasUserProfileHints = true;
        const notes: string[] = [];
        if (weakSkills.length > 0) {
          notes.push(`зоны роста: ${weakSkills.map((s) => `${s.name} (${s.level}/100)`).join(', ')}`);
        }
        if (topErrors.length > 0) {
          notes.push(`частые ошибки в прошлом: ${topErrors.map((e) => `${e.label} (${e.count}x)`).join(', ')}`);
        }
        notes.push(`самостоятельность: ${profile.humanFirst.independenceRatio}%`);
        sections.push(`КОГНИТИВНЫЙ ПРОФИЛЬ УЧЕНИКА (аккуратно учитывай при проверке шагов): ${notes.join('; ')}.`);
      }

      if (/\b(?:shiva|шива|мир|физик\w*\s+симуляц|гравитац|столкновен|агент\s+в\s+мире)/i.test(query)) {
        const shiva = getShivaWorkspaceState(options.userKey);
        if (shiva?.cognitive?.currentHypothesis) {
          sections.push(
            `АКТИВНОЕ СОСТОЯНИЕ SHIVA WORLD MODEL: циклов=${shiva.cognitive.cycleCount}, цель="${shiva.cognitive.currentGoal}", гипотеза="${shiva.cognitive.currentHypothesis}".`
          );
        }
      }
    } catch {
      // Optional user context enrichment; fail soft
    }
  }

  return {
    contextBlock: sections.length > 0 ? `\nПРОВЕРЕННАЯ БАЗА ЗНАНИЙ И КОНТЕКСТ:\n${sections.join('\n')}` : '',
    matchedNodes: graphNodes.map((n) => n.id),
    hasUserProfileHints,
  };
}

/**
 * Builds an internal System-2 reasoning and self-verification protocol scaled to task complexity.
 */
export function buildSystem2ReasoningProtocol(
  assessment: QueryComplexityAssessment,
  options?: { isCodingRequest?: boolean }
): string {
  if (assessment.level === 'trivial') return '';

  const rules: string[] = [
    'МЫШЛЕНИЕ SYSTEM-2 И САМОПРОВЕРКА (ВЫПОЛНЯЙ ВНУТРЕННЕ ПЕРЕД ОТВЕТОМ, НЕ ПИШИ КАК «СЕКРЕТНЫЕ ЛОГИ»):',
    '1. Декомпозиция: разбей задачу на независимые подзадачи, выпиши явные ограничения, неизвестные и скрытые допущения.',
    '2. Первые принципы вместо шаблонов: объясняй и выводи ответ из базовых законов и причинно-следственных механизмов, а не поверхностных пересказов.',
  ];

  if (assessment.needsQuantitativeVerification) {
    rules.push(
      '3. Количественная верификация: проверь знаки, область определения, предельные случаи ($x \\to 0, x \\to \\infty$), законы сохранения и равенство размерностей ($[\\text{LHS}] = [\\text{RHS}]$).',
      '4. Поиск контрпримера: мысленно проверь, не ломается ли утверждение на граничном случае или вырожденном входе; если данных условия не хватает — прямо назови недостающие величины.'
    );
  } else if (options?.isCodingRequest) {
    rules.push(
      '3. Верификация кода: проследи путь данных на пустом входе, `null`/`undefined`, асинхронных сбоях, конкурентных вызовах и проверь согласованность имён/импортов/типов между модулями.'
    );
  } else if (assessment.level === 'deep') {
    rules.push(
      '3. Альтернативные гипотезы и контраргументы: проверь минимум 1 конкурирующее объяснение или скрытый компромисс и честно обозначь границы применимости вывода.'
    );
  }

  if (assessment.isFrontierResearch) {
    rules.push(
      '',
      'РЕЖИМ ЗАДАЧ ТЫСЯЧЕЛЕТИЯ, ПЕРЕДОВОЙ НАУКИ И ОЛИМПИАДНОГО ДОКАЗАТЕЛЬСТВА (FRONTIER RIGOR):',
      '• Точный статус 7 задач тысячелетия (Clay Mathematics Institute):',
      '  - РЕШЕНА: гипотеза Пуанкаре — доказана Григорием Перельманом (2003, поток Риччи с хирургией, развитие метода Гамильтона).',
      '  - ОТКРЫТЫ (НЕ ДОКАЗАНЫ): (1) Гипотеза Римана, (2) P vs NP, (3) Существование и гладкость решений уравнений Навье–Стокса, (4) Существование теории Янга–Миллса и щель в спектре масс, (5) Гипотеза Бёрча–Свиннертон-Дайера, (6) Гипотеза Ходжа.',
      '• НИКОГДА не выдавай набросок, эвристику или неполную цепочку за «доказательство» открытой задачи тысячелетия!',
      '• Обязательный 6-шаговый цикл для сверхсложных задач по всем наукам (IMO/IPhO/IChO/IBO/IOI и исследовательский уровень):',
      '  1) Строгая формализация: кванторы, область определения, пространства, допущения, граничные и начальные условия.',
      '  2) Известный базис и барьеры: доказанные теоремы, частные случаи и причины, почему наивные подходы не срабатывают (например: релятивизация/натуральные доказательства/алгебраизация для P vs NP).',
      '  3) Эквивалентные переформулировки и инварианты (симметрии, экстремальный принцип, порождающие функции, законы сохранения).',
      '  4) Пошаговый вывод/доказательство без пропусков («очевидно» запрещено) с проверкой размерностей [LHS]=[RHS] и знаков.',
      '  5) Двойная независимая проверка: проверь результат вторым способом (подстановка малых n, предельные переходы, численная оценка, контрпримеры, вырожденные случаи).',
      '  6) Честный вердикт: чётко отдели строго доказанную часть от эвристики, гипотезы и открытой проблемы.'
    );
  }

  if (assessment.isNovelFormula) {
    rules.push(
      '',
      'РЕЖИМ СТРОГОГО НАУЧНОГО РЕЦЕНЗЕНТА («УЧЁНЫЙ» — ПРОВЕРЯЙ ВНУТРЕННЕ ПЕРЕД ОТВЕТОМ):',
      '• Сначала рамки, система единиц СИ, граничные условия и точное определение каждой переменной (не смешивай поток стирания, взаимную информацию и скорость переходов).',
      '• Для КАЖДОГО уравнения и каждой Π-комбинации выпиши степени размерностей [M^a L^b T^c Θ^d ...] слева и справа и проверь счёт переменных/размерностей; при несовпадении ОСТАНОВИ вывод и исправь модель.',
      '• Чётко разделяй статусы: [Факт / теорема], [Вывод при допущениях], [Гипотеза / кандидатная модель].',
      '• Не уверен в имени автора, названии теоремы или коэффициенте — пиши «требует проверки». Проверяй знаки, суммы и индексы (не теряй минус и ∑).',
      '• Проверь 2–3 предела (включая проверку, входит ли переменная предела явно в формулу!) и 1 жёсткий контрпример с сопоставимыми величинами (не путай тепловой поток с квантовым пределом скорости).',
      '• Для каждого свободного параметра укажи способ измерения или пометь «непроверяемый параметр», и обязательно перечисли минимум 1–2 слабых места модели.'
    );
  }

  if (!assessment.isFrontierResearch && assessment.domains.includes('formal_proof')) {
    rules.push(
      '',
      'ПРОТОКОЛ СТРОГОГО ДОКАЗАТЕЛЬСТВА И АУДИТА РЕЦЕНЗЕНТА (6 ЭТАПОВ):',
      '1) **Интуиция «как ребёнку» (2–3 фразы)**: сначала дай яркую жизненную картинку, чтобы суть была видна даже без формул.',
      '2) **Точная формулировка**: кванторы, область определения, допущения и граничные случаи.',
      '3) **Стратегия и леммы**: ключевой инвариант, метод (от противного, индукция, экстремальный принцип, биекция, энергетический метод).',
      '4) **Полное доказательство**: шаг за шагом без пропусков («очевидно» и «легко видеть» запрещены), формулы в KaTeX.',
      '5) **Двойная независимая проверка**: проверь на малых n, предельных случаях, размерностях [LHS]=[RHS] и попытайся построить контрпример.',
      '6) **Вердикт рецензента**: явно укажи, строго ли доказано утверждение, либо назови конкретный пробел/недоказанную лемму.'
    );
  }

  rules.push(
    '5. Калибровка честности: строго разделяй доказанные факты/теоремы и гипотезы/оценки; никогда не выдумывай несуществующие числа, статьи, модули или метрики.'
  );

  return `\n${rules.join('\n')}`;
}

export function buildExplainLevelDirective(level: string): string {
  switch (level) {
    case 'child':
      return [
        'УРОВЕНЬ ПОДАЧИ «КАК РЕБЁНКУ (7–10 ЛЕТ)»:',
        '• Объясняй даже самую сложную научную тему, теорему или задачу тысячелетия так, чтобы её с восторгом понял любознательный 7-летний ребёнок!',
        '• Используй понятные образы из жизни: яблоки, кубики, качели, пицца, речка, верёвочка, конструктор, карманный фонарик.',
        '• НИКАКОГО необъяснённого жаргона и тяжёлых формул (если без термина нельзя — сразу переведи его в простую картинку).',
        '• Короткие живые абзацы, одна маленькая история-аналогия, и в конце — 1 весёлый вопрос-загадка для ребёнка.',
      ].join('\n');
    case 'ladder':
      return [
        'УРОВЕНЬ ПОДАЧИ «ЛЕСТНИЦА ПОНИМАНИЯ (5 УРОВНЕЙ)»:',
        'Строго структурируй ответ ровно на 5 ступеней — от полного нуля до переднего края науки:',
        '### 1. Ребёнку (7 лет)',
        'Живая история-аналогия из повседневной жизни (игрушки, кухня, двор), без формул и жаргона.',
        '### 2. Школьнику',
        'Понятный механизм, причина и следствие, наглядный пример.',
        '### 3. Студенту',
        'Строгие определения, ключевые уравнения в KaTeX и проверка размерностей/условий.',
        '### 4. Олимпиаднику',
        'Нестандартный взгляд, инварианты, граничные случаи, ловушки и контрпримеры.',
        '### 5. Учёному / Исследователю',
        'Формальная постановка, доказанные частные результаты, главные барьеры, открытые вопросы и честный научный статус (для задач тысячелетия — никогда не выдавай гипотезу за доказательство).',
      ].join('\n');
    case 'academic':
      return 'УРОВЕНЬ ПОДАЧИ «АКАДЕМИЧЕСКИЙ»: точные формулировки и аккуратная аргументация; формулы в KaTeX используй там, где задача или тема действительно требует математики/физики/химии.';
    case 'deep':
      return [
        'УРОВЕНЬ ПОДАЧИ «УГЛУБЛЁННЫЙ / ОЛИМПИАДА И НАУКА»:',
        '• Подробный строгий вывод без пропусков, анализ допущений, граничных условий и пределов применимости моделей.',
        '• Для доказательств обязательно выполняй двойную независимую проверку (малые n, пределы, размерности, поиск контрпримера) и добавляй короткий **Вердикт рецензента**.',
        '• Для открытых задач тысячелетия честно разделяй доказанные теоремы, барьеры и открытую часть.',
      ].join('\n');
    case 'simple':
    default:
      return 'УРОВЕНЬ ПОДАЧИ «ПРОСТО»: говори живым, тёплым, разговорным языком с яркими аналогиями из жизни, без тяжёлого канцелярита — но содержательно, с огоньком любопытства и интересными деталями.';
  }
}

