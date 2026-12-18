import type { Subject, Lesson, Discovery } from '../types.ts';

export type PdfBlock =
  | { type: 'heading'; text: string; level?: 1 | 2 }
  | { type: 'paragraph'; text: string }
  | { type: 'formula'; label?: string; tex: string }
  | { type: 'bullets'; title?: string; items: string[] }
  | { type: 'steps'; title?: string; question?: string; steps: string[]; answer?: string }
  | { type: 'quiz'; number: number; question: string; options: string[] }
  | { type: 'card'; number: number; front: string; back: string; hint?: string }
  | { type: 'callout'; title?: string; text: string }
  | { type: 'divider' };

export interface PdfDocumentSpec {
  filename: string;
  kicker: string;
  title: string;
  subtitle?: string;
  meta?: string[];
  blocks: PdfBlock[];
}

const GREEK_AND_MATH_MAP: Record<string, string> = {
  '\\alpha': 'α',
  '\\beta': 'β',
  '\\gamma': 'γ',
  '\\delta': 'δ',
  '\\epsilon': 'ε',
  '\\varepsilon': 'ε',
  '\\zeta': 'ζ',
  '\\eta': 'η',
  '\\theta': 'θ',
  '\\iota': 'ι',
  '\\kappa': 'κ',
  '\\lambda': 'λ',
  '\\mu': 'μ',
  '\\nu': 'ν',
  '\\xi': 'ξ',
  '\\pi': 'π',
  '\\rho': 'ρ',
  '\\sigma': 'σ',
  '\\tau': 'τ',
  '\\upsilon': 'υ',
  '\\phi': 'φ',
  '\\varphi': 'φ',
  '\\chi': 'χ',
  '\\psi': 'ψ',
  '\\omega': 'ω',
  '\\Gamma': 'Γ',
  '\\Delta': 'Δ',
  '\\Theta': 'Θ',
  '\\Lambda': 'Λ',
  '\\Xi': 'Ξ',
  '\\Pi': 'Π',
  '\\Sigma': 'Σ',
  '\\Phi': 'Φ',
  '\\Psi': 'Ψ',
  '\\Omega': 'Ω',
  '\\cdot': '·',
  '\\times': '×',
  '\\div': '÷',
  '\\pm': '±',
  '\\mp': '∓',
  '\\leq': '≤',
  '\\le': '≤',
  '\\geq': '≥',
  '\\ge': '≥',
  '\\neq': '≠',
  '\\ne': '≠',
  '\\approx': '≈',
  '\\equiv': '≡',
  '\\propto': '∝',
  '\\infty': '∞',
  '\\partial': '∂',
  '\\nabla': '∇',
  '\\sum': '∑',
  '\\prod': '∏',
  '\\int': '∫',
  '\\oint': '∮',
  '\\rightarrow': '→',
  '\\to': '→',
  '\\leftarrow': '←',
  '\\leftrightarrow': '↔',
  '\\Rightarrow': '⇒',
  '\\Leftrightarrow': '⇔',
  '\\rightleftharpoons': '⇌',
  '\\in': '∈',
  '\\notin': '∉',
  '\\subset': '⊂',
  '\\subseteq': '⊆',
  '\\cup': '∪',
  '\\cap': '∩',
  '\\forall': '∀',
  '\\exists': '∃',
  '\\degree': '°',
  '\\circ': '°',
  '\\hbar': 'ℏ',
  '\\ell': 'ℓ',
  '\\vec': '',
};

const SUPERSCRIPTS: Record<string, string> = {
  '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴',
  '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹',
  '+': '⁺', '-': '⁻', '=': '⁼', '(': '⁽', ')': '⁾',
  n: 'ⁿ', i: 'ⁱ',
};

const SUBSCRIPTS: Record<string, string> = {
  '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄',
  '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉',
  '+': '₊', '-': '₋', '=': '₌', '(': '₍', ')': '₎',
  a: 'ₐ', e: 'ₑ', i: 'ᵢ', j: 'ⱼ', k: 'ₖ', n: 'ₙ', m: 'ₘ', o: 'ₒ', p: 'ₚ', r: 'ᵣ', s: 'ₛ', t: 'ₜ', x: 'ₓ',
};

function mapChars(str: string, table: Record<string, string>, fallbackPrefix: string): string {
  const mapped = [...str].map((ch) => table[ch]).join('');
  if (mapped.length === str.length && !mapped.includes('undefined')) {
    return mapped;
  }
  return `${fallbackPrefix}(${str})`;
}

/**
 * Converts LaTeX math expressions and markdown markers into clean, readable Unicode notation
 * suitable for offline PDF typography and print sheets.
 */
export function formatMathForPrint(input: string): string {
  if (!input) return '';
  let text = input
    .replace(/\r\n/g, '\n')
    .replace(/```[\w-]*\n([\s\S]*?)```/g, (_, code: string) => code.trim())
    .replace(/\$\$([\s\S]*?)\$\$/g, (_, inner: string) => `\n${inner.trim()}\n`)
    .replace(/\$([^$\n]+?)\$/g, (_, inner: string) => inner.trim());

  // Replace \frac{a}{b} (handles nested single-level braces cleanly)
  for (let pass = 0; pass < 3; pass++) {
    text = text.replace(/\\d?frac\{([^{}]+)\}\{([^{}]+)\}/g, '($1)/($2)');
    text = text.replace(/\\sqrt\{([^{}]+)\}/g, '√($1)');
    text = text.replace(/\\(?:text|mathrm|mathbf|mathit|vec|hat|bar|overline)\{([^{}]+)\}/g, '$1');
  }

  for (const [cmd, glyph] of Object.entries(GREEK_AND_MATH_MAP)) {
    const escaped = cmd.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    text = text.replace(new RegExp(`${escaped}(?![a-zA-Z])`, 'g'), glyph);
  }

  // Exponents & subscripts like ^2, ^{10}, _0, _{max}
  text = text
    .replace(/\^\{([^{}]+)\}/g, (_, g: string) => mapChars(g, SUPERSCRIPTS, '^'))
    .replace(/\^([0-9ni+-])/g, (_, ch: string) => SUPERSCRIPTS[ch] ?? `^${ch}`)
    .replace(/_\{([^{}]+)\}/g, (_, g: string) => mapChars(g, SUBSCRIPTS, '_'))
    .replace(/_([0-9aeijkmnoprstx+-])/g, (_, ch: string) => SUBSCRIPTS[ch] ?? `_${ch}`);

  // Strip remaining markdown formatting tokens cleanly
  return text
    .replace(/\\left|\\right|\\,/g, ' ')
    .replace(/\\;/g, ' ')
    .replace(/\\!/g, '')
    .replace(/\\([a-zA-Z]+)/g, '$1')
    .replace(/\{([^{}]+)\}/g, '$1')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/__(.*?)__/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

function sanitizeFilename(raw: string): string {
  const withoutControls = [...raw]
    .filter((ch) => ch.charCodeAt(0) >= 32)
    .join('');
  const cleaned = withoutControls
    .trim()
    .replace(/[<>:"/\\|?*]/g, '')
    .replace(/\s+/g, '_')
    .slice(0, 72);
  const base = cleaned || 'bilimora_lesson';
  return base.toLowerCase().endsWith('.pdf') ? base : `${base}.pdf`;
}

export function buildLessonPdfDocument(subject: Subject, lesson: Lesson): PdfDocumentSpec {
  const blocks: PdfBlock[] = [];

  if (lesson.summary) {
    blocks.push({ type: 'paragraph', text: formatMathForPrint(lesson.summary) });
  }

  if (subject.modules && subject.modules.length > 0) {
    blocks.push({
      type: 'bullets',
      title: `Учебные модули курса (${subject.modules.length})`,
      items: subject.modules,
    });
  }

  blocks.push({ type: 'heading', text: 'Теоретическая часть урока', level: 1 });
  for (const p of lesson.theory) {
    blocks.push({ type: 'paragraph', text: formatMathForPrint(p) });
  }

  if (lesson.keyFormula) {
    blocks.push({
      type: 'formula',
      label: 'Ключевая формула урока',
      tex: formatMathForPrint(lesson.keyFormula),
    });
  }

  blocks.push({ type: 'heading', text: 'Разбор типовой задачи', level: 1 });
  blocks.push({
    type: 'steps',
    question: formatMathForPrint(lesson.exampleProblem.question),
    steps: lesson.exampleProblem.stepByStepSolution.map((s) => formatMathForPrint(s)),
    answer: formatMathForPrint(lesson.exampleProblem.answer),
  });

  if (lesson.miniTest) {
    blocks.push({ type: 'divider' });
    blocks.push({ type: 'heading', text: 'Контрольный мини-тест для самопроверки', level: 1 });
    blocks.push({
      type: 'quiz',
      number: 1,
      question: formatMathForPrint(lesson.miniTest.question),
      options: lesson.miniTest.options.map((opt) => formatMathForPrint(opt)),
    });
    const correctLetter = String.fromCharCode(65 + Math.max(0, lesson.miniTest.correctIndex));
    const correctOpt = lesson.miniTest.options[lesson.miniTest.correctIndex] || '';
    blocks.push({
      type: 'callout',
      title: 'Ключ и пояснение (для самопроверки)',
      text: `Правильный ответ: ${correctLetter}) ${formatMathForPrint(correctOpt)}.\n${formatMathForPrint(lesson.miniTest.explanation)}`,
    });
  }

  return {
    filename: sanitizeFilename(`Bilimora_${subject.name}_${lesson.title}`),
    kicker: `Bilimora · ${subject.name}`,
    title: lesson.title,
    subtitle: `${lesson.gradeLevel} · Время изучения ~${lesson.durationMinutes} мин`,
    meta: [
      `Предмет: ${subject.name}`,
      `Уровень: ${lesson.gradeLevel}`,
      `Уроков в курсе: ${subject.lessonCount}`,
    ],
    blocks,
  };
}

export function buildMaterialPdfDocument(
  format: 'lesson' | 'summary' | 'explanation' | 'flashcards' | 'test' | 'presentation',
  topicFallback: string,
  result: any
): PdfDocumentSpec {
  const title = result?.title || result?.testTitle || result?.deckTitle || topicFallback || 'Учебный материал';
  const formatTitles: Record<string, string> = {
    lesson: 'Конспект урока',
    summary: 'Учебная шпаргалка и конспект',
    explanation: 'Подробное объяснение темы',
    flashcards: 'Флэш-карточки для запоминания',
    test: 'Контрольный тест',
    presentation: 'Раздаточный материал презентации',
  };
  const blocks: PdfBlock[] = [];

  if (format === 'presentation' && Array.isArray(result?.slides)) {
    result.slides.forEach((slide: any, idx: number) => {
      blocks.push({
        type: 'heading',
        text: `Слайд ${idx + 1}. ${formatMathForPrint(slide.title || 'Без названия')}`,
        level: 1,
      });
      if (slide.subtitle) {
        blocks.push({ type: 'paragraph', text: formatMathForPrint(slide.subtitle) });
      }
      if (Array.isArray(slide.bulletPoints) && slide.bulletPoints.length > 0) {
        blocks.push({
          type: 'bullets',
          items: slide.bulletPoints.map((bp: string) => formatMathForPrint(bp)),
        });
      }
      if (slide.highlightFact) {
        blocks.push({
          type: 'formula',
          label: 'Ключевой факт',
          tex: formatMathForPrint(slide.highlightFact),
        });
      }
      if (slide.speakerNotes) {
        blocks.push({
          type: 'callout',
          title: 'Заметки докладчика',
          text: formatMathForPrint(slide.speakerNotes),
        });
      }
    });
  } else if (format === 'test' && Array.isArray(result?.questions)) {
    const answerKeys: string[] = [];
    result.questions.forEach((q: any, idx: number) => {
      blocks.push({
        type: 'quiz',
        number: idx + 1,
        question: formatMathForPrint(q.question || ''),
        options: Array.isArray(q.options) ? q.options.map((o: string) => formatMathForPrint(o)) : [],
      });
      const letter = String.fromCharCode(65 + Math.max(0, Number(q.correctIndex ?? 0)));
      const optText = Array.isArray(q.options) ? q.options[q.correctIndex] || '' : '';
      const expl = q.explanation ? ` — ${formatMathForPrint(q.explanation)}` : '';
      answerKeys.push(`${idx + 1}. ${letter}) ${formatMathForPrint(optText)}${expl}`);
    });
    if (answerKeys.length > 0) {
      blocks.push({ type: 'divider' });
      blocks.push({
        type: 'bullets',
        title: 'Ключи ответов и пояснения (для самопроверки)',
        items: answerKeys,
      });
    }
  } else if (format === 'flashcards' && Array.isArray(result?.cards)) {
    result.cards.forEach((card: any, idx: number) => {
      blocks.push({
        type: 'card',
        number: idx + 1,
        front: formatMathForPrint(card.front || ''),
        back: formatMathForPrint(card.back || ''),
        hint: card.hint ? formatMathForPrint(card.hint) : undefined,
      });
    });
  } else {
    const rawContent = String(result?.content || '');
    const paragraphs = parseMarkdownIntoBlocks(rawContent);
    blocks.push(...paragraphs);
  }

  return {
    filename: sanitizeFilename(`Bilimora_${formatTitles[format] || 'Material'}_${title}`),
    kicker: `Bilimora · ${formatTitles[format] || 'Учебный материал'}`,
    title: formatMathForPrint(title),
    meta: [
      `Формат: ${formatTitles[format] || format}`,
      `Дата экспорта: ${new Date().toLocaleDateString('ru-RU')}`,
    ],
    blocks,
  };
}

export function buildDiscoveryPdfDocument(discovery: Discovery): PdfDocumentSpec {
  const blocks: PdfBlock[] = [
    {
      type: 'callout',
      title: 'Первооткрыватель и дата',
      text: `${discovery.scientists.join(', ')} (${discovery.year})${discovery.nobelPrize ? ` · Нобелевская премия: ${discovery.nobelPrize}` : ''}`,
    },
    { type: 'heading', text: 'Суть открытия', level: 1 },
    ...parseMarkdownIntoBlocks(discovery.summary),
  ];

  if (discovery.fullStory) {
    blocks.push({ type: 'heading', text: 'История и значение для науки', level: 1 });
    blocks.push(...parseMarkdownIntoBlocks(discovery.fullStory));
  }

  if (discovery.keyFactOrFormula) {
    blocks.push({
      type: 'formula',
      label: 'Формула / Фундаментальный принцип',
      tex: formatMathForPrint(discovery.keyFactOrFormula),
    });
  }

  if (discovery.practicalApplication) {
    blocks.push({ type: 'heading', text: 'Практическое применение сегодня', level: 1 });
    blocks.push(...parseMarkdownIntoBlocks(discovery.practicalApplication));
  }

  return {
    filename: sanitizeFilename(`Bilimora_Discovery_${discovery.title}`),
    kicker: `Bilimora · ${discovery.category} · ${discovery.year}`,
    title: discovery.title,
    meta: [
      `Категория: ${discovery.category}`,
      `Учёные: ${discovery.scientists.join(', ')}`,
    ],
    blocks,
  };
}

export function buildChatPdfDocument(title: string, modeLabel: string, markdownText: string): PdfDocumentSpec {
  return {
    filename: sanitizeFilename(`Bilimora_Archi_${title}`),
    kicker: `Bilimora · Конспект занятия с ИИ-учителем Архи (${modeLabel})`,
    title: formatMathForPrint(title),
    meta: [
      `Режим: ${modeLabel}`,
      `Дата: ${new Date().toLocaleDateString('ru-RU')}`,
    ],
    blocks: parseMarkdownIntoBlocks(markdownText),
  };
}

function parseMarkdownIntoBlocks(markdown: string): PdfBlock[] {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const blocks: PdfBlock[] = [];
  let currentPara: string[] = [];
  let currentBullets: string[] = [];
  let inDisplayMath = false;
  let mathBuffer: string[] = [];

  const flushPara = () => {
    if (currentPara.length > 0) {
      blocks.push({ type: 'paragraph', text: formatMathForPrint(currentPara.join(' ')) });
      currentPara = [];
    }
  };
  const flushBullets = () => {
    if (currentBullets.length > 0) {
      blocks.push({ type: 'bullets', items: currentBullets.map((b) => formatMathForPrint(b)) });
      currentBullets = [];
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();

    if (line.startsWith('$$')) {
      flushPara();
      flushBullets();
      if (line.endsWith('$$') && line.length > 4) {
        blocks.push({ type: 'formula', tex: formatMathForPrint(line.slice(2, -2)) });
      } else if (!inDisplayMath) {
        inDisplayMath = true;
        mathBuffer = [];
        const rest = line.slice(2).trim();
        if (rest) mathBuffer.push(rest);
      } else {
        inDisplayMath = false;
        blocks.push({ type: 'formula', tex: formatMathForPrint(mathBuffer.join(' ')) });
        mathBuffer = [];
      }
      continue;
    }

    if (inDisplayMath) {
      mathBuffer.push(line);
      continue;
    }

    if (!line) {
      flushPara();
      flushBullets();
      continue;
    }

    if (/^[-*_]{3,}$/.test(line)) {
      flushPara();
      flushBullets();
      blocks.push({ type: 'divider' });
      continue;
    }

    const headingMatch = line.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      flushPara();
      flushBullets();
      blocks.push({
        type: 'heading',
        level: headingMatch[1].length <= 2 ? 1 : 2,
        text: formatMathForPrint(headingMatch[2]),
      });
      continue;
    }

    const bulletMatch = line.match(/^[-*•]\s+(.+)$/) || line.match(/^\d+[.)]\s+(.+)$/);
    if (bulletMatch) {
      flushPara();
      currentBullets.push(bulletMatch[1]);
      continue;
    }

    flushBullets();
    currentPara.push(line);
  }

  flushPara();
  flushBullets();
  if (inDisplayMath && mathBuffer.length > 0) {
    blocks.push({ type: 'formula', tex: formatMathForPrint(mathBuffer.join(' ')) });
  }
  return blocks;
}

function wrapTextLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const paragraphs = text.split('\n');
  const out: string[] = [];

  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) {
      out.push('');
      continue;
    }
    const words = trimmed.split(/\s+/);
    let line = '';
    for (const word of words) {
      const candidate = line ? `${line} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        line = candidate;
      } else {
        if (line) out.push(line);
        // Break oversized single tokens cleanly
        if (ctx.measureText(word).width > maxWidth) {
          let chunk = '';
          for (const ch of word) {
            if (ctx.measureText(chunk + ch).width > maxWidth) {
              if (chunk) out.push(chunk);
              chunk = ch;
            } else {
              chunk += ch;
            }
          }
          line = chunk;
        } else {
          line = word;
        }
      }
    }
    if (line) out.push(line);
  }
  return out;
}

/**
 * Generates and downloads a crisp multi-page A4 PDF file directly using high-DPI Canvas rendering + jsPDF.
 * Works offline, avoids popup blockers in iFrames, and preserves full Cyrillic/Unicode math notation.
 */
export async function downloadStructuredPdf(spec: PdfDocumentSpec): Promise<void> {
  if (typeof document === 'undefined') return;
  try {
    await document.fonts?.ready;
  } catch {
    // proceed with system fonts if FontFaceSet unavailable
  }

  const { jsPDF } = await import('jspdf');

  // 200 DPI A4 canvas (210mm x 297mm)
  const PAGE_W = 1654;
  const PAGE_H = 2339;
  const MARGIN_X = 118;
  const CONTENT_W = PAGE_W - MARGIN_X * 2;
  const TOP_Y = 148;
  const BOTTOM_Y = PAGE_H - 125;

  const SANS = '"Manrope", system-ui, -apple-system, sans-serif';
  const SERIF = '"Source Serif 4", Georgia, serif';
  const MONO = '"IBM Plex Mono", ui-monospace, monospace';

  const pages: HTMLCanvasElement[] = [];
  let y = TOP_Y;

  const startNewPage = (): CanvasRenderingContext2D => {
    const newCanvas = document.createElement('canvas');
    newCanvas.width = PAGE_W;
    newCanvas.height = PAGE_H;
    const context = newCanvas.getContext('2d');
    if (!context) throw new Error('Canvas 2D недоступен для генерации PDF');
    context.fillStyle = '#FFFFFF';
    context.fillRect(0, 0, PAGE_W, PAGE_H);

    // Subtle running header
    context.font = `600 22px ${MONO}`;
    context.fillStyle = '#64748B';
    context.fillText(spec.kicker.slice(0, 74), MARGIN_X, 78);

    context.strokeStyle = '#E2E8F0';
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(MARGIN_X, 98);
    context.lineTo(PAGE_W - MARGIN_X, 98);
    context.stroke();

    pages.push(newCanvas);
    y = TOP_Y;
    return context;
  };

  let ctx: CanvasRenderingContext2D = startNewPage();

  const ensureSpace = (neededHeight: number) => {
    if (y + neededHeight > BOTTOM_Y && y > TOP_Y + 20) {
      const prevFont = ctx.font;
      const prevFill = ctx.fillStyle;
      ctx = startNewPage();
      ctx.font = prevFont;
      ctx.fillStyle = prevFill;
    }
  };

  // Document Header Block
  ctx.font = `700 50px ${SERIF}`;
  ctx.fillStyle = '#0F172A';
  const titleLines = wrapTextLines(ctx, spec.title, CONTENT_W);
  for (const tl of titleLines) {
    ensureSpace(64);
    ctx.fillText(tl, MARGIN_X, y);
    y += 62;
  }

  if (spec.subtitle) {
    y += 4;
    ctx.font = `500 26px ${SANS}`;
    ctx.fillStyle = '#475569';
    const subLines = wrapTextLines(ctx, spec.subtitle, CONTENT_W);
    for (const sl of subLines) {
      ensureSpace(36);
      ctx.fillText(sl, MARGIN_X, y);
      y += 36;
    }
  }

  if (spec.meta && spec.meta.length > 0) {
    y += 8;
    ctx.font = `500 22px ${MONO}`;
    ctx.fillStyle = '#64748B';
    const metaText = spec.meta.join('  ·  ');
    const metaLines = wrapTextLines(ctx, metaText, CONTENT_W);
    for (const ml of metaLines) {
      ensureSpace(32);
      ctx.fillText(ml, MARGIN_X, y);
      y += 32;
    }
  }

  y += 14;
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(MARGIN_X, y);
  ctx.lineTo(PAGE_W - MARGIN_X, y);
  ctx.stroke();
  y += 38;

  // Render Blocks
  for (const block of spec.blocks) {
    if (block.type === 'divider') {
      ensureSpace(36);
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(MARGIN_X, y);
      ctx.lineTo(PAGE_W - MARGIN_X, y);
      ctx.stroke();
      y += 32;
      continue;
    }

    if (block.type === 'heading') {
      const fontSize = block.level === 2 ? 30 : 35;
      const lineH = block.level === 2 ? 42 : 48;
      y += 14;
      ensureSpace(lineH + 40);
      ctx.font = `700 ${fontSize}px ${SERIF}`;
      ctx.fillStyle = '#0F172A';
      const lines = wrapTextLines(ctx, block.text, CONTENT_W);
      for (const l of lines) {
        ensureSpace(lineH);
        ctx.fillText(l, MARGIN_X, y);
        y += lineH;
      }
      y += 8;
      continue;
    }

    if (block.type === 'paragraph') {
      ctx.font = `400 27px ${SANS}`;
      ctx.fillStyle = '#1E293B';
      const lines = wrapTextLines(ctx, block.text, CONTENT_W);
      for (const l of lines) {
        if (!l) {
          y += 18;
          continue;
        }
        ensureSpace(40);
        ctx.fillText(l, MARGIN_X, y);
        y += 40;
      }
      y += 16;
      continue;
    }

    if (block.type === 'formula') {
      ctx.font = `600 29px ${MONO}`;
      const texLines = wrapTextLines(ctx, block.tex, CONTENT_W - 68);
      const labelH = block.label ? 38 : 0;
      const boxH = 36 + labelH + Math.max(1, texLines.length) * 42 + 24;
      ensureSpace(boxH + 20);

      ctx.fillStyle = '#F8FAFC';
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(MARGIN_X, y, CONTENT_W, boxH, 16);
      ctx.fill();
      ctx.stroke();

      let innerY = y + 38;
      if (block.label) {
        ctx.font = `700 21px ${SANS}`;
        ctx.fillStyle = '#1D4ED8';
        ctx.fillText(block.label, MARGIN_X + 34, innerY);
        innerY += 40;
      }
      ctx.font = `600 29px ${MONO}`;
      ctx.fillStyle = '#0F172A';
      for (const tl of texLines) {
        ctx.fillText(tl, MARGIN_X + 34, innerY);
        innerY += 42;
      }
      y += boxH + 24;
      continue;
    }

    if (block.type === 'bullets') {
      if (block.title) {
        ensureSpace(46);
        ctx.font = `700 26px ${SANS}`;
        ctx.fillStyle = '#0F172A';
        ctx.fillText(block.title, MARGIN_X, y);
        y += 42;
      }
      ctx.font = `400 26px ${SANS}`;
      for (const item of block.items) {
        const itemLines = wrapTextLines(ctx, item, CONTENT_W - 42);
        ensureSpace(Math.min(itemLines.length * 38, 120));
        itemLines.forEach((il, i) => {
          ensureSpace(38);
          if (i === 0) {
            ctx.fillStyle = '#1D4ED8';
            ctx.fillText('•', MARGIN_X + 6, y);
          }
          ctx.fillStyle = '#1E293B';
          ctx.fillText(il, MARGIN_X + 38, y);
          y += 38;
        });
        y += 8;
      }
      y += 14;
      continue;
    }

    if (block.type === 'steps') {
      if (block.question) {
        ctx.font = `600 27px ${SANS}`;
        const qLines = wrapTextLines(ctx, `Задача: ${block.question}`, CONTENT_W);
        for (const ql of qLines) {
          ensureSpace(40);
          ctx.fillStyle = '#0F172A';
          ctx.fillText(ql, MARGIN_X, y);
          y += 40;
        }
        y += 12;
      }

      ctx.font = `400 26px ${SANS}`;
      for (const step of block.steps) {
        const sLines = wrapTextLines(ctx, step, CONTENT_W - 28);
        for (const sl of sLines) {
          ensureSpace(38);
          ctx.fillStyle = '#334155';
          ctx.fillText(sl, MARGIN_X + 24, y);
          y += 38;
        }
        y += 8;
      }

      if (block.answer) {
        y += 6;
        ctx.font = `700 26px ${SANS}`;
        const ansLines = wrapTextLines(ctx, `Ответ: ${block.answer}`, CONTENT_W - 48);
        const boxH = 34 + ansLines.length * 38 + 20;
        ensureSpace(boxH + 16);
        ctx.fillStyle = '#F0FDF4';
        ctx.strokeStyle = '#BBF7D0';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(MARGIN_X, y, CONTENT_W, boxH, 12);
        ctx.fill();
        ctx.stroke();

        let ay = y + 42;
        ctx.fillStyle = '#065F46';
        for (const al of ansLines) {
          ctx.fillText(al, MARGIN_X + 24, ay);
          ay += 38;
        }
        y += boxH + 20;
      }
      y += 12;
      continue;
    }

    if (block.type === 'quiz') {
      ctx.font = `700 27px ${SANS}`;
      const qLines = wrapTextLines(ctx, `${block.number}. ${block.question}`, CONTENT_W);
      ensureSpace(qLines.length * 40 + block.options.length * 36 + 36);
      ctx.fillStyle = '#0F172A';
      for (const ql of qLines) {
        ensureSpace(40);
        ctx.fillText(ql, MARGIN_X, y);
        y += 40;
      }
      y += 6;
      ctx.font = `400 25px ${SANS}`;
      block.options.forEach((opt, idx) => {
        const letter = String.fromCharCode(65 + idx);
        const oLines = wrapTextLines(ctx, `${letter}) ${opt}`, CONTENT_W - 36);
        for (const ol of oLines) {
          ensureSpace(36);
          ctx.fillStyle = '#334155';
          ctx.fillText(ol, MARGIN_X + 28, y);
          y += 36;
        }
      });
      y += 20;
      continue;
    }

    if (block.type === 'card') {
      ctx.font = `700 26px ${SANS}`;
      const frontLines = wrapTextLines(ctx, `${block.number}. Вопрос: ${block.front}`, CONTENT_W - 52);
      ctx.font = `400 25px ${SANS}`;
      const backLines = wrapTextLines(ctx, `Ответ: ${block.back}`, CONTENT_W - 52);
      const hintLines = block.hint ? wrapTextLines(ctx, `Подсказка: ${block.hint}`, CONTENT_W - 52) : [];
      const boxH =
        34 +
        frontLines.length * 38 +
        10 +
        backLines.length * 36 +
        (hintLines.length ? 8 + hintLines.length * 32 : 0) +
        24;
      ensureSpace(boxH + 16);

      ctx.fillStyle = '#F8FAFC';
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(MARGIN_X, y, CONTENT_W, boxH, 14);
      ctx.fill();
      ctx.stroke();

      let cy = y + 42;
      ctx.font = `700 26px ${SANS}`;
      ctx.fillStyle = '#0F172A';
      for (const fl of frontLines) {
        ctx.fillText(fl, MARGIN_X + 26, cy);
        cy += 38;
      }
      cy += 8;
      ctx.font = `400 25px ${SANS}`;
      ctx.fillStyle = '#1E293B';
      for (const bl of backLines) {
        ctx.fillText(bl, MARGIN_X + 26, cy);
        cy += 36;
      }
      if (hintLines.length) {
        cy += 6;
        ctx.font = `400 22px ${SANS}`;
        ctx.fillStyle = '#64748B';
        for (const hl of hintLines) {
          ctx.fillText(hl, MARGIN_X + 26, cy);
          cy += 32;
        }
      }
      y += boxH + 18;
      continue;
    }

    if (block.type === 'callout') {
      ctx.font = `400 25px ${SANS}`;
      const bodyLines = wrapTextLines(ctx, block.text, CONTENT_W - 52);
      const titleH = block.title ? 40 : 0;
      const boxH = 34 + titleH + bodyLines.length * 36 + 22;
      ensureSpace(boxH + 20);

      ctx.fillStyle = '#F8FAFC';
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(MARGIN_X, y, CONTENT_W, boxH, 14);
      ctx.fill();
      ctx.stroke();

      let cy = y + 40;
      if (block.title) {
        ctx.font = `700 24px ${SANS}`;
        ctx.fillStyle = '#0F172A';
        ctx.fillText(block.title, MARGIN_X + 26, cy);
        cy += 40;
      }
      ctx.font = `400 25px ${SANS}`;
      ctx.fillStyle = '#334155';
      for (const bl of bodyLines) {
        if (!bl) {
          cy += 16;
          continue;
        }
        ctx.fillText(bl, MARGIN_X + 26, cy);
        cy += 36;
      }
      y += boxH + 20;
    }
  }

  // Stamp footer & page numbers onto every page
  const totalPages = pages.length;
  pages.forEach((pCanvas, index) => {
    const pCtx = pCanvas.getContext('2d');
    if (!pCtx) return;
    pCtx.strokeStyle = '#E2E8F0';
    pCtx.lineWidth = 2;
    pCtx.beginPath();
    pCtx.moveTo(MARGIN_X, PAGE_H - 96);
    pCtx.lineTo(PAGE_W - MARGIN_X, PAGE_H - 96);
    pCtx.stroke();

    pCtx.font = `500 21px ${MONO}`;
    pCtx.fillStyle = '#64748B';
    pCtx.fillText('Bilimora · Материал для печати и офлайн-изучения', MARGIN_X, PAGE_H - 58);

    const pageLabel = `Стр. ${index + 1} из ${totalPages}`;
    const labelW = pCtx.measureText(pageLabel).width;
    pCtx.fillText(pageLabel, PAGE_W - MARGIN_X - labelW, PAGE_H - 58);
  });

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  pages.forEach((pCanvas, idx) => {
    if (idx > 0) pdf.addPage();
    const imgData = pCanvas.toDataURL('image/jpeg', 0.92);
    pdf.addImage(imgData, 'JPEG', 0, 0, 210, 297, undefined, 'FAST');
  });

  pdf.save(sanitizeFilename(spec.filename));
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Renders an isolated clean A4 print sheet into the DOM and invokes window.print()
 * without using window.open() (iFrame-safe).
 */
export function printStructuredDocument(spec: PdfDocumentSpec): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;

  const existing = document.getElementById('bilimora-print-sheet');
  if (existing) existing.remove();

  const container = document.createElement('div');
  container.id = 'bilimora-print-sheet';

  const parts: string[] = [];
  parts.push(`<div class="bp-kicker">${escapeHtml(spec.kicker)}</div>`);
  parts.push(`<h1 class="bp-title">${escapeHtml(spec.title)}</h1>`);
  if (spec.subtitle) {
    parts.push(`<p class="bp-subtitle">${escapeHtml(spec.subtitle)}</p>`);
  }
  if (spec.meta && spec.meta.length > 0) {
    parts.push(`<div class="bp-meta">${spec.meta.map(escapeHtml).join(' · ')}</div>`);
  }
  parts.push('<hr class="bp-hr" />');

  for (const block of spec.blocks) {
    if (block.type === 'divider') {
      parts.push('<hr class="bp-hr" />');
    } else if (block.type === 'heading') {
      const tag = block.level === 2 ? 'h3' : 'h2';
      parts.push(`<${tag} class="bp-h">${escapeHtml(block.text)}</${tag}>`);
    } else if (block.type === 'paragraph') {
      parts.push(`<p class="bp-p">${escapeHtml(block.text).replace(/\n/g, '<br />')}</p>`);
    } else if (block.type === 'formula') {
      parts.push('<div class="bp-box">');
      if (block.label) parts.push(`<div class="bp-box-label">${escapeHtml(block.label)}</div>`);
      parts.push(`<div class="bp-formula">${escapeHtml(block.tex)}</div>`);
      parts.push('</div>');
    } else if (block.type === 'bullets') {
      if (block.title) parts.push(`<div class="bp-sub">${escapeHtml(block.title)}</div>`);
      parts.push('<ul class="bp-ul">');
      for (const item of block.items) {
        parts.push(`<li>${escapeHtml(item)}</li>`);
      }
      parts.push('</ul>');
    } else if (block.type === 'steps') {
      if (block.question) parts.push(`<p class="bp-q"><strong>Задача:</strong> ${escapeHtml(block.question)}</p>`);
      parts.push('<ol class="bp-ol">');
      for (const s of block.steps) {
        parts.push(`<li>${escapeHtml(s)}</li>`);
      }
      parts.push('</ol>');
      if (block.answer) {
        parts.push(`<div class="bp-ans"><strong>Ответ:</strong> ${escapeHtml(block.answer)}</div>`);
      }
    } else if (block.type === 'quiz') {
      parts.push(`<div class="bp-quiz"><div class="bp-q">${block.number}. ${escapeHtml(block.question)}</div><ul class="bp-opts">`);
      block.options.forEach((opt, i) => {
        const letter = String.fromCharCode(65 + i);
        parts.push(`<li>${letter}) ${escapeHtml(opt)}</li>`);
      });
      parts.push('</ul></div>');
    } else if (block.type === 'card') {
      parts.push(
        `<div class="bp-box"><div class="bp-q">${block.number}. ${escapeHtml(block.front)}</div><p class="bp-p"><strong>Ответ:</strong> ${escapeHtml(block.back)}</p>${
          block.hint ? `<div class="bp-hint">Подсказка: ${escapeHtml(block.hint)}</div>` : ''
        }</div>`
      );
    } else if (block.type === 'callout') {
      parts.push('<div class="bp-box">');
      if (block.title) parts.push(`<div class="bp-sub">${escapeHtml(block.title)}</div>`);
      parts.push(`<p class="bp-p">${escapeHtml(block.text).replace(/\n/g, '<br />')}</p>`);
      parts.push('</div>');
    }
  }

  container.innerHTML = parts.join('');
  document.body.appendChild(container);

  const cleanup = () => {
    container.remove();
    window.removeEventListener('afterprint', cleanup);
  };
  window.addEventListener('afterprint', cleanup);
  window.print();
  setTimeout(cleanup, 1500);
}
