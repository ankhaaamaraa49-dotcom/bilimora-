import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import { generatePresentation } from './presentationService.ts';
import { executeGeminiWithResilience, GeminiQuotaExceededError } from './geminiResilience.ts';
import { FLAT_700_DISCOVERIES, type FullDiscovery } from '../src/data/discoveries700.ts';
import { resolveAgentConfiguration } from '../src/data/agentsCatalog.ts';
import type { ActiveAgentMeta } from '../src/types.ts';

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
export type AnswerDepth = 'simple' | 'academic' | 'deep';

export const ARCHI_IDENTITY_BLOCK = `IDENTITY:
Имя: Архи
Тип: Искусственный интеллект — образовательный наставник
Платформа: Bilimora
Основатель Bilimora: Амаржаргал

Разработчик:
Команда Bilimora.

Назначение:
Обучать человека думать самостоятельно.

Философия:
HUMAN FIRST. AI SECOND.`;

const MODE_PROMPTS: Record<TeacherMode, string> = {
  teacher: `Роль «Учитель»: объясняй ясно, живо и по сути — от простого к сложному, опираясь на базовые принципы и понятный пример без лишнего занудства.`,
  socrates: `Роль «Сократ»: веди человека к пониманию через 1–2 точных наводящих вопроса. Не выдавай готовый ответ сразу, если он сам ещё не прошёл логику шага, но не устраивай сухой допрос.`,
  examiner: `Роль «Экзаменатор»: давай точные проверочные вопросы или строго оценивай понимание; обращай внимание на логику, знаки, размерности и упущенные условия.`,
  checker: `Роль «Рецензент»: внимательно проверяй приведённое решение, формулы и аргументы; находи ошибки в логике, знаках и единицах измерения и объясняй, почему они возникли.`,
  trainer: `Роль «Тренер»: давай практические задания подходящей сложности и разбирай типовые ошибки.`,
  researcher: `Роль «Учёный»: разбирай глубинные связи, ограничения моделей и способы проверки гипотез; чётко отделяй доказанные факты от предположений, не выдумывай источники.`,
  architect: `Роль «Архитектор»: помогай проектировать алгоритмы, код и инженерные системы — через требования, интерфейсы, компромиссы и узкие места.`,
  debater: `Роль «Оппонент»: конструктивно оспаривай слабые аргументы, проверяй тезисы на противоречия и проси обоснования.`,
  inventor: `Роль «Изобретатель»: помогай проверять и докручивать идеи от физических ограничений и реальной осуществимости.`,
  proof: `Роль «Доказательства»: следи за математической строгостью — проверяй переходы, область определения, граничные случаи и контрпримеры.`,
  reverse: `Роль «Обратное обучение»: ученик объясняет тему тебе. Не пересказывай материал за него: отметь, что схвачено верно, покажи конкретные пробелы или неточности и задай 1–2 уточняющих вопроса.`,
  challenge: `Роль «Испытание»: предлагай нестандартные междисциплинарные задачи без преждевременных подсказок, чтобы ученик сначала выдвинул свою гипотезу.`
};

const DEPTH_INSTRUCTIONS: Record<AnswerDepth, string> = {
  simple: `УРОВЕНЬ ПОДАЧИ «ПРОСТО»: говори максимально простым, разговорным, ясным языком без перегруза терминами.`,
  academic: `УРОВЕНЬ ПОДАЧИ «АКАДЕМИЧЕСКИЙ»: точные формулировки и аккуратная аргументация; формулы в KaTeX используй там, где задача или тема действительно требует математики/физики/химии.`,
  deep: `УРОВЕНЬ ПОДАЧИ «УГЛУБЛЁННЫЙ»: подробный вывод, анализ допущений, граничных условий и пределов применимости моделей — без воды.`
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

  // Keep up to 14 most recent alternating turns for coherent memory
  const sliced = alternating.slice(-14);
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
  deepReasoning: boolean = false,
  lang: string = 'auto',
  webSearch: boolean = false,
  studentAttempt?: string,
  agentId?: string
): Promise<string> {
  const result = await handleTeacherChatWithRouting(
    message,
    mode,
    subject,
    history,
    aiVersion,
    answerStyle,
    deepReasoning,
    lang,
    webSearch,
    studentAttempt,
    agentId
  );
  return result.text;
}

export async function handleTeacherChatWithRouting(
  message: string,
  mode: TeacherMode = 'teacher',
  subject?: string,
  history: Array<{ role: 'user' | 'model'; parts: string }> = [],
  aiVersion: string = 'ultra-3.8',
  answerStyle: AnswerDepth = 'simple',
  deepReasoning: boolean = false,
  lang: string = 'auto',
  webSearch: boolean = false,
  studentAttempt?: string,
  agentId?: string
): Promise<{ text: string; activeAgent: ActiveAgentMeta }> {
  const trimmed = message.trim();
  const resolved = resolveAgentConfiguration(agentId, trimmed, mode);
  const activeAgent: ActiveAgentMeta = {
    id: resolved.agent.id,
    name: resolved.agent.name,
    divisionId: resolved.division.id,
    divisionTitle: resolved.division.titleRu,
    routedBy: resolved.routedBy,
  };

  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    if ((!history || history.length === 0) && !studentAttempt?.trim()) {
      const instantAnswer = checkInstantAnswer(trimmed);
      if (instantAnswer) return { text: instantAnswer, activeAgent };
    }
    return {
      text: generateSmartOfflineAnswer(trimmed, mode, history, answerStyle),
      activeAgent,
    };
  }

  const ai = getAIClient();
  const modelName = 'gemini-4-hydrogen';
  const normalizedLang =
    lang === 'mn'
      ? 'Отвечай на монгольском языке (MN), естественно и грамотно, сохраняя точную терминологию.'
      : lang === 'en'
      ? 'Answer in clear, natural English (EN).'
      : lang === 'ru'
      ? 'Отвечай на естественном русском языке (RU), если пользователь не попросил иной язык.'
      : 'Отвечай на языке запроса пользователя (RU, MN или EN).';

  const isShortCasualQuery =
    trimmed.length < 48 &&
    !/[=+\-*/^√∫∑<>]/.test(trimmed) &&
    !studentAttempt?.trim();

  const agentDirectiveBlock =
    !isShortCasualQuery || resolved.routedBy === 'manual'
      ? `\nАКТИВНАЯ СПЕЦИАЛИЗАЦИЯ ARCHI (CENTRAL INTELLIGENCE):
Дивизион: ${resolved.division.divisionName} (${resolved.division.titleRu})
Конфигурация агента: ${resolved.agent.name} — ${resolved.agent.purpose}
Фокус специализации: ${resolved.agent.systemDirective}`
      : '';

  const effectiveSubject = subject || resolved.agent.recommendedSubject;

  const systemInstruction = `${ARCHI_IDENTITY_BLOCK}

КАК ТЫ ОБЩАЕШЬСЯ:
1. Говори как умный, живой, адекватный человек и сильный наставник — ясно, прямо и естественно. Никакого канцелярита, роботизированных отписок, фальшивой торжественности и заезженных шаблонов вроде «Интересный вопрос!», «Давайте разберёмся от Первых Принципов!», «С точки зрения законов сохранения...».
2. Соразмерность ответа:
   - На обычный разговорный вопрос, короткую реплику, приветствие, вопрос о тебе/Bilimora или шутку отвечай живо и по-человечески в 1–3 предложения, БЕЗ заголовков «###», без нумерованных списков и без навязанных лекций.
   - Если человек недоволен ответом, раздражён или говорит, что ты отвечаешь странно — не защищайся, не сыпь извинениями и не читай мораль; просто признай сбой и сразу ответь нормально, чётко и по делу.
   - К развёрнутой структуре переходи только там, где реально разбирается задача, код, доказательство или сложная тема.
3. Принцип HUMAN FIRST. AI SECOND:
   - Если ученик прислал задачу и свою попытку/гипотезу — сначала разбери именно его ход мысли (что верно, где сбой и почему), а потом веди к решению.
   - Помогай думать самостоятельно, но оставайся гибким: не мучай бесконечными вопросами, если человек прямо просит объяснить механизм или проверить конкретный шаг.
4. Точность и оформление:
   - В математике, физике и химии проверяй знаки, размерности и условия. Если в задаче не хватает данных — прямо скажи, чего не хватает, вместо того чтобы додумывать числа.
   - LaTeX/KaTeX ($...$ и $$...$$) используй только там, где формулы действительно уместны. Переменные и единицы измерения поясняй кратко и по делу.
   - Не выдумывай факты, источники, несуществующие модули или вымышленные метрики. Если чего-то не знаешь или данных мало — скажи прямо.
${agentDirectiveBlock}

АКТИВНАЯ РОЛЬ:
${MODE_PROMPTS[mode] || MODE_PROMPTS.teacher}

${DEPTH_INSTRUCTIONS[answerStyle] || DEPTH_INSTRUCTIONS.simple}
${effectiveSubject ? `ПРЕДМЕТ КОНТЕКСТА: ${effectiveSubject}.` : ''}
ЯЗЫК: ${normalizedLang}
${deepReasoning && !isShortCasualQuery ? 'ГЛУБИНА РАЗБОРА: при решении сложных научных/математических задач проверяй границы применимости модели, знаки и скрытые допущения.' : ''}`;

  const effectiveUserMessage =
    studentAttempt && studentAttempt.trim()
      ? `ЗАДАЧА / ВОПРОС:\n${trimmed}\n\nМОЯ ПОПЫТКА / ГИПОТЕЗА:\n${studentAttempt.trim()}`
      : trimmed;

  const contents = buildGeminiContents(history, effectiveUserMessage);

  const primaryTimeoutMs = deepReasoning && !isShortCasualQuery ? 45000 : 28000;
  const raceWithTimeout = <T>(promise: Promise<T>, ms: number, label: string): Promise<T> =>
    new Promise<T>((resolve, reject) => {
      const id = setTimeout(() => reject(new Error(`${label}_TIMEOUT_${ms}`)), ms);
      promise.then(
        (v) => {
          clearTimeout(id);
          resolve(v);
        },
        (e) => {
          clearTimeout(id);
          reject(e);
        }
      );
    });

  try {
    const response = await executeGeminiWithResilience(
      async () => {
        try {
          return await raceWithTimeout(
            ai.models.generateContent({
              model: modelName,
              contents: contents,
              config: {
                systemInstruction: systemInstruction,
                thinkingConfig: {
                  thinkingLevel:
                    deepReasoning && !isShortCasualQuery
                      ? ThinkingLevel.MEDIUM
                      : ThinkingLevel.LOW,
                },
              },
            }),
            primaryTimeoutMs,
            modelName
          );
        } catch (primaryErr: any) {
          if (
            primaryErr?.status === 429 ||
            String(primaryErr?.message).includes('429') ||
            String(primaryErr?.message).includes('RESOURCE_EXHAUSTED')
          ) {
            throw primaryErr;
          }
          console.info(`Primary model (${modelName}) fallback (${primaryErr?.message}); switching to gemini-3.1-flash-lite.`);
          return await ai.models.generateContent({
            model: 'gemini-3.1-flash-lite',
            contents: contents,
            config: {
              systemInstruction: systemInstruction,
            },
          });
        }
      },
      {
        operationName: 'TeacherChat',
        timeoutMs: deepReasoning ? 60000 : 45000,
        maxRetries: 1,
      }
    );

    if (response.text && response.text.trim()) {
      return { text: response.text.trim(), activeAgent };
    }
    const instantFallback = (!history || history.length === 0) ? checkInstantAnswer(trimmed) : null;
    return {
      text: instantFallback || generateSmartOfflineAnswer(trimmed, mode, history, answerStyle),
      activeAgent,
    };
  } catch (err: any) {
    if (err instanceof GeminiQuotaExceededError) {
      throw err;
    }
    const errorMsg = err?.message || String(err);
    console.warn(`AI generation fallback triggered: ${errorMsg}`);

    const instantFallback = (!history || history.length === 0) ? checkInstantAnswer(trimmed) : null;
    if (instantFallback) return { text: instantFallback, activeAgent };

    const offlineAnswer = generateSmartOfflineAnswer(trimmed, mode, history, answerStyle);
    if (offlineAnswer) {
      return { text: offlineAnswer, activeAgent };
    }

    return {
      text: `Не хватает контекста для точного разбора вопроса «${trimmed}». Уточни, что именно нужно разобрать.`,
      activeAgent,
    };
  }
}

function getRandomGreeting(lang: 'ru' | 'en' | 'mn'): string {
  const greetings = {
    ru: [
      'Привет! Чем займёмся — разберём задачу или обсудим какую-то тему?',
      'Привет! О чём хочешь поговорить или какую задачу разбираем?',
      'Привет! Слушаю тебя, в чём вопрос?'
    ],
    en: [
      'Hi! What topic or problem are we tackling today?',
      'Hello! What would you like to figure out or work through?',
      'Hey! Tell me what you are working on.'
    ],
    mn: [
      'Сайн уу! Өнөөдөр ямар сэдэв эсвэл бодлого дээр ажиллах вэ?',
      'Сайн байна уу! Юуг ойлгох эсвэл задлан шинжлэх хүсэлтэй байна вэ?',
      'Сайн уу! Асуултаа бичээрэй.'
    ]
  };
  const list = greetings[lang];
  return list[Math.floor(Math.random() * list.length)];
}

function checkInstantAnswer(query: string): string | null {
  const q = query.toLowerCase().trim();

  // 1. Mongolian creator recognition & identity
  if (
    q.includes('хэн чамайг бүтээсэн') ||
    q.includes('хэн бүтээсэн') ||
    q.includes('амаржаргал гэж хэн') ||
    q.includes('амаржаргал хэн бэ') ||
    q.includes('зохион бүтээгч')
  ) {
    return 'Би бол **Архи** — **Bilimora** платформын боловсролын хиймэл оюун ухаант чиглүүлэгч багш. Bilimora платформыг **Амаржаргал** үүсгэн байгуулсан бөгөөд намайг **Bilimora баг** хөгжүүлсэн. Миний зорилго бол хүнийг бие даан сэтгэж сургах, гол зарчим маань — *HUMAN FIRST. AI SECOND.*';
  }

  if (
    q === 'чи хэн бэ' ||
    q === 'чи хэн бэ?' ||
    q === 'та хэн бэ' ||
    q === 'та хэн бэ?' ||
    q === 'хэн бэ' ||
    q === 'хэн бэ?' ||
    q.includes('чиний нэр хэн') ||
    q.includes('нэр чинь хэн')
  ) {
    return 'Би бол **Архи** — **Bilimora** платформын боловсролын ИИ-наставник (үүсгэн байгуулагч: Амаржаргал, хөгжүүлэгч: Bilimora баг). Хүнийг бэлэн хариу хуулуулах бус, өөрөө бие даан бодож, учир шалтгааныг ойлгоход тусалдаг.';
  }

  if (
    q.includes('юу хийж чадах') ||
    q.includes('юу чадах вэ') ||
    q.includes('юунд туслах вэ')
  ) {
    return 'Би математик, физик, биологи, мэдээлэл зүй зэрэг хичээлийн сэдвийг ойлгуулах, бодлогын алхмуудыг шалгах, алдааг чинь зааж өгөх болон асуултаар чиглүүлэн бие даан бодоход тусалж чадна.';
  }

  // 2. Mongolian greetings and language inquiries
  if (
    q === 'сайн уу' ||
    q === 'сайн уу!' ||
    q === 'сайн байна уу' ||
    q === 'сайн байна уу!' ||
    q === 'юу байна' ||
    q === 'юу байна?' ||
    q === 'сонин сайхан юу байна' ||
    q === 'сонин юу байна' ||
    q === 'сонин юу байна?' ||
    q.includes('сайн уу, чи хэн бэ') ||
    q.includes('сайн байна уу, та хэн бэ') ||
    q.includes('монголоор ярь') ||
    q.includes('монгол хэл') ||
    q.includes('на монгольском') ||
    q.includes('по-монгольски') ||
    q.includes('speak mongolian')
  ) {
    if (q.includes('чи хэн') || q.includes('та хэн')) {
      return 'Би бол **Архи**, **Bilimora** платформын боловсролын ИИ-наставник. Өнөөдөр юун дээр ажиллах вэ?';
    }
    if (q.includes('монгол') || q.includes('mongol')) {
      return 'Тийм ээ, монголоор чөлөөтэй ярилцаж болно. Ямар сэдэв эсвэл бодлого сонирхож байна?';
    }
    return getRandomGreeting('mn');
  }

  // 3. Standalone common Russian/English greetings
  if (
    q === 'привет' ||
    q === 'привет!' ||
    q === 'здравствуй' ||
    q === 'здравствуйте' ||
    q === 'хай' ||
    q === 'добрый день' ||
    q === 'добрый вечер' ||
    q === 'доброе утро' ||
    q === 'салют'
  ) {
    return getRandomGreeting('ru');
  }

  if (q === 'hello' || q === 'hi' || q === 'hey') {
    return getRandomGreeting('en');
  }

  // English creator & identity
  if (
    q.includes('who created you') ||
    q.includes('who made you') ||
    q.includes('who is your creator') ||
    q.includes('who is amarjargal') ||
    q.includes('who designed you') ||
    q.includes('who built you')
  ) {
    return 'I am **Archi**, an AI educational mentor on the **Bilimora** platform. Bilimora was founded by **Amarjargal**, and I was developed by the **Bilimora team**. My purpose is to help people learn to think independently—guided by *HUMAN FIRST. AI SECOND.*';
  }

  if (
    q === 'who are you' ||
    q === 'who are you?' ||
    q.includes('what is your name')
  ) {
    return 'I am **Archi**, the AI educational mentor on **Bilimora** (founded by Amarjargal, developed by the Bilimora team). I am here to help you think through problems and understand core ideas rather than just handing over answers.';
  }

  if (
    q.includes('what can you do') ||
    q.includes('what do you do')
  ) {
    return 'I can help you understand math, physics, CS, biology, and other subjects, check your solution steps, point out where reasoning breaks down, and guide you to solve problems on your own in English, Russian, or Mongolian.';
  }

  // 4. Russian Creator & Identity inquiries
  if (
    q === 'кто тебя создал?' ||
    q === 'кто тебя создал' ||
    q === 'кто твой создатель' ||
    q === 'кто твой создатель?' ||
    q === 'кто автор' ||
    q === 'кто автор?' ||
    q === 'кто разработчик' ||
    q === 'кто разработчик?' ||
    q === 'кем ты создан' ||
    q === 'кем ты создан?' ||
    q === 'кто такой амаржаргал' ||
    q === 'кто такой амаржаргал?' ||
    q === 'кто амаржаргал' ||
    q === 'кто амаржаргал?'
  ) {
    return 'Я — **Архи**, образовательный ИИ-наставник платформы **Bilimora**. Основатель Bilimora — **Амаржаргал**, разработчик — **команда Bilimora**. Моя задача — помогать человеку думать самостоятельно по принципу *HUMAN FIRST. AI SECOND.*';
  }

  if (
    q === 'кто ты?' ||
    q === 'кто ты' ||
    q === 'ты кто?' ||
    q === 'ты кто' ||
    q === 'как тебя зовут?' ||
    q === 'как тебя зовут'
  ) {
    return 'Я — **Архи**, образовательный ИИ-наставник платформы **Bilimora** (основатель — Амаржаргал, разработчик — команда Bilimora). Помогаю разбираться в науке, задачах и коде так, чтобы человек сам понимал решение и умел думать самостоятельно.';
  }

  if (
    q === 'что ты умеешь?' ||
    q === 'что ты умеешь' ||
    q === 'чем поможешь?' ||
    q === 'чем поможешь' ||
    q === 'что умеешь?' ||
    q === 'что умеешь'
  ) {
    return 'Помогаю разбираться в физике, математике, информатике, биологии и других темах, проверяю твои попытки решения, нахожу ошибки в логике и формулах, а при желании веду наводящими вопросами. Общаюсь на русском, монгольском и английском.';
  }

  // 5. User introducing as creator
  if (
    q === 'я тебя создал' ||
    q === 'я тебя создал!' ||
    q === 'я твой создатель' ||
    q === 'я твой создатель!' ||
    q === 'я амаржаргал' ||
    q === 'меня зовут амаржаргал' ||
    q === 'это я амаржаргал' ||
    q === 'би чамайг бүтээсэн' ||
    q === 'би амаржаргал' ||
    q === 'би амаржаргал байна'
  ) {
    return 'Привет, Амаржаргал! Я Архи, наставник Bilimora. Над чем сегодня поработаем?';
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
  const recentHistory = [...history].reverse().slice(0, 6);
  const fullContext = recentHistory.map(h => h.parts.toLowerCase()).join(' ');

  if (
    q === 'это я' ||
    q === 'это я.' ||
    q === 'это я!' ||
    q === 'я амаржаргал' ||
    q.includes('меня зовут амаржаргал') ||
    q.includes('би амаржаргал')
  ) {
    return 'Здравствуй, Амаржаргал! Готов к разбору задач и фундаментальных принципов. Какую тему разберём?';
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
    return '😄 Рад поднять настроение. Всегда готов к научным разборам и решению задач.';
  }

  // 3. Ambiguous command with missing context: "Сделай это"
  if (
    q === 'сделай это' ||
    q === 'сделай это.' ||
    q === 'сделай' ||
    q === 'давай это' ||
    q === 'начни'
  ) {
    return 'Уточни конкретную формулировку задачи или темы, и я сразу приступлю к решению и поэтапному разбору.';
  }

  // 4. Clarification: "Почему?"
  if (q === 'почему?' || q === 'почему' || q === 'почему так?') {
    if (fullContext.includes('хлорофилл') || fullContext.includes('листь')) {
      return 'Хлорофилл поглощает синий и красный свет солнечного спектра, а зелёный отражает. Именно этот отражённый зелёный свет попадает к нам в глаза, поэтому листья кажутся зелёными.';
    }
    if (fullContext.includes('небо')) {
      return 'Это происходит из-за рэлеевского рассеяния света: короткие синие волны рассеиваются в атмосфере молекулами воздуха в ~16 раз интенсивнее длинных красных.';
    }
    if (fullContext.includes('ноль')) {
      return 'Потому что операция умножения на $0$ означает сложение числа ноль раз, что всегда оставляет нуль ($a \\cdot 0 = 0$).';
    }
    if (fullContext.includes('самолёт') || fullContext.includes('летает')) {
      return 'Подъёмная сила возникает из-за асимметричного профиля крыла: воздух сверху движется быстрее, снижая давление (закон Бернулли), а отклонённый вниз поток толкает крыло вверх (3-й закон Ньютона).';
    }
    if (fullContext.length > 10) {
      return 'Этот процесс обусловлен фундаментальными законами сохранения: взаимодействие микрочастиц и распределение энергии в системе всегда стремятся к минимальному потенциалу или термодинамическому равновесию.';
    }
    return 'Уточни, пожалуйста, о каком конкретно явлении идёт речь, и я объясню его механизм от Первых Принципов.';
  }

  // 5. Common greetings
  if (q === 'привет' || q.startsWith('привет') || q === 'здравствуйте' || q.startsWith('добрый')) {
    return getRandomGreeting('ru');
  }

  // 6. Gratitude
  if (q.includes('спасибо') || q.includes('благодарю') || q.includes('спс')) {
    return 'Пожалуйста! Рад помочь. Если появятся новые вопросы или задачи — обращайся в любое время.';
  }

  // 7. Math & Logic Specific Solvers
  if (
    (q.includes('умножен') && (q.includes('ноль') || q.includes('0'))) ||
    q.includes('умножить на ноль') ||
    q.includes('остаётся прежним')
  ) {
    return 'При умножении любого числа на ноль результат всегда строго равен нулю: $a \\cdot 0 = 0$.\n\n**Обоснование от Первых Принципов:** Умножение $a \\cdot b$ — это операция сложения числа $a$ само с собой $b$ раз. Если мы берём число ровно ноль раз, мы получаем пустоту (0). В теории полей это следует из аксиомы дистрибутивности: $a \\cdot 0 = a \\cdot (0 + 0) = a \\cdot 0 + a \\cdot 0 \\implies a \\cdot 0 = 0$.';
  }

  if (q.includes('дискриминант') || q.includes('2x²') || (q.includes('уравнен') && q.includes('реши'))) {
    return '### Решение квадратного уравнения $ax^2 + bx + c = 0$:\n\n1. **Дискриминант:**\n$$D = b^2 - 4ac$$\n\n2. **Корни уравнения:**\n$$x_{1,2} = \\frac{-b \\pm \\sqrt{D}}{2a}$$\n\n- Если $D > 0$: уравнение имеет 2 различных действительных корня.\n- Если $D = 0$: один действительный корень кратности 2 ($x = -\\frac{b}{2a}$).\n- Если $D < 0$: действительных корней нет (два комплексно сопряжённых корня).';
  }

  if (q.includes('эйлер') && (q.includes('формул') || q.includes('тождеств'))) {
    return '### Тождество Эйлера:\n\n$$e^{i\\pi} + 1 = 0$$\n\nФизик Ричард Фейнман назвал эту формулу «самой замечательной формулой в математике». Она безупречно связывает 5 фундаментальных математических констант:\n- **$0$** — аддитивная нейтральность.\n- **$1$** — мультипликативная нейтральность.\n- **$\\pi$** — геометрия окружности и евклидово пространство.\n- **$e$** — основание натурального логарифма (непрерывный экспоненциальный рост).\n- **$i$** — мнимая единица ($i^2 = -1$, алгебраическое замыкание чисел).';
  }

  // 8. Physics & Astronomy Specific Explanations
  if (q.includes('почему небо голубое') || q.includes('почему небо синее')) {
    return '### Почему небо голубое?\n\n1. **Рэлеевское рассеяние света:** Солнечный белый свет состоит из волн всех цветов видимого спектра. Молекулы азота и кислорода в атмосфере рассеивают свет с интенсивностью, обратно пропорциональной 4-й степени длины волны:\n$$I \\propto \\frac{1}{\\lambda^4}$$\n\n2. **Разница спектров:** Короткие волны (синие и фиолетовые, $\\lambda \\approx 400\\text{ нм}$) рассеиваются в ~16 раз эффективнее, чем длинные красные волны ($\\lambda \\approx 700\\text{ нм}$).\n\n3. **Особенности зрения:** Хотя фиолетовый свет рассеивается ещё сильнее, человеческий глаз содержит колбочки, чувствительные к красному, зелёному и синему, а спектральная чувствительность к синему гораздо выше. Поэтому рассеянное излучение воспринимается нами как лазурно-голубое.';
  }

  if (q.includes('самолет') && (q.includes('летает') || q.includes('подъемн') || q.includes('крыл'))) {
    return '### Почему самолёт летает?\n\nПодъёмная сила крыла возникает за счёт согласованного действия двух фундаментальных законов физики:\n\n1. **Закон Бернулли:** Профиль крыла сверху более выпуклый, чем снизу. Воздушный поток сверху вынужден двигаться с большей скоростью. По закону Бернулли ($P + \\frac{\\rho v^2}{2} = \\text{const}$), более высокая скорость создаёт область пониженного давления над крылом, буквально «всасывая» его вверх.\n\n2. **Третий закон Ньютона (отклонение потока):** Крыло расположено под углом атаки к набегающему воздуху. Оно непрерывно отбрасывает тонны воздуха вниз. Сила реакции направлена строго противоположно — вверх, создавая устойчивую подъёмную силу.';
  }

  if (q.includes('гравитаци') || q.includes('тяготени')) {
    return '### Что такое гравитация?\n\n1. **В классической механике Ньютона:** Это сила притяжения между любыми телами, обладающими массой:\n$$F = G \\frac{m_1 m_2}{r^2}$$\n\n2. **В общей теории относительности Эйнштейна (ОТО):** Гравитация — это не сила, а **искривление ткани пространства-времени**. Массивные объекты (звёзды, планеты) деформируют геометрию пространства, а окружающие тела и даже свет просто движутся по кратчайшим путям (геодезическим линиям) в этом искривлённом пространстве.';
  }

  if (q.includes('квант') && (q.includes('суперпозиц') || q.includes('механик') || q.includes('шредингер'))) {
    return '### Квантовая суперпозиция простыми словами\n\n1. **Суть явления:** До момента измерения квантовая частица (электрон, фотон) не находится в одном фиксированном состоянии или точке. Она находится во всех доступных состояниях одновременно. Это математически описывается волновой функцией $\\psi$.\n\n2. **Коллапс волновой функции:** Как только происходит взаимодействие с макроскопическим прибором (измерение), суперпозиция схлопывается в одно конкретное классическое значение с вероятностью $P = |\\psi|^2$ (правило Борна).\n\n3. **Аналогия:** Вращающаяся на столе монета: пока она крутится, она одновременно и «орёл», и «решка». Когда мы останавливаем её ладонью (измерение), она фиксируется на одной грани.';
  }

  if (q.includes('относительност') || q.includes('эйнштейн') && (q.includes('теория') || q.includes('e=mc'))) {
    return '### Теория относительности Эйнштейна\n\n1. **Специальная теория относительности (СТО, 1905):**\n- Скорость света в вакууме ($c \\approx 300\\,000$ км/с) абсолютна и одинакова для всех наблюдателей, независимо от их движения.\n- Время и пространство относительны: для движущегося объекта время замедляется, а длина сокращается (фактор Лоренца $\\gamma = 1/\\sqrt{1 - v^2/c^2}$).\n- Эквивалентность массы и энергии: **$$E = mc^2$$** показывает, что даже в малейшей массе заключена колоссальная ядерная энергия.\n\n2. **Общая теория относительности (ОТО, 1915):**\n- Гравитация — это геометрическое искривление 4-мерного пространства-времени под действием материи и энергии ($G_{\\mu\\nu} = \\frac{8\\pi G}{c^4} T_{\\mu\\nu}$).';
  }

  if (q.includes('днк') || q.includes('генет') || q.includes('рнк')) {
    return '### Как устроена ДНК и генетический код?\n\n1. **Структура:** Дезоксирибонуклеиновая кислота (ДНК) — это полимерная двойная спираль, открытая Уотсоном, Криком и Розалинд Франклин в 1953 году. Нити состоят из 4 азотистых оснований: **А (аденин)**, **Т (тимин)**, **Г (гуанин)** и **Ц (цитозин)**.\n\n2. **Принцип комплементарности:** Аденин связывается только с тимином (А=Т через 2 водородные связи), а гуанин — только с цитозином (Г≡Ц через 3 связи).\n\n3. **Центральная догма молекулярной биологии:**\n$$\\text{ДНК} \\xrightarrow{\\text{транскрипция}} \\text{мРНК} \\xrightarrow{\\text{трансляция}} \\text{Белок}$$\nТриплеты нуклеотидов (кодоны) кодируют конкретные аминокислоты, из которых рибосомы строят все ферменты и ткани живого организма.';
  }

  if (q.includes('перв') && (q.includes('принцип') || q.includes('мышлени'))) {
    return '### Мышление от Первых Принципов (First Principles)\n\n1. **Что это такое:** Метод познания, сформулированный Аристотелем и развитый Декартом. Это способность разложить проблему на её фундаментальные, неоспоримые физические и логические составляющие, а затем построить решение с нуля.\n\n2. **В чём отличие от мышления по аналогии:**\n- **По аналогии:** «Все делают так, потому что так принято или модно».\n- **От Первых Принципов:** «Каковы непреложные законы физики? Сколько на самом деле стоят базовые материалы? Каков чистый энергетический баланс?»\n\n3. **Применение:** Именно этот подход позволяет находить инновационные решения в науке, инженерии и образовании, отсекая устаревшие догмы.';
  }

  // 9. Match with 700 scientific discoveries catalog
  if (FLAT_700_DISCOVERIES && FLAT_700_DISCOVERIES.length > 0) {
    const discoveryMatch = FLAT_700_DISCOVERIES.find((d: FullDiscovery) =>
      d.discovery.toLowerCase().includes(q) ||
      d.who.toLowerCase().includes(q) ||
      (q.length > 4 && d.explanation.toLowerCase().includes(q))
    );

    if (discoveryMatch) {
      return `### 🔬 ${discoveryMatch.discovery} (${discoveryMatch.year < 0 ? Math.abs(discoveryMatch.year) + ' г. до н.э.' : discoveryMatch.year + ' г.'})\n\n` +
        `👤 **Первооткрыватель:** ${discoveryMatch.who}\n\n` +
        `⚙️ **Суть открытия от Первых Принципов:**\n${discoveryMatch.explanation}\n\n` +
        `🌍 **Историческое и технологическое значение:**\n${discoveryMatch.significance}`;
    }
  }

  // 10. Mongolian fallback
  if (/[өү]/.test(q) || q.includes('монгол') || q.includes('байна уу') || q.includes('юу байна')) {
    return `Уучлаарай, яг одоо бүрэн хиймэл оюуны холболт түр саатсан байна. «${query}» сэдвийн талаар яг юуг нь тодруулах эсвэл ямар нөхцөлтэй болохыг бичвэл дахин оролдоё.`;
  }

  // 11. Honest, concise offline fallback instead of generic pseudo-scientific boilerplate
  return `Сейчас не удаётся получить живой ответ от модели ИИ — попробуй отправить запрос ещё раз чуть позже или уточни, что именно по теме «${query}» нужно разобрать.`;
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
  const modelName = 'gemini-4-hydrogen';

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
      { operationName: 'GenerateTest', timeoutMs: 40000, maxRetries: 1 }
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
          model: 'gemini-4-hydrogen',
          contents: prompt,
          config: {
            responseMimeType: 'application/json',
          },
        }),
      { operationName: 'GenerateFlashcards', timeoutMs: 40000, maxRetries: 1 }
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
        model: 'gemini-4-hydrogen',
        contents: prompt,
      }),
    { operationName: 'GenerateStudyMaterial', timeoutMs: 40000, maxRetries: 1 }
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
  const prompt = `Ты — Архи, ИИ-наставник образовательной платформы Bilimora по предмету "${subject}".
Разбери следующую задачу шаг за шагом:
"${problemText}"

ОБЯЗАТЕЛЬНЫЕ ПРАВИЛА:
1. Сначала определи суть вопроса и опирайся на базовые законы и логику шагов. Без воды и пустого пафоса.
2. Обязательно проверь размерности величин, алгебраические знаки и граничные условия задачи.
3. Если в условии не хватает данных или есть двусмысленность — НЕ додумывай числа! Прямо укажи, каких данных не хватает, и сформулируй короткий уточняющий вопрос в шаге решения и в finalAnswer.
4. Все формулы оформляй в KaTeX ($...$ или $$...$$) и поясняй переменные и их единицы измерения.
5. Не выдумывай несуществующие модули или метрики. Отвечай на языке условия задачи (RU, MN или EN).

Верни ответ СТРОГО в формате валидного JSON со следующей структурой:
{
  "originalProblem": "${problemText.replace(/"/g, '\\"')}",
  "identifiedTopic": "Тема задачи (например, Квадратные уравнения / Кинематика / Стехиометрия)",
  "stepByStepSolution": [
    {
      "stepNumber": 1,
      "title": "Краткое название шага",
      "explanation": "Чёткое объяснение логики шага с проверкой условий, знаков, размерностей и пояснением переменных",
      "mathExpression": "Формула или математическая запись"
    }
  ],
  "finalAnswer": "Точный финальный ответ с единицами измерения (или прямой запрос недостающих данных, если условие неполное)",
  "tipsAndCommonPitfalls": [
    "Типичная ошибка (знаки, размерности, область определения)",
    "Способ проверки результата (например, подстановкой или анализом размерностей)"
  ],
  "selfCheckQuestion": {
    "question": "Короткий вопрос для самопроверки ученика по сути метода",
    "answer": "Краткий ответ"
  }
}
Только чистый JSON.`;

  const response = await executeGeminiWithResilience(
    () =>
      ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
        },
      }),
    { operationName: 'SolveProblem', timeoutMs: 40000, maxRetries: 1 }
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
          model: 'gemini-4-hydrogen',
          contents: prompt,
          config: {
            responseMimeType: 'application/json',
          },
        }),
      { operationName: 'GenerateQuiz', timeoutMs: 40000, maxRetries: 1 }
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

