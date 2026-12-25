import type {
  GeneratedPresentation,
  PresentationSlide,
  ThemeConfig,
} from '../types.ts';
import type { Language } from '../i18n/translations.ts';
import { getFontConfig } from '../data/presentationFonts.ts';

interface HtmlExportCopy {
  htmlLang: Language;
  presentation: string;
  aspect: string;
  keyMetric: string;
  stagePrefix: string;
  stepPrefix: string;
  beforeApproach: string;
  afterApproach: string;
  whatDataShows: string;
  notesTitleAttr: string;
  notesBtn: string;
  screenTitleAttr: string;
  screenBtn: string;
  slideOf: (n: number, total: number) => string;
  speakerNotes: string;
  close: string;
  navLabel: string;
  spaceKey: string;
  screenLabel: string;
  notesLabel: string;
  prevBtn: string;
  nextBtn: string;
  noNotesFallback: string;
  gridBtn: string;
  timerBtn: string;
  autoBtn: string;
  laserBtn: string;
  gridTitle: string;
  blackoutHint: string;
  shortcutsHint: string;
}

const HTML_EXPORT_COPY: Record<Language, HtmlExportCopy> = {
  ru: {
    htmlLang: 'ru',
    presentation: 'Презентация',
    aspect: 'Аспект',
    keyMetric: 'Ключевой показатель',
    stagePrefix: 'Этап',
    stepPrefix: 'Шаг',
    beforeApproach: 'До / Классический подход',
    afterApproach: 'После / Современный подход',
    whatDataShows: 'Что показывают данные',
    notesTitleAttr: 'Заметки спикера (N)',
    notesBtn: 'Заметки [N]',
    screenTitleAttr: 'На весь экран (F)',
    screenBtn: 'Экран [F]',
    slideOf: (n, total) => `Слайд ${n} из ${total}`,
    speakerNotes: 'Заметки спикера',
    close: 'Закрыть',
    navLabel: 'Навигация:',
    spaceKey: 'Пробел',
    screenLabel: 'Экран:',
    notesLabel: 'Заметки:',
    prevBtn: '← Назад',
    nextBtn: 'Вперёд →',
    noNotesFallback: 'Для этого слайда нет дополнительных заметок.',
    gridBtn: 'Сетка [G]',
    timerBtn: 'Таймер [T]',
    autoBtn: 'Авто [A]',
    laserBtn: 'Указка [L]',
    gridTitle: 'Обзор слайдов',
    blackoutHint: 'Пауза (нажмите B или кликните, чтобы вернуться)',
    shortcutsHint: 'G сетка · T таймер · A авто · L указка · B пауза',
  },
  mn: {
    htmlLang: 'mn',
    presentation: 'Танилцуулга',
    aspect: 'Талууд',
    keyMetric: 'Гол үзүүлэлт',
    stagePrefix: 'Үе шат',
    stepPrefix: 'Алхам',
    beforeApproach: 'Өмнөх / Уламжлалт арга',
    afterApproach: 'Дараах / Орчин үеийн арга',
    whatDataShows: 'Өгөгдөл юу харуулж байна вэ',
    notesTitleAttr: 'Илтгэгчийн тэмдэглэл (N)',
    notesBtn: 'Тэмдэглэл [N]',
    screenTitleAttr: 'Бүтэн дэлгэц (F)',
    screenBtn: 'Дэлгэц [F]',
    slideOf: (n, total) => `Слайд ${n} / ${total}`,
    speakerNotes: 'Илтгэгчийн тэмдэглэл',
    close: 'Хаах',
    navLabel: 'Шилжих:',
    spaceKey: 'Space',
    screenLabel: 'Дэлгэц:',
    notesLabel: 'Тэмдэглэл:',
    prevBtn: '← Өмнөх',
    nextBtn: 'Дараах →',
    noNotesFallback: 'Энэ слайдад нэмэлт тэмдэглэл байхгүй.',
    gridBtn: 'Тор [G]',
    timerBtn: 'Цаг [T]',
    autoBtn: 'Авто [A]',
    laserBtn: 'Заагч [L]',
    gridTitle: 'Бүх слайдын тойм',
    blackoutHint: 'Завсарлага (B дарах эсвэл товшиж буцна уу)',
    shortcutsHint: 'G тор · T цаг · A авто · L заагч · B завсарлага',
  },
  en: {
    htmlLang: 'en',
    presentation: 'Presentation',
    aspect: 'Aspect',
    keyMetric: 'Key Metric',
    stagePrefix: 'Stage',
    stepPrefix: 'Step',
    beforeApproach: 'Before / Legacy Approach',
    afterApproach: 'After / Modern Approach',
    whatDataShows: 'What the Data Shows',
    notesTitleAttr: 'Speaker Notes (N)',
    notesBtn: 'Notes [N]',
    screenTitleAttr: 'Fullscreen (F)',
    screenBtn: 'Fullscreen [F]',
    slideOf: (n, total) => `Slide ${n} of ${total}`,
    speakerNotes: 'Speaker Notes',
    close: 'Close',
    navLabel: 'Navigation:',
    spaceKey: 'Space',
    screenLabel: 'Fullscreen:',
    notesLabel: 'Notes:',
    prevBtn: '← Previous',
    nextBtn: 'Next →',
    noNotesFallback: 'No additional speaker notes for this slide.',
    gridBtn: 'Grid [G]',
    timerBtn: 'Timer [T]',
    autoBtn: 'Auto [A]',
    laserBtn: 'Laser [L]',
    gridTitle: 'Slide Overview',
    blackoutHint: 'Paused (press B or click to resume)',
    shortcutsHint: 'G grid · T timer · A auto · L laser · B blackout',
  },
};

function escapeHtml(str: string): string {
  if (!str) return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeHexColor(hex: string | undefined, fallback: string): string {
  const cleaned = String(hex || '').trim().replace(/^#/, '');
  return /^[0-9a-fA-F]{3,8}$/.test(cleaned) ? cleaned : fallback;
}

function sanitizeMediaUrl(rawUrl: string): string {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/api/')) return trimmed;
  if (trimmed.startsWith('/assets/')) {
    if (typeof window !== 'undefined' && window.location?.origin) {
      return `${window.location.origin}${trimmed}`;
    }
    return trimmed;
  }
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[a-zA-Z0-9+/=]+$/i.test(trimmed)) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return '';
  }
  return '';
}

function formatRichText(str: string): string {
  const escaped = escapeHtml(str || '');
  return escaped.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
}

function renderChartSvg(slide: PresentationSlide, theme: ThemeConfig): string {
  const chart = slide.chartData;
  const items = chart?.items?.slice(0, 7) || [];
  if (!chart || items.length === 0) return '';

  const maxVal = Math.max(...items.map((d) => Number(d.value) || 0), 1);
  const minVal = Math.min(...items.map((d) => Number(d.value) || 0), 0);
  const range = Math.max(maxVal - Math.min(0, minVal), 1);
  const isLine = chart.chartType === 'line' && items.length >= 2;

  const width = 560;
  const height = 220;
  const padLeft = 38;
  const padRight = 24;
  const padTop = 28;
  const padBottom = 42;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;
  const gridStroke = theme.isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';

  const gridLines = [0, 0.25, 0.5, 0.75, 1]
    .map((frac) => {
      const y = padTop + plotH * (1 - frac);
      const tickVal = Math.round((Math.min(0, minVal) + range * frac) * 10) / 10;
      return `
        <line x1="${padLeft}" y1="${y}" x2="${width - padRight}" y2="${y}" stroke="${gridStroke}" stroke-dasharray="3 3" />
        <text x="${padLeft - 8}" y="${y + 3}" text-anchor="end" fill="#${theme.subtitle}" font-size="10">${tickVal}</text>
      `;
    })
    .join('');

  let seriesSvg: string;
  if (isLine) {
    const pts = items.map((item, i) => {
      const x = padLeft + (i / Math.max(items.length - 1, 1)) * plotW;
      const val = Number(item.value) || 0;
      const y = padTop + plotH - ((val - Math.min(0, minVal)) / range) * plotH;
      return { x, y, val, label: item.label || '' };
    });
    const linePoints = pts.map((p) => `${p.x},${p.y}`).join(' ');
    const areaPoints = `${padLeft},${padTop + plotH} ${linePoints} ${padLeft + plotW},${padTop + plotH}`;
    seriesSvg = `
      <polygon fill="#${theme.accent}" fill-opacity="0.14" points="${areaPoints}" />
      <polyline fill="none" stroke="#${theme.accent}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" points="${linePoints}" />
      ${pts
        .map(
          (p) => `
          <circle cx="${p.x}" cy="${p.y}" r="5" fill="#${theme.bg}" stroke="#${theme.accent}" stroke-width="2.5" />
          <text x="${p.x}" y="${p.y - 10}" text-anchor="middle" fill="#${theme.title}" font-size="11" font-weight="700">${p.val}</text>
          <text x="${p.x}" y="${height - 14}" text-anchor="middle" fill="#${theme.subtitle}" font-size="10">${escapeHtml(p.label.length > 12 ? `${p.label.slice(0, 11)}…` : p.label)}</text>
        `
        )
        .join('')}
    `;
  } else {
    const slotW = plotW / items.length;
    const barW = Math.min(48, slotW * 0.58);
    seriesSvg = items
      .map((item, i) => {
        const x = padLeft + i * slotW + (slotW - barW) / 2;
        const val = Number(item.value) || 0;
        const barH = Math.max(4, ((val - Math.min(0, minVal)) / range) * plotH);
        const y = padTop + plotH - barH;
        const label = item.label || '';
        return `
          <rect x="${x}" y="${y}" width="${barW}" height="${barH}" rx="6" fill="#${theme.accent}" fill-opacity="0.88" />
          <text x="${x + barW / 2}" y="${y - 7}" text-anchor="middle" fill="#${theme.title}" font-size="11" font-weight="700">${val}</text>
          <text x="${x + barW / 2}" y="${height - 14}" text-anchor="middle" fill="#${theme.subtitle}" font-size="10">${escapeHtml(label.length > 11 ? `${label.slice(0, 10)}…` : label)}</text>
        `;
      })
      .join('');
  }

  return `
    <div class="panel">
      <div style="display:flex; justify-content:space-between; align-items:baseline; margin-bottom:10px;">
        <strong style="font-size:13px; color:var(--title);">${escapeHtml(chart.title)}</strong>
        ${chart.unit ? `<span style="font-size:11px; color:var(--subtitle);">${escapeHtml(chart.unit)}</span>` : ''}
      </div>
      <svg viewBox="0 0 ${width} ${height}" style="width:100%; height:auto; overflow:visible;">
        ${gridLines}
        ${seriesSvg}
      </svg>
    </div>
  `;
}

function renderMediaBlock(slide: PresentationSlide, heightPx = 310): string {
  const safeSrc = sanitizeMediaUrl(slide.imageUrl || slide.imageThumbnailUrl || '');
  if (!safeSrc) {
    return `<div class="slide-media" style="height:${heightPx}px; display:flex; align-items:center; justify-content:center; padding:20px; text-align:center; color:var(--subtitle); font-size:13px;">${escapeHtml(slide.title || '')}</div>`;
  }
  return `
    <div class="slide-media" style="height:${heightPx}px;">
      <img src="${escapeHtml(safeSrc)}" alt="${escapeHtml(slide.title || '')}" referrerpolicy="no-referrer" onerror="this.style.display='none'">
    </div>
  `;
}

function renderBulletsList(bullets: string[] = []): string {
  if (!bullets.length) return '';
  return `
    <ul class="bullets">
      ${bullets
        .map(
          (bp) => `
          <li>
            <span class="bullet-dot"></span>
            <span>${formatRichText(bp)}</span>
          </li>
        `
        )
        .join('')}
    </ul>
  `;
}

function renderHighlightBox(slide: PresentationSlide): string {
  if (!slide.highlightFact) return '';
  return `
    <div class="highlight-fact">
      <span>${formatRichText(slide.highlightFact)}</span>
    </div>
  `;
}

function renderSlideBody(slide: PresentationSlide, theme: ThemeConfig, copy: HtmlExportCopy): string {
  const layout = slide.layout || 'hero-split';
  const headerHtml = `
    ${slide.kicker ? `<div class="slide-kicker">${escapeHtml(slide.kicker)}</div>` : ''}
    <h2 class="slide-title">${formatRichText(slide.title || '')}</h2>
    ${slide.subtitle ? `<p class="slide-subtitle">${formatRichText(slide.subtitle)}</p>` : ''}
  `;

  if (layout === 'bento-grid') {
    const cards =
      slide.cards && slide.cards.length > 0
        ? slide.cards
        : (slide.bulletPoints || []).map((bp, idx) => {
            const clean = bp.replace(/\*\*/g, '');
            const colonIdx = clean.indexOf(':');
            return {
              title: colonIdx > 0 && colonIdx < 48 ? clean.slice(0, colonIdx).trim() : `${copy.aspect} 0${idx + 1}`,
              body: colonIdx > 0 && colonIdx < 48 ? clean.slice(colonIdx + 1).trim() : bp,
              metric: undefined,
            };
          });

    return `
      ${headerHtml}
      <div class="slide-content-grid">
        <div style="display:flex; flex-direction:column; gap:14px;">
          <div class="cards-grid">
            ${cards
              .slice(0, 4)
              .map(
                (c) => `
                <div class="panel">
                  <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px; margin-bottom:6px;">
                    <strong style="font-size:14px; color:var(--title);">${formatRichText(c.title)}</strong>
                    ${c.metric ? `<span class="metric-tag">${escapeHtml(c.metric)}</span>` : ''}
                  </div>
                  <div style="font-size:13px; line-height:1.5; color:var(--text); opacity:0.9;">${formatRichText(c.body)}</div>
                </div>
              `
              )
              .join('')}
          </div>
          ${renderHighlightBox(slide)}
        </div>
        ${renderMediaBlock(slide, 320)}
      </div>
    `;
  }

  if (layout === 'stat-highlight' || layout === 'metric-cards') {
    return `
      ${headerHtml}
      <div class="slide-content-grid">
        <div style="display:flex; flex-direction:column; gap:14px;">
          <div class="panel" style="border-color: rgba(var(--accent-rgb), 0.35);">
            <div style="font-size:12px; font-weight:700; color:var(--accent); margin-bottom:6px;">
              ${escapeHtml(slide.statLabel || copy.keyMetric)}
            </div>
            ${slide.statValue ? `<div class="stat-hero">${escapeHtml(slide.statValue)}</div>` : ''}
            <div style="font-size:14px; font-weight:600; color:var(--text);">
              ${formatRichText(slide.statContext || slide.highlightFact || '')}
            </div>
          </div>
          <div class="cards-grid">
            ${(slide.bulletPoints || [])
              .slice(0, 4)
              .map(
                (bp, idx) => `
                <div class="panel">
                  <div class="metric-tag" style="margin-bottom:4px;">0${idx + 1}</div>
                  <div style="font-size:13px; line-height:1.5;">${formatRichText(bp)}</div>
                </div>
              `
              )
              .join('')}
          </div>
        </div>
        ${renderMediaBlock(slide, 320)}
      </div>
    `;
  }

  if (layout === 'timeline-roadmap' || layout === 'chronicle-step') {
    const steps =
      slide.timelineSteps && slide.timelineSteps.length > 0
        ? slide.timelineSteps
        : (slide.bulletPoints || []).slice(0, 4).map((bp, idx) => ({
            period: `${copy.stagePrefix} 0${idx + 1}`,
            title: `${copy.stepPrefix} ${idx + 1}`,
            detail: bp,
          }));

    return `
      ${headerHtml}
      <div class="timeline-grid">
        ${steps
          .slice(0, 4)
          .map(
            (st) => `
            <div class="panel">
              <div class="metric-tag" style="margin-bottom:6px;">${escapeHtml(st.period)}</div>
              <div style="font-size:14px; font-weight:700; color:var(--title); margin-bottom:4px;">${formatRichText(st.title)}</div>
              <div style="font-size:13px; line-height:1.5; opacity:0.9;">${formatRichText(st.detail)}</div>
            </div>
          `
          )
          .join('')}
      </div>
      <div style="margin-top:16px; display:grid; grid-template-columns:${slide.highlightFact ? '1.3fr 0.7fr' : '1fr'}; gap:16px; align-items:center;">
        ${renderHighlightBox(slide)}
        ${renderMediaBlock(slide, 180)}
      </div>
    `;
  }

  if (layout === 'comparison-table') {
    const leftTitle = slide.comparison?.leftTitle || copy.beforeApproach;
    const leftItems = slide.comparison?.leftItems || slide.bulletPoints?.slice(0, 2) || [];
    const rightTitle = slide.comparison?.rightTitle || copy.afterApproach;
    const rightItems = slide.comparison?.rightItems || slide.bulletPoints?.slice(1, 3) || [];

    return `
      ${headerHtml}
      <div class="slide-content-grid">
        <div class="cards-grid">
          <div class="panel">
            <div style="font-size:14px; font-weight:700; color:var(--title); padding-bottom:8px; margin-bottom:10px; border-bottom:1px solid var(--border);">${escapeHtml(leftTitle)}</div>
            ${renderBulletsList(leftItems)}
          </div>
          <div class="panel" style="border-color: var(--accent);">
            <div style="font-size:14px; font-weight:700; color:var(--accent); padding-bottom:8px; margin-bottom:10px; border-bottom:1px solid var(--border);">${escapeHtml(rightTitle)}</div>
            ${renderBulletsList(rightItems)}
          </div>
        </div>
        <div style="display:flex; flex-direction:column; gap:12px;">
          ${renderMediaBlock(slide, 220)}
          ${renderHighlightBox(slide)}
        </div>
      </div>
    `;
  }

  if (layout === 'data-chart' && slide.chartData?.items?.length) {
    return `
      ${headerHtml}
      <div class="slide-content-grid">
        <div style="display:flex; flex-direction:column; gap:14px;">
          ${renderChartSvg(slide, theme)}
          ${renderHighlightBox(slide)}
        </div>
        <div style="display:flex; flex-direction:column; gap:14px;">
          <div class="panel">
            <div style="font-size:12px; font-weight:700; color:var(--accent); margin-bottom:8px;">${escapeHtml(copy.whatDataShows)}</div>
            ${renderBulletsList(slide.bulletPoints || [])}
          </div>
          ${renderMediaBlock(slide, 170)}
        </div>
      </div>
    `;
  }

  if (layout === 'key-concept') {
    return `
      ${headerHtml}
      <div class="slide-content-grid">
        <div style="display:flex; flex-direction:column; gap:14px;">
          ${slide.formula ? `<div class="panel" style="text-align:center; font-size:18px; color:var(--title);">$$${escapeHtml(slide.formula.replace(/^\$\$|\$\$$/g, '').trim())}$$</div>` : ''}
          ${
            slide.quote?.text
              ? `<blockquote class="panel" style="border-color:var(--accent);">
                  <div style="font-size:15px; font-style:italic; font-weight:600; color:var(--title); line-height:1.5;">«${formatRichText(slide.quote.text)}»</div>
                  <div style="font-size:12px; color:var(--subtitle); margin-top:6px;">— ${escapeHtml(slide.quote.author)}</div>
                </blockquote>`
              : ''
          }
          ${renderBulletsList(slide.bulletPoints || [])}
          ${renderHighlightBox(slide)}
        </div>
        ${renderMediaBlock(slide, 300)}
      </div>
    `;
  }

  // hero-split default
  return `
    <div class="slide-content-grid">
      <div>
        ${headerHtml}
        ${slide.formula ? `<div class="panel" style="text-align:center; margin-bottom:14px;">$$${escapeHtml(slide.formula.replace(/^\$\$|\$\$$/g, '').trim())}$$</div>` : ''}
        ${renderBulletsList(slide.bulletPoints || [])}
        ${renderHighlightBox(slide)}
      </div>
      ${renderMediaBlock(slide, 320)}
    </div>
  `;
}

export function generatePresentonHtmlBundle(
  presentation: GeneratedPresentation,
  theme: ThemeConfig,
  lang: Language = 'ru'
): string {
  const copy = HTML_EXPORT_COPY[lang] || HTML_EXPORT_COPY.ru;
  const isDark = theme.isDark;
  const slides = presentation.slides || [];
  const title = presentation.title || copy.presentation;
  const topic = presentation.topic || '';
  const fontConfig = getFontConfig(presentation.fontFamily);
  const slidesJson = JSON.stringify(slides)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');

  return `<!DOCTYPE html>
<html lang="${copy.htmlLang}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(title)} — ${escapeHtml(copy.presentation)}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,600;0,700;1,600&family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@500;700&family=Manrope:wght@400;500;600;700;800&family=Montserrat:wght@600;700;800;900&family=Oswald:wght@500;600;700&family=Playfair+Display:wght@600;700;800&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.8/dist/katex.min.css">
  <script defer src="https://cdn.jsdelivr.net/npm/katex@0.16.8/dist/katex.min.js"></script>
  <script defer src="https://cdn.jsdelivr.net/npm/katex@0.16.8/dist/contrib/auto-render.min.js" onload="renderMathInBody()"></script>
  <style>
    :root {
      --bg: #${sanitizeHexColor(theme.bg, isDark ? '0f172a' : 'ffffff')};
      --text: #${sanitizeHexColor(theme.text, isDark ? 'e2e8f0' : '1e293b')};
      --title: #${sanitizeHexColor(theme.title, isDark ? 'f8fafc' : '0f172a')};
      --subtitle: #${sanitizeHexColor(theme.subtitle, isDark ? '94a3b8' : '64748b')};
      --accent: #${sanitizeHexColor(theme.accent, '6366f1')};
      --card-bg: ${isDark ? 'rgba(255, 255, 255, 0.04)' : 'rgba(0, 0, 0, 0.025)'};
      --border: ${isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.08)'};
      --title-font: ${fontConfig.titleFont};
      --body-font: ${fontConfig.bodyFont};
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background-color: var(--bg);
      color: var(--text);
      font-family: var(--body-font);
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      overflow-x: hidden;
    }
    #progress-container {
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 3px;
      background: ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)'};
      z-index: 100;
    }
    #progress-bar {
      height: 100%;
      background: var(--accent);
      width: 0%;
      transition: width 0.3s ease;
    }
    header {
      padding: 14px 24px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-bottom: 1px solid var(--border);
      font-size: 13px;
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 10px;
      font-weight: 700;
      color: var(--title);
    }
    .meta-sep { color: var(--subtitle); opacity: 0.6; }
    .controls { display: flex; align-items: center; gap: 8px; }
    button.btn {
      background: var(--card-bg);
      color: var(--text);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 6px 14px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s;
    }
    button.btn:hover {
      background: var(--accent);
      color: ${isDark ? '#020617' : '#ffffff'};
      border-color: transparent;
    }
    main {
      flex: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 28px 20px;
    }
    .slide-card {
      max-width: 1120px;
      width: 100%;
      background: var(--bg);
      border: 1px solid var(--border);
      border-radius: 26px;
      padding: 40px;
      box-shadow: 0 20px 50px rgba(0,0,0,0.28);
      display: none;
      animation: fadeIn 0.35s ease forwards;
    }
    .slide-card.active { display: block; }
    @keyframes fadeIn {
      from { opacity: 0; transform: translateY(6px); }
      to { opacity: 1; transform: translateY(0); }
    }
    .slide-meta {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 22px;
      padding-bottom: 12px;
      border-bottom: 1px solid var(--border);
      font-size: 12px;
      color: var(--subtitle);
      font-variant-numeric: tabular-nums;
    }
    .slide-number {
      background: var(--accent);
      color: ${isDark ? '#020617' : '#ffffff'};
      width: 26px;
      height: 26px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      border-radius: 8px;
      font-weight: 800;
      font-size: 12px;
      margin-right: 10px;
    }
    .slide-kicker {
      font-size: 12px;
      font-weight: 700;
      color: var(--accent);
      margin-bottom: 6px;
    }
    h2.slide-title {
      font-family: var(--title-font);
      font-size: 30px;
      font-weight: 800;
      color: var(--title);
      line-height: 1.2;
      margin-bottom: 8px;
      text-wrap: balance;
    }
    p.slide-subtitle {
      font-size: 15px;
      color: var(--subtitle);
      margin-bottom: 18px;
      line-height: 1.5;
    }
    .slide-content-grid {
      display: grid;
      grid-template-columns: 1.35fr 0.85fr;
      gap: 28px;
      align-items: stretch;
    }
    .cards-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 12px;
    }
    .timeline-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
      gap: 12px;
    }
    .panel {
      background: var(--card-bg);
      border: 1px solid var(--border);
      border-radius: 16px;
      padding: 16px;
    }
    .stat-hero {
      font-family: var(--title-font);
      font-size: 46px;
      font-weight: 900;
      color: var(--title);
      line-height: 1.05;
      font-variant-numeric: tabular-nums;
      margin-bottom: 6px;
    }
    .metric-tag {
      font-family: 'JetBrains Mono', monospace;
      font-size: 11px;
      font-weight: 700;
      color: var(--accent);
      font-variant-numeric: tabular-nums;
    }
    ul.bullets {
      list-style: none;
      display: flex;
      flex-direction: column;
      gap: 11px;
      margin-bottom: 14px;
    }
    ul.bullets li {
      font-size: 14px;
      line-height: 1.55;
      display: flex;
      align-items: flex-start;
      gap: 10px;
    }
    .bullet-dot {
      width: 7px;
      height: 7px;
      background: var(--accent);
      border-radius: 50%;
      margin-top: 7px;
      flex-shrink: 0;
    }
    .highlight-fact {
      background: var(--card-bg);
      border: 1px solid var(--border);
      padding: 13px 16px;
      border-radius: 14px;
      font-size: 13px;
      font-weight: 600;
      color: var(--title);
      line-height: 1.45;
    }
    .slide-media {
      position: relative;
      border-radius: 18px;
      overflow: hidden;
      border: 1px solid var(--border);
      background: linear-gradient(135deg, var(--bg), var(--card-bg));
    }
    .slide-media img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    @media (max-width: 860px) {
      .slide-content-grid, .cards-grid { grid-template-columns: 1fr; }
      .slide-card { padding: 24px; }
      h2.slide-title { font-size: 24px; }
    }
    #notes-drawer {
      position: fixed;
      bottom: 70px;
      left: 50%;
      transform: translateX(-50%);
      width: 90%;
      max-width: 900px;
      background: ${isDark ? '#0f172a' : '#ffffff'};
      border: 1px solid var(--border);
      border-radius: 18px;
      padding: 18px 24px;
      box-shadow: 0 10px 30px rgba(0,0,0,0.4);
      display: none;
      z-index: 90;
      font-size: 13px;
      line-height: 1.5;
      color: var(--text);
    }
    #notes-drawer.open { display: block; }
    footer.viewer-footer {
      padding: 14px 24px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-top: 1px solid var(--border);
    }
    .hotkey-hint { font-size: 11px; color: var(--subtitle); }
    kbd {
      background: var(--card-bg);
      padding: 2px 6px;
      border-radius: 4px;
      font-family: monospace;
      font-size: 10px;
      border: 1px solid var(--border);
    }
    .btn.active { background: var(--accent); color: #ffffff; border-color: var(--accent); }
    #timer-badge { font-family: monospace; font-variant-numeric: tabular-nums; font-size: 12px; font-weight: 700; padding: 6px 10px; border: 1px solid var(--border); border-radius: 10px; background: var(--card-bg); cursor: pointer; color: var(--text); }
    #grid-overlay { position: fixed; inset: 0; background: rgba(2,6,23,0.82); z-index: 120; display: none; align-items: center; justify-content: center; padding: 24px; }
    #grid-overlay.open { display: flex; }
    #grid-panel { width: 100%; max-width: 980px; max-height: 85vh; overflow-y: auto; background: ${isDark ? '#0f172a' : '#ffffff'}; border: 1px solid var(--border); border-radius: 18px; padding: 20px; }
    #grid-items { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 12px; margin-top: 14px; }
    .grid-item { text-align: left; padding: 14px; border-radius: 12px; border: 1px solid var(--border); background: var(--card-bg); color: var(--text); cursor: pointer; }
    .grid-item.active { border-color: var(--accent); box-shadow: 0 0 0 1px var(--accent); }
    #blackout { position: fixed; inset: 0; background: #000; color: rgba(255,255,255,0.6); z-index: 150; display: none; align-items: center; justify-content: center; font-family: monospace; font-size: 13px; cursor: pointer; }
    #blackout.open { display: flex; }
    #laser-dot { position: fixed; width: 14px; height: 14px; border-radius: 50%; background: #f43f5e; box-shadow: 0 0 14px 5px rgba(244,63,94,0.8); border: 1px solid #fff; pointer-events: none; transform: translate(-50%, -50%); z-index: 140; display: none; }
    body.laser-active { cursor: none; }
    body.laser-active #laser-dot { display: block; }
  </style>
</head>
<body>
  <div id="progress-container"><div id="progress-bar"></div></div>
  <div id="laser-dot"></div>
  <div id="blackout" onclick="toggleBlackout()">${escapeHtml(copy.blackoutHint)}</div>

  <header>
    <div class="brand">
      <span>${escapeHtml(title)}</span>
      <span class="meta-sep">·</span>
      <span style="font-weight:500; color:var(--subtitle);">${escapeHtml(presentation.templateName || theme.name)}</span>
    </div>
    <div class="controls">
      <button id="timer-badge" onclick="toggleTimer()">00:00</button>
      <button class="btn" id="auto-btn" onclick="toggleAuto()">${escapeHtml(copy.autoBtn)}</button>
      <button class="btn" id="laser-btn" onclick="toggleLaser()">${escapeHtml(copy.laserBtn)}</button>
      <button class="btn" onclick="toggleGrid()">${escapeHtml(copy.gridBtn)}</button>
      <button class="btn" onclick="toggleNotes()" title="${escapeHtml(copy.notesTitleAttr)}">${escapeHtml(copy.notesBtn)}</button>
      <button class="btn" onclick="toggleFullscreen()" title="${escapeHtml(copy.screenTitleAttr)}">${escapeHtml(copy.screenBtn)}</button>
    </div>
  </header>

  <main id="slide-stage">
    ${slides
      .map(
        (s, idx) => `
      <div class="slide-card ${idx === 0 ? 'active' : ''}" id="slide-${idx}">
        <div class="slide-meta">
          <div style="display:flex; align-items:center;">
            <span class="slide-number">${idx + 1}</span>
            <span>${escapeHtml(copy.slideOf(idx + 1, slides.length))}</span>
          </div>
          <div>${escapeHtml(topic)}</div>
        </div>
        ${renderSlideBody(s, theme, copy)}
      </div>
    `
      )
      .join('')}
  </main>

  <div id="grid-overlay" onclick="if(event.target===this) toggleGrid()">
    <div id="grid-panel">
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <strong style="color:var(--title); font-size:15px;">${escapeHtml(copy.gridTitle)} (${slides.length})</strong>
        <button class="btn" onclick="toggleGrid()">${escapeHtml(copy.close)}</button>
      </div>
      <div id="grid-items">
        ${slides
          .map(
            (s, idx) => `
          <button class="grid-item" onclick="goToSlide(${idx})">
            <div style="font-family:monospace; font-size:11px; color:var(--subtitle); margin-bottom:4px;">#${idx + 1}</div>
            <div style="font-weight:700; font-size:13px;">${escapeHtml(s.title || `${copy.presentation} ${idx + 1}`)}</div>
          </button>`
          )
          .join('')}
      </div>
    </div>
  </div>

  <div id="notes-drawer">
    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
      <strong style="color:var(--title)">${escapeHtml(copy.speakerNotes)}</strong>
      <button onclick="toggleNotes()" style="background:none; border:none; color:var(--subtitle); cursor:pointer">${escapeHtml(copy.close)}</button>
    </div>
    <div id="notes-text"></div>
  </div>

  <footer class="viewer-footer">
    <div class="hotkey-hint">
      ${escapeHtml(copy.navLabel)} <kbd>←</kbd> <kbd>→</kbd> <kbd>${escapeHtml(copy.spaceKey)}</kbd> · ${escapeHtml(copy.screenLabel)} <kbd>F</kbd> · ${escapeHtml(copy.notesLabel)} <kbd>N</kbd> · ${escapeHtml(copy.shortcutsHint)}
    </div>
    <div class="controls">
      <button class="btn" onclick="prevSlide()">${escapeHtml(copy.prevBtn)}</button>
      <span id="counter" style="font-weight:700; font-size:13px; padding:0 8px; font-variant-numeric:tabular-nums;">1 / ${slides.length}</span>
      <button class="btn" onclick="nextSlide()">${escapeHtml(copy.nextBtn)}</button>
    </div>
  </footer>

  <script>
    const slides = ${slidesJson};
    const noNotesFallback = ${JSON.stringify(copy.noNotesFallback)};
    let currentIndex = 0;
    const total = slides.length;
    let timerRunning = false;
    let timerSec = 0;
    let timerInterval = null;
    let autoInterval = null;
    let laserOn = false;

    function updateView() {
      document.querySelectorAll('.slide-card').forEach((el, i) => {
        el.classList.toggle('active', i === currentIndex);
      });
      document.querySelectorAll('.grid-item').forEach((el, i) => {
        el.classList.toggle('active', i === currentIndex);
      });
      document.getElementById('counter').innerText = (currentIndex + 1) + ' / ' + total;
      document.getElementById('progress-bar').style.width = (((currentIndex + 1) / Math.max(total, 1)) * 100) + '%';
      const notes = slides[currentIndex]?.speakerNotes || noNotesFallback;
      document.getElementById('notes-text').innerText = notes;
      renderMathInBody();
    }

    function goToSlide(idx) {
      currentIndex = Math.max(0, Math.min(total - 1, idx));
      document.getElementById('grid-overlay').classList.remove('open');
      updateView();
    }

    function prevSlide() {
      if (currentIndex > 0) {
        currentIndex--;
        updateView();
      }
    }

    function nextSlide() {
      if (currentIndex < total - 1) {
        currentIndex++;
        updateView();
      }
    }

    function toggleNotes() {
      document.getElementById('notes-drawer').classList.toggle('open');
    }

    function toggleGrid() {
      document.getElementById('grid-overlay').classList.toggle('open');
    }

    function toggleBlackout() {
      document.getElementById('blackout').classList.toggle('open');
    }

    function toggleLaser() {
      laserOn = !laserOn;
      document.body.classList.toggle('laser-active', laserOn);
      document.getElementById('laser-btn').classList.toggle('active', laserOn);
    }

    function toggleTimer() {
      timerRunning = !timerRunning;
      if (timerRunning && !timerInterval) {
        timerInterval = setInterval(() => {
          timerSec++;
          const m = String(Math.floor(timerSec / 60)).padStart(2, '0');
          const s = String(timerSec % 60).padStart(2, '0');
          document.getElementById('timer-badge').innerText = m + ':' + s;
        }, 1000);
      } else if (!timerRunning && timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
      }
    }

    function toggleAuto() {
      const btn = document.getElementById('auto-btn');
      if (autoInterval) {
        clearInterval(autoInterval);
        autoInterval = null;
        btn.classList.remove('active');
      } else {
        autoInterval = setInterval(() => {
          currentIndex = currentIndex + 1 >= total ? 0 : currentIndex + 1;
          updateView();
        }, 8000);
        btn.classList.add('active');
      }
    }

    function toggleFullscreen() {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(() => {});
      } else {
        document.exitFullscreen().catch(() => {});
      }
    }

    window.addEventListener('mousemove', (e) => {
      if (!laserOn) return;
      const dot = document.getElementById('laser-dot');
      dot.style.left = e.clientX + 'px';
      dot.style.top = e.clientY + 'px';
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') {
        e.preventDefault();
        nextSlide();
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        prevSlide();
      } else if (e.key === 'Escape') {
        document.getElementById('grid-overlay').classList.remove('open');
        document.getElementById('blackout').classList.remove('open');
      } else if (typeof e.key === 'string') {
        const k = e.key.toLowerCase();
        if (k === 'f') toggleFullscreen();
        else if (k === 'n') toggleNotes();
        else if (k === 'g') toggleGrid();
        else if (k === 't') toggleTimer();
        else if (k === 'a') toggleAuto();
        else if (k === 'l') toggleLaser();
        else if (k === 'b') toggleBlackout();
      }
    });

    let touchStartX = 0;
    window.addEventListener('touchstart', (e) => { touchStartX = e.changedTouches[0].screenX; }, false);
    window.addEventListener('touchend', (e) => {
      const touchEndX = e.changedTouches[0].screenX;
      if (touchEndX < touchStartX - 50) nextSlide();
      if (touchEndX > touchStartX + 50) prevSlide();
    }, false);

    function renderMathInBody() {
      if (window.renderMathInElement) {
        window.renderMathInElement(document.body, {
          delimiters: [
            {left: '$$', right: '$$', display: true},
            {left: '$', right: '$', display: false},
            {left: '\\\\(', right: '\\\\)', display: false},
            {left: '\\\\[', right: '\\\\]', display: true}
          ],
          throwOnError: false
        });
      }
    }

    updateView();
  </script>
</body>
</html>`;
}
