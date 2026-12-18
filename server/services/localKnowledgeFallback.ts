import { FLAT_700_DISCOVERIES, type FullDiscovery } from '../../src/data/discoveries700.ts';
import { KNOWLEDGE_GRAPH_NODES, type KnowledgeNode } from '../../src/data/knowledgeGraphData.ts';
import { SUBJECTS, TOTAL_LESSONS_COUNT, type Lesson, type Subject } from '../../src/data/subjects.ts';

export interface LocalKnowledgeMatch {
  sourceType: 'knowledge_graph' | 'curriculum_lesson' | 'curriculum_module' | 'discovery_700';
  title: string;
  subjectOrDomain: string;
  score: number;
  markdown: string;
}

const STOP_WORDS = new Set([
  'что', 'как', 'почему', 'зачем', 'где', 'когда', 'кто', 'такое', 'это', 'для', 'или',
  'при', 'про', 'над', 'под', 'без', 'объясни', 'расскажи', 'помоги', 'напиши', 'реши',
  'сделай', 'можешь', 'пожалуйста', 'такой', 'какой', 'какая', 'какие', 'тема', 'урок',
  'what', 'how', 'why', 'where', 'when', 'who', 'explain', 'tell', 'about', 'the', 'and', 'for',
]);

function normalizeText(input: string): string {
  return String(input || '')
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[^a-zа-я0-9\s-]/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractQueryTokens(query: string): string[] {
  const norm = normalizeText(query);
  if (!norm) return [];
  const raw = norm.split(/\s+/).filter((t) => t.length >= 2 && !STOP_WORDS.has(t));
  return Array.from(new Set(raw));
}

function scoreTextMatch(queryNorm: string, tokens: string[], fields: Array<{ text: string; weight: number }>): number {
  if (tokens.length === 0 && queryNorm.length < 3) return 0;
  let score = 0;

  for (const field of fields) {
    const fieldNorm = normalizeText(field.text);
    if (!fieldNorm) continue;

    if (queryNorm.length >= 4 && fieldNorm.includes(queryNorm)) {
      score += field.weight * 4;
    }

    let fieldTokenHits = 0;
    for (const token of tokens) {
      if (fieldNorm.includes(token)) {
        fieldTokenHits += 1;
        score += field.weight * (token.length >= 5 ? 1.5 : 1.0);
      } else if (token.length >= 6) {
        const stem = token.slice(0, Math.max(4, token.length - 2));
        if (fieldNorm.includes(stem)) {
          fieldTokenHits += 0.7;
          score += field.weight * 0.85;
        }
      }
    }

    if (tokens.length >= 2 && fieldTokenHits >= Math.min(2, tokens.length)) {
      score += field.weight * 1.25;
    }
  }

  return score;
}

const NODE_TITLE_MAP = new Map<string, string>(
  KNOWLEDGE_GRAPH_NODES.map((n) => [n.id, n.title])
);

function formatKnowledgeGraphMatch(node: KnowledgeNode): string {
  const prereqs = node.prerequisites
    .map((id) => NODE_TITLE_MAP.get(id) || id)
    .filter(Boolean);
  const unlocks = node.unlocks
    .map((id) => NODE_TITLE_MAP.get(id) || id)
    .filter(Boolean);

  const lines: string[] = [
    `### 🧭 Справка из Графа знаний Bilimora: ${node.title}`,
    `**Область:** ${node.domain} · **Уровень глубины:** ${node.tier}/4`,
    '',
    `**Ключевая формула:** ${node.coreFormula}`,
    '',
    `**Суть явления:** ${node.essence}`,
    '',
    `**Границы применимости:** ${node.boundaryConditions}`,
    '',
    `**Частое заблуждение:** ${node.misconception}`,
  ];

  if (prereqs.length > 0 || unlocks.length > 0) {
    lines.push('');
    lines.push('**Связи в графе знаний:**');
    if (prereqs.length > 0) {
      lines.push(`- *Опирается на:* ${prereqs.join(', ')}`);
    }
    if (unlocks.length > 0) {
      lines.push(`- *Открывает путь к:* ${unlocks.join(', ')}`);
    }
  }

  lines.push('');
  lines.push(`**Вопрос для самостоятельного размышления:** ${node.openQuestion}`);

  return lines.join('\n');
}

function formatLessonMatch(subject: Subject, lesson: Lesson): string {
  const lines: string[] = [
    `### 📚 Урок из базы Bilimora (${TOTAL_LESSONS_COUNT.toLocaleString('ru-RU')} уроков): ${lesson.title}`,
    `**Предмет:** ${subject.name} (${subject.category}) · **Уровень:** ${lesson.gradeLevel} · **Время:** ~${lesson.durationMinutes} мин`,
    '',
    `**Краткая суть:** ${lesson.summary}`,
    '',
    '**Теоретические опоры:**',
    ...lesson.theory.slice(0, 5).map((t) => `- ${t}`),
  ];

  if (lesson.keyFormula) {
    lines.push('');
    lines.push(`**Ключевая формула / правило:** \`${lesson.keyFormula}\``);
  }

  lines.push('');
  lines.push(`**Разбор примера:** ${lesson.exampleProblem.question}`);
  for (const step of lesson.exampleProblem.stepByStepSolution.slice(0, 5)) {
    lines.push(`- ${step}`);
  }
  lines.push(`- **Итог:** ${lesson.exampleProblem.answer}`);

  lines.push('');
  lines.push(`**Самопроверка:** ${lesson.miniTest.question}`);

  return lines.join('\n');
}

function formatModuleMatch(subject: Subject, matchedModule: string): string {
  const anchorLesson = subject.sampleLessons[0];
  const lines: string[] = [
    `### 📖 Справка по курсу «${subject.name}» (база ${TOTAL_LESSONS_COUNT.toLocaleString('ru-RU')} уроков Bilimora)`,
    `**Категория:** ${subject.category} · **Модуль:** ${matchedModule} · **Всего уроков по предмету:** ${subject.lessonCount}`,
    '',
    `**О чём курс:** ${subject.description}`,
    '',
    '**Основные модули программы:**',
    ...subject.modules.map((m) => (m === matchedModule ? `- **${m}** ← релевантный раздел` : `- ${m}`)),
  ];

  if (anchorLesson) {
    lines.push('');
    lines.push(`**Опорный урок раздела — «${anchorLesson.title}» (${anchorLesson.gradeLevel}):**`);
    lines.push(anchorLesson.summary);
    if (anchorLesson.keyFormula) {
      lines.push(`**Ключевая формула:** \`${anchorLesson.keyFormula}\``);
    }
    lines.push(...anchorLesson.theory.slice(0, 3).map((t) => `- ${t}`));
  }

  lines.push('');
  lines.push('Уточни конкретную задачу или аспект этого модуля — и разберём шаг за шагом.');

  return lines.join('\n');
}

function formatDiscoveryMatch(discovery: FullDiscovery): string {
  const yearLabel =
    discovery.year < 0 ? `${Math.abs(discovery.year)} г. до н.э.` : `${discovery.year} г.`;
  return [
    `### 🔬 Научное открытие: ${discovery.discovery} (${yearLabel})`,
    `**Первооткрыватель:** ${discovery.who}`,
    '',
    `**Суть явления:** ${discovery.explanation}`,
    '',
    `**Значение для науки и практики:** ${discovery.significance}`,
  ].join('\n');
}

/**
 * Searches Bilimora's local structured curriculum (18 subjects / 2,280 lessons),
 * the 14-node Knowledge Graph, and the 700-discovery archive to provide an immediate,
 * high-signal structured reference even under peak LLM/GPU load or offline mode.
 */
export function lookupLocalKnowledgeReference(query: string): LocalKnowledgeMatch | null {
  if (String(query || '').includes('[ВНУТРЕННИЙ КОНТЕКСТ СРЕДЫ SHIVA')) {
    return null;
  }
  const queryNorm = normalizeText(query);
  const tokens = extractQueryTokens(query);
  if (tokens.length === 0 && queryNorm.length < 3) {
    return null;
  }

  let best: LocalKnowledgeMatch | null = null;
  const consider = (candidate: LocalKnowledgeMatch) => {
    if (!best || candidate.score > best.score) {
      best = candidate;
    }
  };

  // 1. Search Knowledge Graph nodes
  for (const node of KNOWLEDGE_GRAPH_NODES) {
    const score = scoreTextMatch(queryNorm, tokens, [
      { text: node.title, weight: 5 },
      { text: node.domain, weight: 2 },
      { text: node.essence, weight: 2.5 },
      { text: node.misconception, weight: 1.5 },
      { text: node.boundaryConditions, weight: 1.2 },
      { text: (node.relatedInterests || []).join(' '), weight: 1.5 },
    ]);
    if (score >= 4.5) {
      consider({
        sourceType: 'knowledge_graph',
        title: node.title,
        subjectOrDomain: node.domain,
        score,
        markdown: formatKnowledgeGraphMatch(node),
      });
    }
  }

  // 2. Search detailed lessons & modules across the 2,280-lesson curriculum
  for (const subject of SUBJECTS) {
    for (const lesson of subject.sampleLessons) {
      const score = scoreTextMatch(queryNorm, tokens, [
        { text: lesson.title, weight: 5 },
        { text: lesson.summary, weight: 3 },
        { text: lesson.theory.join(' '), weight: 2 },
        { text: lesson.keyFormula || '', weight: 2 },
        { text: subject.name, weight: 2 },
      ]);
      if (score >= 4.5) {
        consider({
          sourceType: 'curriculum_lesson',
          title: lesson.title,
          subjectOrDomain: subject.name,
          score,
          markdown: formatLessonMatch(subject, lesson),
        });
      }
    }

    for (const mod of subject.modules) {
      const score = scoreTextMatch(queryNorm, tokens, [
        { text: mod, weight: 4.5 },
        { text: subject.name, weight: 2.5 },
        { text: subject.description, weight: 2 },
      ]);
      if (score >= 4.5) {
        consider({
          sourceType: 'curriculum_module',
          title: mod,
          subjectOrDomain: subject.name,
          score,
          markdown: formatModuleMatch(subject, mod),
        });
      }
    }
  }

  // 3. Search 700 scientific discoveries catalog
  for (const disc of FLAT_700_DISCOVERIES) {
    const score = scoreTextMatch(queryNorm, tokens, [
      { text: disc.discovery, weight: 5 },
      { text: disc.who, weight: 4 },
      { text: disc.explanation, weight: 2 },
      { text: disc.significance, weight: 1.2 },
    ]);
    if (score >= 5.0) {
      consider({
        sourceType: 'discovery_700',
        title: disc.discovery,
        subjectOrDomain: disc.who,
        score,
        markdown: formatDiscoveryMatch(disc),
      });
    }
  }

  return best;
}
