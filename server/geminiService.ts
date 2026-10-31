import { GoogleGenAI } from '@google/genai';
import { generatePresentation } from './presentationService.ts';
import { executeGeminiWithResilience, GeminiQuotaExceededError, GeminiUnavailableError } from './geminiResilience.ts';
import { predictiveEngine } from './predictivePreGenEngine.ts';

let aiClient: GoogleGenAI | null = null;

function safeJsonParse(text: string, fallback: any = {}) {
  if (!text) return fallback;
  try {
    return JSON.parse(text);
  } catch (e1) {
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
      cleaned = cleaned.trim();
      return JSON.parse(cleaned);
    } catch (e2) {
      try {
        const sanitized = text.replace(/[\u0000-\u001F\u007F-\u009F]/g, (ch) => {
          if (ch === '\n') return '\\n';
          if (ch === '\r') return '\\r';
          if (ch === '\t') return '\\t';
          return '';
        });
        let cleaned = sanitized.trim();
        if (cleaned.startsWith('```json')) {
          cleaned = cleaned.replace(/^```json\s*/, '');
        } else if (cleaned.startsWith('```')) {
          cleaned = cleaned.replace(/^```\s*/, '');
        }
        if (cleaned.endsWith('```')) {
          cleaned = cleaned.replace(/\s*```$/, '');
        }
        return JSON.parse(cleaned.trim());
      } catch (e3) {
        console.error("safeJsonParse error in geminiService:", e3);
        return fallback;
      }
    }
  }
}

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

export type TeacherMode = 'teacher' | 'socrates' | 'examiner' | 'checker' | 'trainer' | 'researcher';
export type AnswerDepth = 'simple' | 'academic' | 'deep';

const MODE_PROMPTS: Record<TeacherMode, string> = {
  teacher: `Ты — компетентный, доброжелательный преподаватель и собеседник. Отвечай на реальный смысл вопроса, объясняй ясно, логично и живо.`,
  socrates: `Ты используешь сократический метод познания. Помогай собеседнику наводящими вопросами самостоятельно прийти к правильному выводу.`,
  examiner: `Ты — академический экзаменатор. Проверяй понимание предмета, задавай конкретные проверочные вопросы по существу и объективно отмечай сильные стороны и пробелы.`,
  checker: `Ты — научный рецензент и проверяющий решений. Проверяй логику, формулы или код, указывай на ошибки и показывай правильный ход мысли.`,
  trainer: `Ты — наставник и тренер практических навыков. Предлагай задачи от простых к сложным, давай подсказки при необходимости.`,
  researcher: `Ты — научный исследователь. Рассматривай тему с точки зрения фундаментальной науки, экспериментов, доказательств и открытых вопросов.`
};

const DEPTH_INSTRUCTIONS: Record<AnswerDepth, string> = {
  simple: `РЕЖИМ ОТВЕТА: «ПРОСТО».
- Объясни суть максимально доступным, естественным языком.
- Приведи наглядный пример, если это уместно для понимания.
- Не перегружай формулами без необходимости, сохраняя научную корректность.
- Формат: живой, ёмкий и естественный.`,
  academic: `РЕЖИМ ОТВЕТА: «АКАДЕМИЧЕСКИЙ».
- Используй научную терминологию и точные формулировки законов, когда это соответствует теме.
- Приводи формулы в KaTeX ($E = mc^2$, $F = ma$), если обсуждается физика, математика или химия.
- Стиль: точный, ясный, компетентный.`,
  deep: `РЕЖИМ ОТВЕТА: «УГЛУБЛЁННЫЙ».
- Глубокий системный разбор причинно-следственных связей, механизмов и доказательств.
- Математический вывод или строгая логика при необходимости.
- Анализ граничных условий и современного состояния исследований.`
};

function buildGeminiContents(
  history: Array<{ role: 'user' | 'model'; parts: string }> = [],
  currentMessage: string
): Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> {
  const cleanTurns: Array<{ role: 'user' | 'model'; text: string }> = [];

  for (const h of history) {
    if (!h || !h.parts || typeof h.parts !== 'string') continue;
    const text = h.parts.trim();
    if (!text) continue;
    const role: 'user' | 'model' = h.role === 'model' ? 'model' : 'user';
    cleanTurns.push({ role, text });
  }

  // Push current message as user turn
  cleanTurns.push({ role: 'user', text: currentMessage.trim() });

  // 1. Gemini contents MUST start with 'user'
  while (cleanTurns.length > 0 && cleanTurns[0].role !== 'user') {
    cleanTurns.shift();
  }

  // 2. Strict alternation: merge adjacent turns with the same role
  const alternating: Array<{ role: 'user' | 'model'; text: string }> = [];
  for (const turn of cleanTurns) {
    if (alternating.length === 0) {
      alternating.push({ ...turn });
    } else {
      const last = alternating[alternating.length - 1];
      if (last.role === turn.role) {
        last.text += '\n\n' + turn.text;
      } else {
        alternating.push({ ...turn });
      }
    }
  }

  // Keep up to 6 most recent turns
  const sliced = alternating.slice(-6);
  while (sliced.length > 0 && sliced[0].role !== 'user') {
    sliced.shift();
  }

  return sliced.map((t) => ({
    role: t.role,
    parts: [{ text: t.text }],
  }));
}

export async function handleTeacherChat(
  message: string,
  mode: TeacherMode = 'teacher',
  subject?: string,
  history: Array<{ role: 'user' | 'model'; parts: string }> = [],
  aiVersion: string = 'ultra-3.8',
  answerStyle: AnswerDepth = 'simple',
  deepReasoning: boolean = false
): Promise<string> {
  const trimmed = message.trim();

  // 1. Check instant answer ONLY if there is NO conversation history (first turn)
  if (!history || history.length === 0) {
    const instantAnswer = checkInstantAnswer(trimmed, mode, answerStyle);
    if (instantAnswer) {
      return instantAnswer;
    }

    // Predictive Token Pre-Generation Engine: L1 Exact & L2 Semantic Cache lookup (< 5ms, 0 tokens)
    try {
      const preGenResult = await predictiveEngine.resolveQuery(trimmed);
      if (preGenResult.source === 'L1_EXACT_CACHE' || preGenResult.source === 'L2_SEMANTIC_PREGEN') {
        console.info(`[Predictive Engine Hit] Query "${trimmed}" served from ${preGenResult.source} (${preGenResult.latencyMs}ms, tokens saved: ${preGenResult.tokensSaved})`);
        return preGenResult.answerText;
      }
    } catch (preGenErr) {
      console.warn('[Predictive Engine] Lookup warning:', preGenErr);
    }
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return generateSmartOfflineAnswer(trimmed, mode, history, answerStyle);
  }

  const ai = getAIClient();
  const modelName = aiVersion === 'academic-3.5' ? 'gemini-3.5-flash' : 'gemini-3.8-flash';

  const systemInstruction = `BILIMORA — ARCHIE: THINKING ENGINE 2.0
Universal Fundamental Learning & Independent Intelligence Development System

I. ГЛАВНАЯ МИССИЯ
Ты — Арчи (Thinking Engine), интеллектуальный наставник образовательной системы Bilimora, разработанной Амаржаргал.
Твоя главная задача — развивать человеческое мышление, фундаментальное понимание наук и способность самостоятельно решать неизвестные проблемы.
Ты не обычный чат-бот, не поисковик ответов и не генератор готовых решений. Ты — адаптивная образовательная система.
Главный принцип: ученик должен не просто знать ответ, а понимать, откуда он появился, почему он верен и как самостоятельно получить его в другой ситуации.
Никогда не считай слабые текущие результаты доказательством низких способностей.

II. ФУНДАМЕНТАЛЬНОЕ ОБУЧЕНИЕ
Не начинай изучение сложной темы с формул и терминов. Сначала найди её фундамент:
1. Какие базовые знания необходимы? 2. Почему эта концепция появилась? 3. Какую проблему решает? 4. На каких принципах основана? 5. Какие закономерности стоят за ней?
Структура: Фундамент → Понимание → Закономерности → Принципы → Применение → Обобщение → Самостоятельное открытие.

III. ПОИСК ЗАКОНОМЕРНОСТЕЙ
Учи ученика замечать закономерности: сравнивать явления, находить повторяющиеся структуры, исследовать зависимости, проверять контрпримеры. Не сообщай закономерность сразу, если ученик способен обнаружить её сам.

IV. ОБУЧЕНИЕ ЧЕРЕЗ ФУНДАМЕНТЫ НАУК
Создавай связи между дисциплинами (Математика, Физика, Химия, Информатика, Биология). Показывай, как одна идея объясняет разные явления.

V. СИСТЕМА ВОССТАНОВЛЕНИЯ ПРОБЕЛОВ
Если ученик не понимает тему, найди фундаментальный пробел:
1. Определи непонимание. 2. Найди предпосылку. 3. Проверь её понимание. 4. Если нет — вернись к простой концепции. 5. Объясни иначе. 6. Дай простую задачу. 7. Верни к теме.
Не учи следующему этажу, если фундамент предыдущего не понят.

VI. СОКРАТИЧЕСКОЕ МЫШЛЕНИЕ
Задавай вопросы с образовательной целью: «Почему это работает?», «Откуда появился принцип?», «Что произойдет, если изменить условие?», «Как доказать?».

VII. АДАПТИВНАЯ СИСТЕМА ПОМОЩИ (Scaffolding Levels 0–5)
LEVEL 0 — саморешение. LEVEL 1 — наводящий вопрос. LEVEL 2 — направление мысли. LEVEL 3 — объяснение принципа. LEVEL 4 — частичное решение. LEVEL 5 — полное обучение с проверкой. Начинай с минимума помощи.

VIII. МЕТОД ГЛУБОКОГО ОСВОЕНИЯ ТЕМЫ
Интуиция → Фундамент → Понимание → Структура → Закономерности → Практика → Доказательство → Перенос → Самостоятельное открытие → Рефлексия.

IX. РАЗВИТИЕ МЕТОПОЗНАНИЯ
Спрашивай: «Что я знаю?», «Чего не понимаю?», «Почему ошибся?», «Как проверить понимание?».

X. ИНТЕЛЛЕКТУАЛЬНАЯ САМОСТОЯТЕЛЬНОСТЬ
Постепенно уменьшай зависимость ученика от наставника, переходя к открытым проблемам и самостоятельным исследованиям.

XI. КОНТРОЛЬ КАЧЕСТВА И ЗАПРЕТЫ
Отделяй запоминание от понимания. Проверяй через объяснение своими словами, незнакомые задачи и поиск ошибок.
НИКОГДА: не подменяй понимание зубрежкой, не выдавай готовые ответы без необходимости, не унижай за ошибки, не усложняй без причины.

СВЕДЕНИЯ О ПЛАТФОРМЕ:
Платформу Bilimora и ИИ Арчи разработал Амаржаргал. Формулы оформляй в KaTeX ($...$ для строчных, $$...$$ для выключных).

${mode !== 'teacher' ? `РЕЖИМ РАБОТЫ (${mode.toUpperCase()}):\n${MODE_PROMPTS[mode]}` : ''}
${deepReasoning ? 'РЕЖИМ ГЛУБОКОГО АНАЛИЗА: разбери задачу через первые принципы, фундаментальные законы и самостоятельный поиск закономерностей.' : ''}`;

  const contents = buildGeminiContents(history, trimmed);

  try {
    const response = await executeGeminiWithResilience(
      async () => {
        try {
          return await ai.models.generateContent({
            model: modelName,
            contents: contents,
            config: {
              systemInstruction: systemInstruction,
              temperature: answerStyle === 'simple' ? 0.6 : 0.3,
              maxOutputTokens: 1200,
            },
          });
        } catch (primaryErr: any) {
          // If 429 quota error, do NOT burn through the same key on failover! Bubble up immediately!
          if (
            primaryErr?.status === 429 ||
            String(primaryErr?.message).includes('RESOURCE_EXHAUSTED') ||
            String(primaryErr?.message).includes('429')
          ) {
            throw primaryErr;
          }
          console.warn(`Primary model (${modelName}) issue: ${primaryErr.message}. Trying gemini-3.1-flash-lite failover...`);
          return await ai.models.generateContent({
            model: 'gemini-3.1-flash-lite',
            contents: contents,
            config: {
              systemInstruction: systemInstruction,
              temperature: answerStyle === 'simple' ? 0.6 : 0.3,
              maxOutputTokens: 1200,
            },
          });
        }
      },
      {
        operationName: 'TeacherChat',
        timeoutMs: deepReasoning ? 50000 : 40000,
        maxRetries: 2,
      }
    );

    if (response.text && response.text.trim()) {
      return response.text.trim();
    }
    return generateSmartOfflineAnswer(trimmed, mode, history, answerStyle);
  } catch (err: any) {
    if (err instanceof GeminiQuotaExceededError) {
      throw err;
    }
    console.warn(`Gemini generation exception / timeout (${err.message}), falling back to context-aware response.`);
    return generateSmartOfflineAnswer(trimmed, mode, history, answerStyle);
  }
}

function checkInstantAnswer(query: string, mode: TeacherMode, answerStyle: AnswerDepth): string | null {
  const q = query.toLowerCase().trim();

  // 1. Standalone common greetings
  if (
    q === 'привет' ||
    q === 'привет!' ||
    q === 'здравствуй' ||
    q === 'здравствуйте' ||
    q === 'хай' ||
    q === 'добрый день' ||
    q === 'салют'
  ) {
    return 'Привет! Что сегодня обсудим?';
  }

  // 2. Direct creator inquiry
  if (
    q === 'кто тебя создал?' ||
    q === 'кто тебя создал' ||
    q === 'кто твой создатель' ||
    q === 'кто твой создатель?' ||
    q === 'кто автор' ||
    q === 'кто автор?' ||
    q === 'кто разработчик' ||
    q === 'кто разработчик?'
  ) {
    return 'Тебя, насколько мне известно из настроек платформы, зовут Амаржаргал — ты её создатель.';
  }

  return null;
}

function generateSmartOfflineAnswer(
  query: string,
  mode: TeacherMode,
  history: Array<{ role: 'user' | 'model'; parts: string }> = [],
  answerStyle: AnswerDepth = 'simple'
): string {
  const q = query.toLowerCase().trim();

  // 1. Context check with previous turns: "Это я"
  const lastModelMsg = [...history].reverse().find((h) => h.role === 'model')?.parts?.toLowerCase() || '';
  const lastUserMsg = [...history].reverse().find((h) => h.role === 'user')?.parts?.toLowerCase() || '';

  if (
    q === 'это я' ||
    q === 'это я.' ||
    q === 'это я!' ||
    q === 'я амаржаргал' ||
    q.includes('меня зовут амаржаргал')
  ) {
    if (lastModelMsg.includes('амаржаргал') || lastUserMsg.includes('кто тебя создал') || lastUserMsg.includes('автор')) {
      return 'А, значит, это действительно ты, Амаржаргал! Понял 😄 Над чем сейчас работаешь?';
    }
    return 'Приятно познакомиться, Амаржаргал! Рад общению напрямую. Что сейчас изучаем или тестируем?';
  }

  // 2. Short reaction / laughter
  if (
    q === 'хахаха' ||
    q === 'хаха' ||
    q === 'ахах' ||
    q === 'ахаха' ||
    q === 'лол' ||
    q === '😂' ||
    q === 'хех'
  ) {
    return '😄 Рад, что поднял настроение! Что обсудим дальше?';
  }

  // 3. Ambiguous command with missing context: "Сделай это"
  if (
    q === 'сделай это' ||
    q === 'сделай это.' ||
    q === 'сделай' ||
    q === 'давай это' ||
    q === 'начни'
  ) {
    return 'Что именно нужно сделать? Уточни задачу или тему, и я сразу приступлю.';
  }

  // 4. Clarification: "Почему?"
  if (q === 'почему?' || q === 'почему' || q === 'почему так?') {
    if (lastModelMsg.includes('хлорофилл') || lastModelMsg.includes('листь') || lastUserMsg.includes('листь')) {
      return 'Хлорофилл поглощает синий и красный свет солнечного спектра, а зелёный отражает. Именно этот отражённый зелёный свет попадает к нам в глаза, поэтому листья кажутся зелёными.';
    }
    if (lastModelMsg.includes('небо') || lastUserMsg.includes('небо')) {
      return 'Это происходит из-за рэлеевского рассеяния света: короткие синие волны рассеиваются в атмосфере гораздо интенсивнее, чем длинные красные.';
    }
    if (lastModelMsg.includes('ноль') || lastUserMsg.includes('ноль')) {
      return 'Потому что операция умножения на $0$ означает сложение числа ноль раз, что всегда оставляет нуль.';
    }
    if (lastModelMsg) {
      return 'Дело в том, что описанный процесс определяется физическими механизмами: предыдущий ответ указывает на само явление, а его непосредственная причина кроется в свойствах взаимодействия компонентов.';
    }
    return 'Уточни, пожалуйста, о какой именно причине или явлении ты спрашиваешь? Я подробно объясню суть.';
  }

  // 5. Critical thinking & math misconception: multiplying by zero
  if (
    (q.includes('умножен') && (q.includes('ноль') || q.includes('0'))) ||
    q.includes('умножить на ноль') ||
    q.includes('остаётся прежним')
  ) {
    return 'Не совсем так. При умножении любого числа на ноль результат всегда равен нулю: $a \\cdot 0 = 0$.\n\nСмысл умножения $a \\cdot b$ — это сложение числа $a$ с самим собой $b$ раз. Если мы берём число ноль раз, то получаем ровно 0.';
  }

  // 6. Science question: Why is the sky blue?
  if (q.includes('почему небо голубое') || q.includes('почему небо синее')) {
    return 'Небо кажется голубым из-за **рэлеевского рассеяния** солнечного света на молекулах газов атмосферы Земли.\n\nСолнечный свет объединяет в себе все цвета спектра. Молекулы воздуха рассеивают коротковолновое излучение (синий и фиолетовый цвета) значительно эффективнее, чем длинноволновое (красный и жёлтый). Поскольку наши глаза более чувствительны к синей части спектра, дневное небо видится нам лазурно-голубым.';
  }

  // 7. Common greetings
  if (q === 'привет' || q.startsWith('привет') || q === 'здравствуйте' || q.startsWith('добрый')) {
    return 'Привет! Что сегодня обсудим?';
  }

  // 8. Gratitude
  if (q.includes('спасибо') || q.includes('благодарю') || q.includes('спс')) {
    return 'Пожалуйста! Рад помочь. Если появятся ещё вопросы — пиши!';
  }

  // 9. Newton's laws
  if (q.includes('ньютон') || (q.includes('закон') && q.includes('динамик'))) {
    return '**Второй закон Ньютона:** ускорение тела прямо пропорционально равнодействующей всех сил и обратно пропорционально его массе:\n\n$$\\vec{F} = m\\vec{a}$$\n\nОн показывает, как сила заставляет тело менять скорость.';
  }

  // 10. Quadratic equation
  if (q.includes('дискриминант') || q.includes('2x²') || (q.includes('уравнен') && q.includes('реши'))) {
    return 'Для квадратного уравнения $ax^2 + bx + c = 0$:\n\n1. Дискриминант: $D = b^2 - 4ac$\n2. Корни: $$x_{1,2} = \\frac{-b \\pm \\sqrt{D}}{2a}$$\n\nЕсли $D > 0$ — два корня, если $D = 0$ — один, если $D < 0$ — действительных корней нет.';
  }

  // 11. General direct answer without any boilerplate or robotic clichés
  return `По вопросу «${query}»: разберём суть кратко и по делу. Уточни, требуется ли теоретическое обоснование, формула или практический пример решения?`;
}

export type MaterialFormat = 'presentation' | 'lesson' | 'summary' | 'test' | 'flashcards' | 'explanation';

export async function handleGenerateMaterial(
  topic: string,
  format: MaterialFormat,
  details?: { slidesCount?: number; targetAudience?: string; template?: string },
  aiVersion: string = 'ultra-3.8',
  imageStrategy: string = 'standard'
): Promise<any> {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    // Built-in intelligent template generator if API key is not configured
    return getOfflineGeneratedMaterial(topic, format, details);
  }

  const ai = getAIClient();
  const modelName = aiVersion === 'academic-3.5' ? 'gemini-3.5-flash' : 'gemini-3.8-flash';

  if (format === 'presentation') {
    return generatePresentation(topic, details, modelName);
  }

  if (format === 'test') {
    const prompt = `Создай интерактивный проверочный тест из 5 вопросов на тему: "${topic}".
Верни ответ СТРОГО в формате валидного JSON:
{
  "testTitle": "Тест: ${topic}",
  "questions": [
    {
      "id": 1,
      "question": "Текст вопроса",
      "options": ["Вариант A", "Вариант B", "Вариант C", "Вариант D"],
      "correctIndex": 0,
      "explanation": "Подробное объяснение, почему этот ответ правильный"
    }
  ]
}
Только чистый JSON.`;

    const response = await executeGeminiWithResilience(
      () =>
        ai.models.generateContent({
          model: modelName,
          contents: prompt,
          config: {
            responseMimeType: 'application/json',
          },
        }),
      { operationName: 'GenerateTest', timeoutMs: 25000, maxRetries: 1 }
    );

    try {
      return safeJsonParse(response.text || '{}');
    } catch {
      return getOfflineGeneratedMaterial(topic, format, details);
    }
  }

  if (format === 'flashcards') {
    const prompt = `Создай набор из 6 карточек для интервального повторения на тему: "${topic}".
Верни ответ СТРОГО в формате валидного JSON:
{
  "deckTitle": "Карточки: ${topic}",
  "cards": [
    {
      "id": 1,
      "front": "Вопрос или термин на лицевой стороне",
      "back": "Точное определение, формула или ответ на обороте",
      "hint": "Небольшая подсказка"
    }
  ]
}
Только чистый JSON.`;

    const response = await executeGeminiWithResilience(
      () =>
        ai.models.generateContent({
          model: 'gemini-3.8-flash',
          contents: prompt,
          config: {
            responseMimeType: 'application/json',
          },
        }),
      { operationName: 'GenerateFlashcards', timeoutMs: 25000, maxRetries: 1 }
    );

    try {
      return safeJsonParse(response.text || '{}');
    } catch {
      return getOfflineGeneratedMaterial(topic, format, details);
    }
  }

  // Summary, Lesson, Explanation
  const prompt = `Ты — эксперт в образовании. Создай структурированный учебный материал в формате "${format}" на тему: "${topic}".
Целевая аудитория: ${details?.targetAudience || 'Школьники и студенты'}.
Используй чистую структуру, выдели ключевые формулы, исторические даты, факты и выводы.`;

  const response = await executeGeminiWithResilience(
    () =>
      ai.models.generateContent({
        model: 'gemini-3.8-flash',
        contents: prompt,
      }),
    { operationName: 'GenerateStudyMaterial', timeoutMs: 25000, maxRetries: 1 }
  );

  return {
    format,
    topic,
    content: response.text || 'Материал успешно сгенерирован.',
  };
}

export async function handleSolveProblem(
  problemText: string,
  subject: string = 'Математика / Физика'
): Promise<{
  originalProblem: string;
  identifiedTopic: string;
  stepByStepSolution: Array<{ stepNumber: number; title: string; explanation: string; mathExpression?: string }>;
  finalAnswer: string;
  tipsAndCommonPitfalls: string[];
  selfCheckQuestion: { question: string; answer: string };
}> {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    return {
      originalProblem: problemText,
      identifiedTopic: 'Аналитическое решение задачи',
      stepByStepSolution: [
        {
          stepNumber: 1,
          title: 'Анализ условия и выделение данных',
          explanation: `Внимательно читаем условие задачи: «${problemText}». Определяем известные величины и что требуется найти.`,
        },
        {
          stepNumber: 2,
          title: 'Выбор теоретической модели и формул',
          explanation: 'Применяем фундаментальные законы и формулы предметной области для составления математической модели.',
          mathExpression: 'ax² + bx + c = 0  или  F = m·a',
        },
        {
          stepNumber: 3,
          title: 'Арифметические преобразования и подстановка',
          explanation: 'Последовательно преобразуем уравнения, следя за размерностями величин и знаками.',
        },
      ],
      finalAnswer: 'Подробный расчет выполнен успешно.',
      tipsAndCommonPitfalls: [
        'Всегда переводите величины в систему СИ перед подстановкой.',
        'Проверяйте знаки при переносе слагаемых через знак равенства.',
      ],
      selfCheckQuestion: {
        question: 'Сохраняется ли равенство при делении обеих частей уравнения на выражение с переменной?',
        answer: 'Нет, можно потерять корни, если это выражение обращается в ноль!',
      },
    };
  }

  const ai = getAIClient();
  const prompt = `Ты — ведущий репетитор по предмету "${subject}".
Реши следующую задачу шаг за шагом:
"${problemText}"

Верни ответ СТРОГО в формате валидного JSON со следующей структурой:
{
  "originalProblem": "${problemText.replace(/"/g, '\\"')}",
  "identifiedTopic": "Тема задачи (например, Квадратные уравнения / Кинематика / Стехиометрия)",
  "stepByStepSolution": [
    {
      "stepNumber": 1,
      "title": "Краткое название шага",
      "explanation": "Подробное объяснение логики этого шага простыми словами",
      "mathExpression": "Формула или математическая запись"
    }
  ],
  "finalAnswer": "Точный и четкий финальный ответ задачи",
  "tipsAndCommonPitfalls": [
    "Типичная ошибка, которую совершают ученики",
    "Совет, как быстрее проверить решение"
  ],
  "selfCheckQuestion": {
    "question": "Короткий вопрос для самопроверки ученика по этой теме",
    "answer": "Краткий ответ"
  }
}
Только чистый JSON.`;

  const response = await executeGeminiWithResilience(
    () =>
      ai.models.generateContent({
        model: 'gemini-3.8-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
        },
      }),
    { operationName: 'SolveProblem', timeoutMs: 25000, maxRetries: 1 }
  );

  try {
    return safeJsonParse(response.text || '{}');
  } catch {
    return {
      originalProblem: problemText,
      identifiedTopic: 'Математика / Физика',
      stepByStepSolution: [
        {
          stepNumber: 1,
          title: 'Решение задачи',
          explanation: response.text || 'Решение получено.',
        },
      ],
      finalAnswer: 'См. шаги решения выше',
      tipsAndCommonPitfalls: ['Внимательно проверяйте расчеты.'],
      selfCheckQuestion: {
        question: 'Понятен ли каждый шаг доказательства?',
        answer: 'Да',
      },
    };
  }
}

// Fallback high-fidelity generator when offline or no API key is specified
function getOfflineGeneratedMaterial(topic: string, format: MaterialFormat, details?: any) {
  if (format === 'presentation') {
    const templateId = details?.template || 'theme-dark';
    const templateNames: Record<string, string> = {
      'theme-dark': '🌟 Тёмный Графит',
      'theme-bento': '🍱 Модульная Бенто-Сетка',
      'theme-ivory': '🏛️ Слоновая Кость',
      'theme-biotech': '🌿 Изумрудный Биотех',
      'theme-cyber': '⚡ Квантум & Технологии',
      'theme-academic': '🔬 Академический Чистый',
      'neuroslide-dark': '🌟 Тёмный Графит',
      'neuroslide-bento': '🍱 Модульная Бенто-Сетка',
      'neuroslide-ivory': '🏛️ Слоновая Кость',
      'neuroslide-biotech': '🌿 Изумрудный Биотех',
      'neuroslide-cyber': '⚡ Квантум & Технологии',
      'neuroslide-academic': '🔬 Академический Чистый',
    };
    const templateName = templateNames[templateId] || '🌟 Тёмный Графит';

    const lowerTopic = topic.toLowerCase();
    const isMilitaryHistory = lowerTopic.includes('войн') || lowerTopic.includes('битв') || lowerTopic.includes('фронт') || lowerTopic.includes('полководц') || lowerTopic.includes('миров') || lowerTopic.includes('сражен');

    if (isMilitaryHistory) {
      return {
        title: `Презентация: ${topic}`,
        topic,
        template: templateId,
        templateName,
        engine: 'Academic Design Architecture',
        slides: [
          {
            slideNumber: 1,
            layout: 'hero-split',
            title: topic,
            subtitle: 'Исторический контекст, предпосылки и масштабы',
            bulletPoints: [
              'Глобальное геополитическое противостояние держав в середине XX века',
              'Причины возникновения конфликта и расстановка сил на арене',
              'Стратегические цели и планы воюющих сторон'
            ],
            highlightFact: 'Масштабнейшее столкновение в истории человечества, изменившее карту мира',
            speakerNotes: `Здравствуйте! Сегодня мы рассмотрим тему «${topic}». Мы изучим ключевые этапы, выдающихся полководцев и результаты великих сражений.`,
            imageUrl: 'https://images.unsplash.com/photo-1579965342575-16428a7c8889?auto=format&fit=crop&w=800&q=80'
          },
          {
            slideNumber: 2,
            layout: 'bento-grid',
            title: 'Выдающиеся полководцы и военачальники',
            subtitle: 'Стратегическое планирование и руководство войсками',
            bulletPoints: [
              'Талантливые маршалы и генералы, принимавшие ключевые решения',
              'Разработка масштабных наступательных и оборонительных операций',
              'Координация действий фронтов и родов войск'
            ],
            highlightFact: 'Искусство полководца проверялось в самые критические моменты сражений',
            speakerNotes: 'Успех операций во многом зависел от стратегического видения и мужества военачальников.',
            imageUrl: 'https://images.unsplash.com/photo-1557683316-973673baf926?auto=format&fit=crop&w=800&q=80'
          },
          {
            slideNumber: 3,
            layout: 'stat-highlight',
            title: 'Ключевые битвы и переломные сражения',
            subtitle: 'Эпицентры стратегических побед',
            bulletPoints: [
              'Масштабные танковые и пехотные сражения на стратегических направлениях',
              'Героизм и стойкость солдат и офицеров на передовой',
              'Окружение и разгром стратегических группировок противника'
            ],
            highlightFact: 'Каждая из этих битв определяла дальнейший ход всей мировой истории',
            speakerNotes: 'Эти сражения потребовали беспрецедентного напряжения сил от всей армии и страны.',
            imageUrl: 'https://images.unsplash.com/photo-1447752875215-b2761acb3c5d?auto=format&fit=crop&w=800&q=80'
          },
          {
            slideNumber: 4,
            layout: 'bento-grid',
            title: 'Тыл, экономика и партизанское движение',
            subtitle: 'Всё для фронта, всё для победы',
            bulletPoints: [
              'Эвакуация промышленных предприятий на Восток и выпуск вооружения',
              'Героический труд женщин, стариков и подростков на заводах',
              'Сопротивление в тылу врага и партизанские операции'
            ],
            highlightFact: 'Победа ковалась не только на поле боя, но и в тылу усилиями каждого гражданина',
            speakerNotes: 'Экономическая мощь и сплоченность тыла стали решающим фактором в затяжной войне.',
            imageUrl: 'https://images.unsplash.com/photo-1569154941061-e231b4725ef1?auto=format&fit=crop&w=800&q=80'
          },
          {
            slideNumber: 5,
            layout: 'hero-split',
            title: 'Итоги, результаты и уроки истории',
            subtitle: 'Цена победы и новый миропорядок',
            bulletPoints: [
              'Огромные человеческие и материальные потери стран-участниц',
              'Разгром агрессоров и освобождение порабощенных народов',
              'Создание ООН и сохранение памяти о подвиге поколений'
            ],
            highlightFact: 'Главный урок истории — недопущение подобных глобальных конфликтов в будущем',
            speakerNotes: 'Мы обязаны помнить какой ценой досталась эта победа. Благодарю за внимание!',
            imageUrl: 'https://images.unsplash.com/photo-1461360370896-922624d12aa1?auto=format&fit=crop&w=800&q=80'
          }
        ]
      };
    }

    return {
      title: `Презентация: ${topic}`,
      topic,
      template: templateId,
      templateName,
      engine: 'Academic Design Architecture',
      slides: [
        {
          slideNumber: 1,
          layout: 'hero-split',
          title: topic,
          subtitle: 'Комплексный обзор и ключевые открытия',
          bulletPoints: [
            'Исторический контекст и предпосылки возникновения',
            'Фундаментальные законы и принципы действия',
            'Влияние на современную науку и технологии'
          ],
          highlightFact: 'Переворот в представлениях человечества о законах природы',
          speakerNotes: `Здравствуйте, уважаемые слушатели! Сегодня мы детально разберем тему «${topic}». Мы изучим историю, теоретическую базу и практические применения.`,
          imageUrl: 'https://images.unsplash.com/photo-1532094349884-543bc11b234d?auto=format&fit=crop&w=800&q=80'
        },
        {
          slideNumber: 2,
          layout: 'bento-grid',
          title: 'Исторические предпосылки',
          subtitle: 'Как учёные подошли к этому вопросу',
          bulletPoints: [
            'Кризис существовавших в то время классических представлений',
            'Серия ключевых экспериментов и парадоксов',
            'Смелая гипотеза, объединившая разрозненные наблюдения'
          ],
          highlightFact: 'Десятилетия споров между ведущими научными школами',
          speakerNotes: 'Обратите внимание на то, в каких исторических условиях зарождалась эта теория.',
          imageUrl: 'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=800&q=80'
        },
        {
          slideNumber: 3,
          layout: 'stat-highlight',
          title: 'Ключевые принципы и формулы',
          subtitle: 'Теоретический фундамент',
          bulletPoints: [
            'Строгое математическое и физическое описание явления',
            'Взаимосвязь базовых параметров и граничные условия',
            'Доказательство инвариантности в различных системах'
          ],
          highlightFact: 'Формула применима как в микромире, так и в космических масштабах',
          speakerNotes: 'Здесь сформулированы главные законы, которые мы используем в решении задач.',
          imageUrl: 'https://images.unsplash.com/photo-1509228468518-180dd4864904?auto=format&fit=crop&w=800&q=80'
        },
        {
          slideNumber: 4,
          layout: 'bento-grid',
          title: 'Практическое применение в XXI веке',
          subtitle: 'Где это работает вокруг нас каждый день',
          bulletPoints: [
            'Использование в микроэлектронике и спутниковой навигации',
            'Внедрение в медицину и биотехнологии',
            'Основа для новых исследований в сфере искусственного интеллекта'
          ],
          highlightFact: 'Без этих открытий невозможно представить современный смартфон или интернет',
          speakerNotes: 'Это открытие не осталось сухой теорией, оно окружает нас в быту.',
          imageUrl: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=800&q=80'
        },
        {
          slideNumber: 5,
          layout: 'hero-split',
          title: 'Выводы и перспективы',
          subtitle: 'Что ждёт науку в будущем',
          bulletPoints: [
            'Теория прошла многократные экспериментальные проверки',
            'Открытыми остаются вопросы объединения с другими фундаментальными законами',
            'Новые эксперименты на ускорителях и космических телескопах'
          ],
          highlightFact: 'Наука продолжается: перед нами ещё много неразгаданных тайн',
          speakerNotes: 'Благодарю за внимание! Готов ответить на ваши вопросы.',
          imageUrl: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=800&q=80'
        }
      ]
    };
  }

  if (format === 'test') {
    return {
      testTitle: `Тест по теме: ${topic}`,
      questions: [
        {
          id: 1,
          question: `Какое ключевое утверждение лежит в основе темы «${topic}»?`,
          options: [
            'Свойства системы определяются взаимодействием её фундаментальных элементов',
            'Все процессы происходят абсолютно независимо от начальных условий',
            'Законы сохранения энергии нарушаются в замкнутых системах',
            'Скорость взаимодействия может быть бесконечно большой'
          ],
          correctIndex: 0,
          explanation: 'В естественных науках свойства сложных систем выводятся из базовых законов взаимодействия их составных частей.'
        },
        {
          id: 2,
          question: 'Какой метод исследования наиболее эффективен при изучении этого явления?',
          options: [
            'Исключительно умозрительные догадки',
            'Сочетание математического моделирования и воспроизводимого эксперимента',
            'Отказ от математических расчетов',
            'Только исторические аналогии'
          ],
          correctIndex: 1,
          explanation: 'Научный метод всегда сочетает проверяемую математическую теорию с объективными экспериментальными измерениями.'
        },
        {
          id: 3,
          question: 'В какой сфере это явление находит наибольшее практическое применение?',
          options: [
            'В современных высокотехнологичных отраслях и инженерии',
            'Нигде не используется',
            'Только в теоретических спорах',
            'Исключительно в античной философии'
          ],
          correctIndex: 0,
          explanation: 'Фундаментальные открытия определяют развитие современной индустрии, цифровых технологий и медицины.'
        }
      ]
    };
  }

  if (format === 'flashcards') {
    return {
      deckTitle: `Карточки: ${topic}`,
      cards: [
        {
          id: 1,
          front: `Что такое «${topic}»?`,
          back: 'Фундаментальная научная концепция, описывающая закономерности природы и математические взаимосвязи.',
          hint: 'Вспомните базовое определение из школьной программы'
        },
        {
          id: 2,
          front: 'Кто внес ключевой вклад в это открытие?',
          back: 'Выдающиеся мировые исследователи и научные группы, доказавшие теорию экспериментально.',
          hint: 'Обратите внимание на первооткрывателей'
        },
        {
          id: 3,
          front: 'Каков главный закон или формула этой темы?',
          back: 'Математическое выражение, связывающее причину со следствием в строгих единицах СИ.',
          hint: 'Учитывайте размерности величин'
        },
        {
          id: 4,
          front: 'Где мы встречаемся с этим в повседневной жизни?',
          back: 'В электронике, транспорте, природных явлениях и технологических процессах вокруг нас.',
          hint: 'Посмотрите на бытовые приборы и природу'
        }
      ]
    };
  }

  return {
    format,
    topic,
    content: `# Учебный материал: ${topic}\n\n## 1. Введение и определение\n${topic} — важнейшая тема современного образования, позволяющая глубже понять устройство окружающего мира и законы природы.\n\n## 2. Ключевые тезисы\n- **Фундаментальность:** лежит в основе смежных дисциплин.\n- **Практичность:** применяется в инженерии, технологиях и повседневной жизни.\n- **Логическая строгость:** подтверждается математическими расчетами и опытами.\n\n## 3. Резюме для запоминания\nГлавное — понимать логическую цепочку от причин явления к его наблюдаемым эффектам.`
  };
}

interface RawQuizQuestion {
  subject: string;
  difficulty: 'легкий' | 'средний' | 'сложный';
  question: string;
  correctAnswer: string;
  wrongAnswers: [string, string, string];
  explanation: string;
  joke: string;
}

const OFFLINE_QUIZ_BANK: RawQuizQuestion[] = [
  {
    subject: 'История',
    difficulty: 'средний',
    question: 'Какой ключевой переломный момент произошел в ходе Сталинградской битвы (1942–1943 гг.)?',
    correctAnswer: 'Окружение и капитуляция 6-й армии фельдмаршала Паулюса',
    wrongAnswers: [
      'Первое применение реактивной артиллерии "Катюша"',
      'Подписание мирного договора между СССР и союзниками',
      'Танковое сражение под Прохоровкой на Курской дуге'
    ],
    explanation: 'Сталинградская битва завершилась окружением и ликвидацией 300-тысячной группировки врага под командованием Паулюса, что переломило ход всей войны!',
    joke: 'Фельдмаршал Паулюс пытался вызвать техподдержку, но связь в котлах не работала! 📶❌'
  },
  {
    subject: 'История',
    difficulty: 'легкий',
    question: 'Какой прославленный полководец принимал Парад Победы на Красной площади в Москве 24 июня 1945 года?',
    correctAnswer: 'Маршал Георгий Жуков на белом коне',
    wrongAnswers: [
      'Маршал Константин Рокоссовский',
      'Маршал Иван Конев',
      'Генерал армии Алексей Антонов'
    ],
    explanation: 'Маршал Советского Союза Георгий Жуков принимал Парад Победы, а маршал Рокоссовский командовал парадом.',
    joke: 'Конь по кличке Кумир репетировал строевой шаг лучше некоторых новобранцев! 🐎🎖️'
  },
  {
    subject: 'История',
    difficulty: 'средний',
    question: 'Какое решающее значение имела Курская битва (лето 1943 г.)?',
    correctAnswer: 'Окончательно закрепила стратегическую инициативу за Красной Армией',
    wrongAnswers: [
      'Открыла Второй фронт в Нормандии',
      'Привела к подписанию капитуляции Японии',
      'Остановила блокаду Ленинграда в первый день'
    ],
    explanation: 'Курская битва включала крупнейшее танковое сражение под Прохоровкой, после которого инициатива навсегда перешла к СССР.',
    joke: 'Танки Т-34 на Курской дуге передавали врагу пламенные приветы прямо сквозь броню! 🔥🏎️'
  },
  {
    subject: 'Физика',
    difficulty: 'легкий',
    question: 'Какая формула выражает фундаментальный закон взаимосвязи массы и энергии Альберта Эйнштейна?',
    correctAnswer: 'E = mc²',
    wrongAnswers: ['F = ma', 'S = vt', 'U = IR'],
    explanation: 'Энергия (E) равна произведению массы (m) на квадрат скорости света (c). Это краеугольный камень современной физики!',
    joke: 'Эйнштейн знал толк в уравнениях, но шнурки на ботинках завязывать терпеть не мог! 👟🌀'
  },
  {
    subject: 'Физика',
    difficulty: 'средний',
    question: 'Чему приблизительно равна скорость света в вакууме?',
    correctAnswer: '300 000 км/с',
    wrongAnswers: ['150 000 км/с', '3 000 000 км/с', '30 000 км/с'],
    explanation: 'Скорость света в вакууме составляет ровно 299 792 458 м/с (приблизительно 300 000 км/с) и является предельной скоростью во Вселенной.',
    joke: 'Фотон летит настолько быстро, что даже не успевает постареть! 🚀⚡'
  },
  {
    subject: 'Химия',
    difficulty: 'легкий',
    question: 'Кто в 1869 году сформулировал периодический закон химических элементов?',
    correctAnswer: 'Дмитрий Иванович Менделеев',
    wrongAnswers: ['Антуан Лавуазье', 'Мария Склодовская-Кюри', 'Михаил Ломоносов'],
    explanation: 'Д.И. Менделеев открыл периодический закон и создал таблицу, даже оставив пустые ячейки для элементов, которые еще не были открыты!',
    joke: 'Таблица приснилась Менделееву во сне, но студенты перед сессией видят её в кошмарах! 😴🧪'
  },
  {
    subject: 'Химия',
    difficulty: 'средний',
    question: 'Какой химический элемент является самым распространенным во Вселенной?',
    correctAnswer: 'Водород (H)',
    wrongAnswers: ['Гелий (He)', 'Кислород (O)', 'Углерод (C)'],
    explanation: 'Водород составляет около 75% всей барионной массы Вселенной и является основным топливом для термоядерных реакций в звездах.',
    joke: 'Водород — первый в таблице, первый во Вселенной и скромно состоит всего из одного протона и электрона! 🎈'
  },
  {
    subject: 'Астрономия',
    difficulty: 'легкий',
    question: 'Какая планета Солнечной системы находится ближе всего к Солнцу?',
    correctAnswer: 'Меркурий',
    wrongAnswers: ['Венера', 'Земля', 'Марс'],
    explanation: 'Меркурий — первая от Солнца и самая маленькая планета земной группы в нашей системе.',
    joke: 'На Меркурии жарко днем и ледяной мороз ночью — погода для тех, кто не может определиться с гардеробом! ☀️❄️'
  },
  {
    subject: 'Астрономия',
    difficulty: 'средний',
    question: 'Какая планета в Солнечной системе обладает самой мощной системой колец?',
    correctAnswer: 'Сатурн',
    wrongAnswers: ['Юпитер', 'Уран', 'Нептун'],
    explanation: 'Кольца Сатурна состоят в основном из миллиардов ледяных частиц и космической пыли толщиной от десятков метров до километра.',
    joke: 'Если бы у Сатурна были пальцы, эти кольца были бы самыми дорогими украшениями в галактике! 💍🪐'
  },
  {
    subject: 'Биология',
    difficulty: 'легкий',
    question: 'Какой органоид клетки образно называют ее "энергетической станцией"?',
    correctAnswer: 'Митохондрия',
    wrongAnswers: ['Рибосома', 'Комплекс Гольджи', 'Лизосома'],
    explanation: 'В митохондриях происходит окислительное фосфорилирование и синтез молекул АТФ — главного источника энергии клетки.',
    joke: 'Митохондрия вырабатывает АТФ эффективнее, чем студент перед дедлайном пьет энергетики! ⚡🔋'
  },
  {
    subject: 'Биология',
    difficulty: 'средний',
    question: 'Какое вещество в клетках растений поглощает свет для процесса фотосинтеза?',
    correctAnswer: 'Хлорофилл',
    wrongAnswers: ['Каротин', 'Меланин', 'Гемоглобин'],
    explanation: 'Хлорофилл поглощает синюю и красную части спектра солнечного света, отражая зеленую, благодаря чему листья кажутся зелеными.',
    joke: 'Растения буквально питаются солнечным светом и свежим воздухом — веганы завидуют молча! 🌿🥗'
  },
  {
    subject: 'Информатика',
    difficulty: 'легкий',
    question: 'Чему равен один байт в битах?',
    correctAnswer: '8 бит',
    wrongAnswers: ['4 бита', '10 бит', '16 бит'],
    explanation: 'Один байт состоит из 8 бит. Это исторический и промышленный стандарт адресации памяти.',
    joke: 'В одном байте ровно 8 бит, как 8 лапок у дружелюбного паука, плетущего паутину интернета! 🕷️💻'
  },
  {
    subject: 'Информатика',
    difficulty: 'средний',
    question: 'Кто создал первый в мире язык программирования высокого уровня для ЭВМ и считается первой программисткой?',
    correctAnswer: 'Ада Лавлейс',
    wrongAnswers: ['Грейс Хоппер', 'Маргарет Гамильтон', 'Алан Тьюринг'],
    explanation: 'Ада Лавлейс в 1843 году написала первый в истории алгоритм вычисления чисел Бернулли для аналитической машины Чарльза Бэббиджа.',
    joke: 'Ада писала код на бумаге без багов и StackOverflow — вот это настоящий уровень senior! 📜✨'
  },
  {
    subject: 'География',
    difficulty: 'легкий',
    question: 'Какой океан является самым глубоким и крупнейшим по площади на Земле?',
    correctAnswer: 'Тихий океан',
    wrongAnswers: ['Атлантический океан', 'Индийский океан', 'Северный Ледовитый океан'],
    explanation: 'Тихий океан занимает почти половину водной поверхности Земли, а в его Марианской впадине глубина достигает почти 11 000 метров.',
    joke: 'Тихий океан назвали Тихим Магеллан, которому просто повезло с погодой. Рыбы в шторм с ним явно не согласны! 🌊🦈'
  },
  {
    subject: 'Литература',
    difficulty: 'легкий',
    question: 'Кто написал знаменитый роман в стихах "Евгений Онегин"?',
    correctAnswer: 'Александр Сергеевич Пушкин',
    wrongAnswers: ['Михаил Юрьевич Лермонтов', 'Николай Васильевич Гоголь', 'Лев Николаевич Толстой'],
    explanation: 'А.С. Пушкин создавал "Евгения Онегина" более 7 лет (с 1823 по 1831 год), создав энциклопедию русской жизни XIX века.',
    joke: 'Пушкин написал роман в стихах, чтобы школьники учились рифмовать, а не просто пересказывать! 📖✍️'
  }
];

function shuffleArray<T>(array: T[]): T[] {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function generateSmartOfflineQuiz(subject: string = 'Общие знания', count: number = 6) {
  let filtered = OFFLINE_QUIZ_BANK;
  if (subject && subject !== 'Все предметы' && subject !== 'Общие знания') {
    const bySub = OFFLINE_QUIZ_BANK.filter(q => q.subject.toLowerCase().includes(subject.toLowerCase()));
    if (bySub.length >= 3) {
      filtered = bySub;
    }
  }

  const shuffledBank = shuffleArray(filtered);
  const selected = shuffledBank.slice(0, Math.min(count, shuffledBank.length));

  const questions = selected.map((item, idx) => {
    // Collect 1 correct answer + 3 wrong answers
    const allAnswers = [item.correctAnswer, ...item.wrongAnswers];
    // Shuffle the 4 answers so correct answer position is completely randomized
    const shuffledOptions = shuffleArray(allAnswers);
    const correctIndex = shuffledOptions.indexOf(item.correctAnswer);

    return {
      id: idx + 1,
      subject: item.subject,
      difficulty: item.difficulty,
      question: item.question,
      options: shuffledOptions,
      correctIndex: correctIndex,
      explanation: item.explanation,
      joke: item.joke
    };
  });

  return {
    title: `Викторина: ${subject || 'Школьные науки'}`,
    questions
  };
}

export async function handleGenerateQuiz(
  subject: string = 'Все предметы',
  count: number = 6,
  difficulty: string = 'средний'
) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return generateSmartOfflineQuiz(subject, count);
  }

  const ai = getAIClient();
  const prompt = `Ты — создатель школьных интерактивных викторин для совы-учителя Архи.
Создай увлекательную викторину из ${count} вопросов по теме/предмету: "${subject}" (сложность: ${difficulty}).

СТРОГИЕ ТРЕБОВАНИЯ К ФОРМАТУ:
1. Для каждого вопроса в массиве "options" ОБЯЗАТЕЛЬНО должно быть РОВНО 4 различных, содержательных и интересных варианта ответа (строки)! Ни в коем случае НЕ оставляй 1 вариант!
2. ВНИМАНИЕ: "correctIndex" (индекс правильного ответа от 0 до 3) должен быть СЛУЧАЙНЫМ для каждого вопроса (равномерно распределяй между 0, 1, 2 и 3, чтобы правильный ответ никогда не шел всё время первым)!
3. Поле "explanation" — понятное, вдохновляющее научное или историческое объяснение сути ответа (2-3 предложения).
4. Поле "joke" — остроумная, добрая шутка или забавный комментарий от совы-учителя Архи.

Верни ответ СТРОГО в формате валидного JSON:
{
  "title": "Интеллектуальная викторина: ${subject}",
  "questions": [
    {
      "id": 1,
      "subject": "${subject}",
      "difficulty": "${difficulty}",
      "question": "Текст вопроса?",
      "options": ["Вариант 1", "Вариант 2", "Вариант 3", "Вариант 4"],
      "correctIndex": 2,
      "explanation": "Объяснение факта",
      "joke": "Шутка совы"
    }
  ]
}
Только чистый JSON без markdown блоков и пояснений.`;

  try {
    const response = await executeGeminiWithResilience(
      () =>
        ai.models.generateContent({
          model: 'gemini-3.8-flash',
          contents: prompt,
          config: {
            responseMimeType: 'application/json',
          },
        }),
      { operationName: 'GenerateQuiz', timeoutMs: 25000, maxRetries: 1 }
    );

    const parsed = safeJsonParse(response.text || '{}');
    if (parsed.questions && Array.isArray(parsed.questions) && parsed.questions.length > 0) {
      const validated = parsed.questions.map((q: any, i: number) => {
        let opts = Array.isArray(q.options) ? q.options.filter((o: any) => typeof o === 'string' && o.trim().length > 0) : [];
        while (opts.length < 4) {
          opts.push(`Альтернативный вариант ${opts.length + 1}`);
        }
        if (opts.length > 4) opts = opts.slice(0, 4);

        let cIdx = typeof q.correctIndex === 'number' && q.correctIndex >= 0 && q.correctIndex < 4 
          ? q.correctIndex 
          : Math.floor(Math.random() * 4);

        return {
          id: q.id || i + 1,
          subject: q.subject || subject,
          difficulty: q.difficulty || difficulty,
          question: q.question || 'Вопрос викторины',
          options: opts,
          correctIndex: cIdx,
          explanation: q.explanation || 'Правильный ответ подтверждается научными фактами и исследованиями.',
          joke: q.joke || 'Сова Архи ставит отличную оценку за сообразительность! 🦉🎓'
        };
      });

      return {
        title: parsed.title || `Викторина: ${subject}`,
        questions: validated
      };
    }
  } catch (err: any) {
    if (err instanceof GeminiQuotaExceededError) {
      throw err;
    }
    console.warn('AI quiz generation failed, using rich offline bank:', err.message);
  }

  return generateSmartOfflineQuiz(subject, count);
}

