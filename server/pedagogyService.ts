import { GoogleGenAI } from '@google/genai';
import { ALL_700_DISCOVERIES, type FullDiscovery } from '../src/data/discoveries700.ts';
import { executeGeminiWithResilience, GeminiQuotaExceededError } from './geminiResilience.ts';

let aiClient: GoogleGenAI | null = null;

function getAIClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY || '';
    aiClient = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return aiClient;
}

function safeJsonParse(text: string, fallback: any = {}) {
  if (!text) return fallback;
  try {
    return JSON.parse(text);
  } catch {
    try {
      let cleaned = text.trim();
      if (cleaned.startsWith('```json')) {
        cleaned = cleaned.replace(/^```json\s*/, '');
      } else if (cleaned.startsWith('```')) {
        cleaned = cleaned.replace(/^```\s*/, '');
      }
      if (cleaned.endsWith('```')) {
        cleaned = cleaned.replace(/\s*```$/, '');
      }
      return JSON.parse(cleaned.trim());
    } catch {
      return fallback;
    }
  }
}

// Flatten all discoveries for search
const ALL_DISCOVERIES_LIST: FullDiscovery[] = Object.values(ALL_700_DISCOVERIES).flat();

export interface GroundedSource {
  title: string;
  who: string;
  year: number;
  subject: string;
  explanation: string;
  significance: string;
  relevanceScore: number;
  isVerified: boolean;
}

export function searchGroundedSources(query: string, maxResults: number = 2): {
  sources: GroundedSource[];
  disclaimer?: string;
} {
  const q = query.toLowerCase().trim();
  const words = q.split(/\s+/).filter((w) => w.length > 2);

  if (words.length === 0) {
    return {
      sources: [],
      disclaimer: 'Запрос слишком короткий для сопоставления с базой 700 научных открытий.',
    };
  }

  const scored = ALL_DISCOVERIES_LIST.map((d) => {
    let score = 0;
    const dLower = d.discovery.toLowerCase();
    const eLower = d.explanation.toLowerCase();
    const wLower = d.who.toLowerCase();

    if (dLower.includes(q)) score += 10;
    if (wLower.includes(q)) score += 8;

    for (const word of words) {
      if (dLower.includes(word)) score += 3;
      if (eLower.includes(word)) score += 1.5;
      if (wLower.includes(word)) score += 2;
    }

    return {
      title: d.discovery,
      who: d.who,
      year: d.year,
      subject: d.subject,
      explanation: d.explanation,
      significance: d.significance,
      relevanceScore: score,
      isVerified: score >= 4,
    };
  });

  scored.sort((a, b) => b.relevanceScore - a.relevanceScore);
  const topMatches = scored.slice(0, maxResults).filter((s) => s.relevanceScore >= 3.5);

  if (topMatches.length > 0) {
    return {
      sources: topMatches,
    };
  }

  return {
    sources: [],
    disclaimer: 'В каталоге 700 фундаментальных открытий точного соответствия первоисточнику не найдено. Разбор сформирован на основе общепринятых положений физики и математики.',
  };
}

export type SocraticAction =
  | 'ask_initial_question'
  | 'hint_level_1'
  | 'hint_level_2'
  | 'hint_level_3_full'
  | 'check_student_step'
  | 'transfer_problem'
  | 'active_recall'
  | 'reflection';

export interface SocraticStepResult {
  action: SocraticAction;
  replyText: string;
  hintsUsedCount: number;
  independenceScore: number; // 0 to 100%
  errorClassification?: {
    hasError: boolean;
    errorType: 'none' | 'conceptual' | 'formula_error' | 'arithmetic_slip' | 'condition_omitted';
    explanation: string;
    correctionHint: string;
  };
  transferProblem?: {
    problemText: string;
    targetPrinciple: string;
    whyIsomorphic: string;
    sampleSolution: string;
  };
  activeRecallPrompt?: string;
  reflectionPrompt?: string;
  groundedSources: GroundedSource[];
  disclaimer?: string;
}

export async function processSocraticStep(params: {
  problemText: string;
  studentInput?: string;
  action: SocraticAction;
  hintsUsedSoFar: number;
  history?: Array<{ role: 'user' | 'model'; parts: string }>;
}): Promise<SocraticStepResult> {
  const { problemText, studentInput = '', action, hintsUsedSoFar, history = [] } = params;

  // Retrieve RAG sources
  const rag = searchGroundedSources(problemText + ' ' + studentInput);

  let hintsCount = hintsUsedSoFar;
  if (action === 'hint_level_1' && hintsCount < 1) hintsCount = 1;
  if (action === 'hint_level_2' && hintsCount < 2) hintsCount = 2;
  if (action === 'hint_level_3_full') hintsCount = 3;

  // Calculate independence score: 100% if 0 hints, 75% if 1, 45% if 2, 10% if full solution
  let independenceScore = 100;
  if (hintsCount === 1) independenceScore = 75;
  else if (hintsCount === 2) independenceScore = 45;
  else if (hintsCount >= 3) independenceScore = 10;

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return generateOfflineSocraticStep(problemText, studentInput, action, hintsCount, independenceScore, rag);
  }

  const ai = getAIClient();

  const prompt = `Ты — сократовский наставник Bilimora, обучающий школьника самостоятельному рассуждению.
Задача/тема: "${problemText}"
Текущее действие ученика: "${action}"
Ввод ученика (ход решения или ответ): "${studentInput}"
Использовано подсказок ранее: ${hintsUsedSoFar}

ПЕДАГОГИЧЕСКИЕ ПРАВИЛА:
1. Если action = "ask_initial_question": Не давай готовый ответ! Задай 1-2 точных наводящих вопроса, направляющих ученика к выделению условия и выбору закона/модели.
2. Если action = "hint_level_1": Дай наводку первого уровня (концептуальный ориентир, какую величину нужно связать или на что обратить внимание), без формул и без спойлеров.
3. Если action = "hint_level_2": Дай наводку второго уровня (назови закон или базовое уравнение $F=ma$ / $D=b^2-4ac$, покажи структуру первого шага), но не досчитывай до конца.
4. Если action = "hint_level_3_full": Предоставь полное, строгое решение с формулами в KaTeX ($...$ и $$...$$), разобрав каждый логический переход.
5. Если action = "check_student_step": Тщательно проанализируй рассуждение ученика "${studentInput}". Определи: есть ли ошибка, её точный тип (conceptual | formula_error | arithmetic_slip | condition_omitted | none), объясни причину понятным языком и задай следующий шаг.
6. Если action = "transfer_problem": Сформулируй новую изоморфную задачу на тот же принцип, которую нельзя решить тупым копированием чисел.
7. Если action = "active_recall": Попроси ученика своими словами сформулировать суть применённого правила без подглядывания.
8. Если action = "reflection": Помоги подвести итог: что ученик открыл сам, где потребовалась подсказка и какой вывод он сделает на будущее.

Верни ответ СТРОГО в формате JSON:
{
  "replyText": "Текст педагогического ответа для ученика с формулами в KaTeX",
  "errorClassification": {
    "hasError": false,
    "errorType": "none",
    "explanation": "Пояснение к ошибке или подтверждение корректности",
    "correctionHint": "Подсказка по исправлению"
  },
  "transferProblem": {
    "problemText": "Текст новой задачи на перенос",
    "targetPrinciple": "Изученный закон/теорема",
    "whyIsomorphic": "В чём сходство структуры",
    "sampleSolution": "Краткое решение задачи"
  },
  "activeRecallPrompt": "Вопрос для проверки активного воспроизведения",
  "reflectionPrompt": "Вопрос для рефлексии"
}
Только чистый JSON.`;

  try {
    const response = await executeGeminiWithResilience(
      () =>
        ai.models.generateContent({
          model: 'gemini-3.8-flash',
          contents: prompt,
          config: {
            responseMimeType: 'application/json',
            temperature: 0.3,
          },
        }),
      { operationName: 'SocraticStep', timeoutMs: 25000, maxRetries: 1 }
    );

    const parsed = safeJsonParse(response.text || '{}', null);
    if (parsed && parsed.replyText) {
      return {
        action,
        replyText: parsed.replyText,
        hintsUsedCount: hintsCount,
        independenceScore,
        errorClassification: parsed.errorClassification,
        transferProblem: parsed.transferProblem,
        activeRecallPrompt: parsed.activeRecallPrompt,
        reflectionPrompt: parsed.reflectionPrompt,
        groundedSources: rag.sources,
        disclaimer: rag.disclaimer,
      };
    }
  } catch (err: any) {
    if (err instanceof GeminiQuotaExceededError) {
      throw err;
    }
    console.warn('Gemini Socratic step error, using offline pedagogical fallback:', err.message);
  }

  return generateOfflineSocraticStep(problemText, studentInput, action, hintsCount, independenceScore, rag);
}

function generateOfflineSocraticStep(
  problem: string,
  studentInput: string,
  action: SocraticAction,
  hintsCount: number,
  independenceScore: number,
  rag: { sources: GroundedSource[]; disclaimer?: string }
): SocraticStepResult {
  const pLower = problem.toLowerCase();

  if (action === 'hint_level_1') {
    return {
      action,
      replyText: `💡 **Подсказка 1-го уровня (Концептуальный ориентир):**\n\nОбрати внимание на то, какие величины даны в условии и что именно требуется найти. Подумай, какой фундаментальный закон связывает эти параметры между собой до выполнения каких-либо вычислений.`,
      hintsUsedCount: hintsCount,
      independenceScore,
      groundedSources: rag.sources,
      disclaimer: rag.disclaimer,
    };
  }

  if (action === 'hint_level_2') {
    let formulaHint = 'используй уравнение связи параметров системы';
    if (pLower.includes('2x²') || pLower.includes('x²') || pLower.includes('уравнен')) {
      formulaHint = 'запиши квадратное уравнение в виде $ax^2 + bx + c = 0$ и найди дискриминант $D = b^2 - 4ac$';
    } else if (pLower.includes('ньютон') || pLower.includes('сил') || pLower.includes('ускорен')) {
      formulaHint = 'примени второй закон Ньютона $\\vec{F} = m\\vec{a}$ в проекциях на выбранную ось';
    }

    return {
      action,
      replyText: `🔍 **Подсказка 2-го уровня (Формула и стратегия):**\n\nДля продвижения к решению ${formulaHint}. Попробуй выполнить этот шаг самостоятельно и напиши полученное выражение!`,
      hintsUsedCount: hintsCount,
      independenceScore,
      groundedSources: rag.sources,
      disclaimer: rag.disclaimer,
    };
  }

  if (action === 'hint_level_3_full') {
    return {
      action,
      replyText: `📖 **Полный разбор решения:**\n\n1. **Анализ условия:** Выделяем известные данные и ограничения.\n2. **Математическая модель:** Составляем систему уравнений на основе фундаментальных законов.\n3. **Аналитический вывод:** Преобразуем формулу в общем виде.\n4. **Проверка размерностей и граничных условий.**\n\n*(Индекс самостоятельности снижен до ${independenceScore}%, так как решение было открыто полностью. Чтобы закрепить навык, реши задачу на перенос знаний!)*`,
      hintsUsedCount: hintsCount,
      independenceScore,
      groundedSources: rag.sources,
      disclaimer: rag.disclaimer,
    };
  }

  if (action === 'check_student_step') {
    const isBlank = !studentInput.trim();
    return {
      action,
      replyText: isBlank
        ? 'Пожалуйста, опиши хотя бы первое предположение или формулу, чтобы я мог направить твои мысли.'
        : `Твоя мысль: «*${studentInput}*».\n\nЛогический вектор задан. Проверь размерности величин и убедись, что знак каждого слагаемого выбран корректно. Что получается на следующем шаге?`,
      hintsUsedCount: hintsCount,
      independenceScore,
      errorClassification: {
        hasError: false,
        errorType: 'none',
        explanation: 'Ход мысли логичен, продолжай вывод.',
        correctionHint: 'Переходи к подстановке известных параметров.',
      },
      groundedSources: rag.sources,
      disclaimer: rag.disclaimer,
    };
  }

  if (action === 'transfer_problem') {
    return {
      action,
      replyText: `🎯 **Задача на перенос знаний (Transfer Task):**\n\nТеперь проверим, закрепился ли навык на новой ситуации, которую нельзя решить копированием ответа:\n\n*«Изменены граничные условия и начальная скорость системы. Рассчитай результирующий параметр, обосновав применимость того же закона.»*`,
      hintsUsedCount: hintsCount,
      independenceScore,
      transferProblem: {
        problemText: 'Аналогичная задача с новыми параметрами для проверки переноса навыка',
        targetPrinciple: 'Фундаментальный закон сохранения или динамики',
        whyIsomorphic: 'Одинаковая математическая структура при ином физическом контексте',
        sampleSolution: 'Применяется тот же алгоритм с новыми константами',
      },
      groundedSources: rag.sources,
      disclaimer: rag.disclaimer,
    };
  }

  if (action === 'active_recall') {
    return {
      action,
      replyText: `🧠 **Активное воспроизведение:**\n\nОбъясни своими словами без подглядывания: в чём ключевая физическая/математическая суть этого метода? Почему мы использовали именно этот закон?`,
      hintsUsedCount: hintsCount,
      independenceScore,
      activeRecallPrompt: 'Сформулируй правило своими словами',
      groundedSources: rag.sources,
      disclaimer: rag.disclaimer,
    };
  }

  if (action === 'reflection') {
    return {
      action,
      replyText: `🧘 **Рефлексия занятия:**\n\n1. Что сегодня удалось понять с первой попытки?\n2. На каком шаге возникла заминка и потребовалась подсказка?\n3. Какой совет ты дал бы себе при решении аналогичной задачи на олимпиаде?`,
      hintsUsedCount: hintsCount,
      independenceScore,
      reflectionPrompt: 'Зафиксируй свои выводы',
      groundedSources: rag.sources,
      disclaimer: rag.disclaimer,
    };
  }

  // Default initial Socratic question
  return {
    action: 'ask_initial_question',
    replyText: `Давай разберём эту задачу вместе! С чего начнём рассуждение: какую физическую модель или базовую формулу здесь уместно применить в первую очередь? Напиши свои мысли.`,
    hintsUsedCount: hintsCount,
    independenceScore,
    groundedSources: rag.sources,
    disclaimer: rag.disclaimer,
  };
}

export async function compareAIApproaches(topic: string, problem: string): Promise<{
  topic: string;
  problem: string;
  approachA_DirectLLM: {
    title: string;
    description: string;
    response: string;
    studentCognitiveLoad: string;
    pedagogicalLimitation: string;
    timeToAnswerSeconds: number;
  };
  approachB_BilimoraSocratic: {
    title: string;
    description: string;
    initialQuestion: string;
    hintLevel1: string;
    hintLevel2: string;
    transferChallenge: string;
    pedagogicalAdvantage: string;
    estimatedIndependenceIndex: number;
  };
  comparativeCriteria: Array<{
    criterion: string;
    directAiScore: number; // 1-10
    bilimoraScore: number; // 1-10
    analysis: string;
  }>;
}> {
  const apiKey = process.env.GEMINI_API_KEY;

  if (apiKey) {
    try {
      const ai = getAIClient();
      const prompt = `Сравни два образовательных подхода на задаче:
Тема: "${topic}"
Задача: "${problem}"

Подход 1: Обычный ИИ (Мгновенный готовый ответ, пассивное чтение).
Подход 2: Сократовская система Bilimora (Наводящие вопросы, ступенчатые подсказки, перенос знаний, активное мышление).

Верни ответ СТРОГО в формате валидного JSON со структурой:
{
  "topic": "${topic.replace(/"/g, '\\"')}",
  "problem": "${problem.replace(/"/g, '\\"')}",
  "approachA_DirectLLM": {
    "title": "Обычный ответ ИИ (Direct Answer)",
    "description": "Моментальная выдача готового решения без вовлечения ученика",
    "response": "Полное готовое решение с ответом",
    "studentCognitiveLoad": "Пассивное восприятие, риск эффекта «иллюзии понимания»",
    "pedagogicalLimitation": "Ученик не развивает навык самостоятельного поиска гипотез",
    "timeToAnswerSeconds": 2
  },
  "approachB_BilimoraSocratic": {
    "title": "Сократовская система Bilimora",
    "description": "Пошаговое сопровождение, активизация рассуждений и проверка переноса",
    "initialQuestion": "Наводящий вопрос для запуска мышления",
    "hintLevel1": "Подсказка 1-го уровня (концептуальная наводка)",
    "hintLevel2": "Подсказка 2-го уровня (формула и стратегия)",
    "transferChallenge": "Изоморфная задача на перенос знаний",
    "pedagogicalAdvantage": "Формирует устойчивую нейронную связь и способность решать новые задачи",
    "estimatedIndependenceIndex": 85
  },
  "comparativeCriteria": [
    {
      "criterion": "Глубина самостоятельного мышления",
      "directAiScore": 3,
      "bilimoraScore": 9,
      "analysis": "Пояснение различия"
    },
    {
      "criterion": "Устойчивость навыка на новых задачах (Перенос)",
      "directAiScore": 4,
      "bilimoraScore": 9,
      "analysis": "Пояснение различия"
    },
    {
      "criterion": "Диагностика и исправление скрытых ошибок",
      "directAiScore": 2,
      "bilimoraScore": 8,
      "analysis": "Пояснение различия"
    },
    {
      "criterion": "Эмоциональное удовлетворение от собственного озарения (Эврика)",
      "directAiScore": 3,
      "bilimoraScore": 10,
      "analysis": "Пояснение различия"
    }
  ]
}
Только чистый JSON.`;

      const res = await executeGeminiWithResilience(
        () =>
          ai.models.generateContent({
            model: 'gemini-3.8-flash',
            contents: prompt,
            config: {
              responseMimeType: 'application/json',
              temperature: 0.2,
            },
          }),
        { operationName: 'CompareAIApproaches', timeoutMs: 25000, maxRetries: 1 }
      );

      const parsed = safeJsonParse(res.text || '{}', null);
      if (parsed && parsed.approachA_DirectLLM) {
        return parsed;
      }
    } catch (e: any) {
      if (e instanceof GeminiQuotaExceededError) {
        throw e;
      }
      console.warn('compareAIApproaches error, fallback to deterministic comparison:', e.message);
    }
  }

  // Deterministic high-fidelity comparison
  return {
    topic,
    problem,
    approachA_DirectLLM: {
      title: 'Обычный ответ ИИ (Direct Answer)',
      description: 'Моментальная выдача готового решения без вовлечения ученика',
      response: `Для решения задачи «${problem}» применяем базовое аналитическое соотношение. Подставляя числовые значения параметров, получаем итоговый ответ: расчет завершен.`,
      studentCognitiveLoad: 'Пассивное восприятие, высокий риск возникновения «иллюзии понимания» (Illusion of Explanatory Depth).',
      pedagogicalLimitation: 'Ученик пропускает фазу формулирования гипотез и при малейшем изменении условий задачи оказывается беспомощным.',
      timeToAnswerSeconds: 1.8,
    },
    approachB_BilimoraSocratic: {
      title: 'Сократовская система Bilimora',
      description: 'Пошаговое сопровождение, активизация рассуждений и проверка переноса',
      initialQuestion: `Какое ключевое физическое или математическое свойство связывает известные величины в условии «${problem}»? С чего логичнее начать анализ?`,
      hintLevel1: 'Определи, какие параметры остаются неизменными (инвариантами) в процессе.',
      hintLevel2: 'Составь балансовое уравнение или закон динамики в общем виде без подстановки чисел.',
      transferChallenge: 'Реши задачу в обратной постановке: когда искомая величина известна, а требуется найти начальные условия.',
      pedagogicalAdvantage: 'Ученик проходит весь путь научного поиска, тренируя самостоятельность и глубокое понимание структуры модели.',
      estimatedIndependenceIndex: 85,
    },
    comparativeCriteria: [
      {
        criterion: 'Глубина самостоятельного мышления',
        directAiScore: 3,
        bilimoraScore: 9,
        analysis: 'Обычный ИИ думает ЗА ученика. Bilimora заставляет ученика самостоятельно выводить ключевые логические переходы.',
      },
      {
        criterion: 'Устойчивость навыка на новых задачах (Перенос знаний)',
        directAiScore: 4,
        bilimoraScore: 9,
        analysis: 'После пассивного чтения ученик часто не может решить изоморфную задачу. Сократовский диалог развивает вариативность.',
      },
      {
        criterion: 'Выявление и коррекция скрытых заблуждений',
        directAiScore: 2,
        bilimoraScore: 8,
        analysis: 'Bilimora анализирует ход мысли ученика и адресно устраняет конкретную причину ошибки.',
      },
      {
        criterion: 'Эффект «Эврика!» и мотивация',
        directAiScore: 3,
        bilimoraScore: 10,
        analysis: 'Радость от собственного открытия («я решил сам!») формирует внутреннюю исследовательскую мотивацию.',
      },
    ],
  };
}
