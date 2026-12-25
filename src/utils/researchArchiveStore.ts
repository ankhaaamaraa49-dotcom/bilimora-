/**
 * Bilimora Persistent Research Archive & Intelligence Report Exporter.
 *
 * Stores every student hypothesis, formula, proof audit, and presentation
 * submission locally so scientific work evolves over time (Master Vision §6, §12).
 * Never fabricates IQ scores, achievements, or synthetic baselines.
 */

import type { GeniusForgeState } from '../math/geniusEngine.ts';
import {
  GENIUS_SKILLS_META,
  GENIUS_SKILL_ORDER,
  computeCalibrationMetrics,
} from '../math/geniusEngine.ts';
import type { HypothesisEvaluationReport, PresentationSlideDraft } from '../math/hypothesisLab.ts';

export interface ArchivedHypothesisEntry {
  id: string;
  createdAt: string;
  missionId: string;
  missionTitle: string;
  hypothesisText: string;
  formulaText: string;
  proofText: string;
  falsificationText: string;
  presentationTitle: string;
  slidesFilled: number;
  passed: boolean;
  score: number;
  brokenProofLines: number;
  reproChecksum: string;
  confidencePct: number;
  brierTerm: number;
  gates: Array<{ id: string; label: string; passed: boolean }>;
}

const ARCHIVE_KEY = 'bilimora_research_archive_v1';
const MAX_ENTRIES = 60;

export function loadResearchArchive(): ArchivedHypothesisEntry[] {
  try {
    const raw = localStorage.getItem(ARCHIVE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, MAX_ENTRIES) : [];
  } catch {
    return [];
  }
}

export function saveResearchArchive(entries: ArchivedHypothesisEntry[]): void {
  try {
    localStorage.setItem(ARCHIVE_KEY, JSON.stringify(entries.slice(0, MAX_ENTRIES)));
  } catch {
    // ignore storage quota errors
  }
}

export function appendArchivedHypothesis(
  entries: ArchivedHypothesisEntry[],
  input: {
    missionId: string;
    missionTitle: string;
    hypothesisText: string;
    formulaText: string;
    proofText: string;
    falsificationText: string;
    presentationTitle: string;
    slides: PresentationSlideDraft[];
    report: HypothesisEvaluationReport;
    confidencePct: number;
    brierTerm: number;
    lang: 'ru' | 'mn' | 'en';
    nowIso?: string;
  }
): ArchivedHypothesisEntry[] {
  const slidesFilled = input.slides.filter(
    (s) => s.title.trim().length >= 3 && s.bullets.trim().length >= 8
  ).length;
  const entry: ArchivedHypothesisEntry = {
    id: `res_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    createdAt: input.nowIso ?? new Date().toISOString(),
    missionId: input.missionId,
    missionTitle: input.missionTitle,
    hypothesisText: input.hypothesisText.trim().slice(0, 800),
    formulaText: input.formulaText.trim().slice(0, 240),
    proofText: input.proofText.trim().slice(0, 1600),
    falsificationText: input.falsificationText.trim().slice(0, 600),
    presentationTitle: input.presentationTitle.trim().slice(0, 200),
    slidesFilled,
    passed: input.report.passed,
    score: input.report.score,
    brokenProofLines: input.report.brokenProofLines,
    reproChecksum: input.report.reproChecksum,
    confidencePct: input.confidencePct,
    brierTerm: input.brierTerm,
    gates: input.report.criteria.map((c) => ({
      id: c.id,
      label: c.label[input.lang],
      passed: c.passed,
    })),
  };
  return [entry, ...entries].slice(0, MAX_ENTRIES);
}

export function removeArchivedHypothesis(
  entries: ArchivedHypothesisEntry[],
  id: string
): ArchivedHypothesisEntry[] {
  return entries.filter((e) => e.id !== id);
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Generates an honest, print-to-PDF-ready HTML Intelligence & Research Report
 * from real BKT state, Brier calibration metrics, and saved hypothesis records.
 */
export function buildIntelligenceReportHtml(options: {
  geniusState: GeniusForgeState;
  archive: ArchivedHypothesisEntry[];
  lang: 'ru' | 'mn' | 'en';
  generatedAtIso?: string;
}): string {
  const { geniusState, archive, lang } = options;
  const generatedAt = options.generatedAtIso ?? new Date().toISOString();
  const cal = computeCalibrationMetrics(geniusState.attempts);
  const passedResearch = archive.filter((a) => a.passed).length;

  const title =
    lang === 'mn'
      ? 'Bilimora — Оюуны хөгжил ба судалгааны тайлан'
      : lang === 'en'
      ? 'Bilimora — Intelligence & Research Report'
      : 'Bilimora — Отчёт о мышлении и исследованиях';

  const skillRows = GENIUS_SKILL_ORDER.map((id) => {
    const s = geniusState.skills[id];
    const meta = GENIUS_SKILLS_META[id];
    const pct = Math.round(s.pL * 100);
    return `<tr>
      <td>${escapeHtml(meta.title[lang])}</td>
      <td style="text-align:right;font-family:ui-monospace,monospace">${pct}%</td>
      <td style="text-align:right;font-family:ui-monospace,monospace">${s.correct} / ${s.attempts}</td>
      <td><div style="height:8px;background:#e2e8f0;border-radius:4px;overflow:hidden"><div style="width:${pct}%;height:100%;background:#4f46e5"></div></div></td>
    </tr>`;
  }).join('\n');

  const archiveRows =
    archive.length === 0
      ? `<p style="color:#64748b;font-size:13px">${
          lang === 'mn'
            ? 'Хадгалсан судалгаа одоогоор алга.'
            : lang === 'en'
            ? 'No saved hypothesis submissions yet.'
            : 'Сохранённых гипотез и доказательств пока нет.'
        }</p>`
      : archive
          .map(
            (e) => `<article class="entry">
        <div class="entry-head">
          <strong>${escapeHtml(e.missionTitle)}</strong>
          <span class="badge ${e.passed ? 'ok' : 'warn'}">${e.passed ? 'VERIFIED' : 'REVISION'} · ${e.score}/100 · ${escapeHtml(e.reproChecksum)}</span>
        </div>
        <div class="meta">${escapeHtml(e.createdAt.slice(0, 19).replace('T', ' '))} UTC · Confidence: ${e.confidencePct}% · Brier: ${e.brierTerm.toFixed(3)} · Slides: ${e.slidesFilled}/5</div>
        <p><strong>Hypothesis:</strong> ${escapeHtml(e.hypothesisText || '—')}</p>
        <p><strong>Formula:</strong> <code>${escapeHtml(e.formulaText || '—')}</code></p>
        <p><strong>Falsification:</strong> ${escapeHtml(e.falsificationText || '—')}</p>
      </article>`
          )
          .join('\n');

  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${escapeHtml(title)}</title>
<style>
  body{margin:0;padding:32px;font-family:system-ui,-apple-system,sans-serif;background:#f8fafc;color:#0f172a;line-height:1.5}
  .wrap{max-width:920px;margin:0 auto;background:#fff;border:1px solid #cbd5e1;border-radius:16px;padding:36px}
  h1{margin:0 0 6px;font-size:24px}
  .sub{color:#64748b;font-size:12px;font-family:ui-monospace,monospace;margin-bottom:24px}
  .kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:28px}
  .kpi{border:1px solid #e2e8f0;border-radius:12px;padding:14px;background:#f8fafc}
  .kpi .lbl{font-size:10px;text-transform:uppercase;color:#64748b;font-family:ui-monospace,monospace}
  .kpi .val{font-size:22px;font-weight:700;margin-top:4px;font-variant-numeric:tabular-nums}
  h2{font-size:16px;margin:24px 0 10px;padding-bottom:6px;border-bottom:1px solid #e2e8f0}
  table{width:100%;border-collapse:collapse;font-size:13px}
  th,td{padding:8px 10px;border-bottom:1px solid #e2e8f0;text-align:left}
  .entry{border:1px solid #e2e8f0;border-radius:10px;padding:14px;margin-bottom:10px;background:#f8fafc}
  .entry-head{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap}
  .badge{font-family:ui-monospace,monospace;font-size:11px;padding:2px 8px;border-radius:6px}
  .badge.ok{background:#dcfce7;color:#166534}
  .badge.warn{background:#ffe4e6;color:#9f1239}
  .meta{font-family:ui-monospace,monospace;font-size:11px;color:#64748b;margin:4px 0 8px}
  code{font-family:ui-monospace,monospace;background:#e2e8f0;padding:1px 6px;border-radius:4px}
  footer{margin-top:28px;font-size:11px;color:#64748b;border-top:1px solid #e2e8f0;padding-top:12px}
  @media print{body{background:#fff;padding:0}.wrap{border:0;padding:12px}}
</style>
</head>
<body>
<div class="wrap">
  <h1>${escapeHtml(title)}</h1>
  <div class="sub">HUMAN FIRST · AI SECOND · Generated ${escapeHtml(generatedAt)} · Zero fabricated IQ scores</div>
  <div class="kpis">
    <div class="kpi"><div class="lbl">Verified Attempts</div><div class="val">${geniusState.attempts.length}</div></div>
    <div class="kpi"><div class="lbl">Brier Score</div><div class="val">${cal.brierScore !== null ? cal.brierScore.toFixed(3) : '—'}</div></div>
    <div class="kpi"><div class="lbl">Calibration Gap</div><div class="val">${cal.calibrationGap !== null ? `${cal.calibrationGap >= 0 ? '+' : ''}${Math.round(cal.calibrationGap * 100)}%` : '—'}</div></div>
    <div class="kpi"><div class="lbl">Verified Research</div><div class="val">${passedResearch} / ${archive.length}</div></div>
  </div>
  <h2>BKT Cognitive Mastery Profile</h2>
  <table>
    <thead><tr><th>Skill</th><th style="text-align:right">P(mastered)</th><th style="text-align:right">Correct / Total</th><th style="width:32%">Progress</th></tr></thead>
    <tbody>${skillRows}</tbody>
  </table>
  <h2>Saved Hypothesis & Proof Archive</h2>
  ${archiveRows}
  <footer>All metrics are derived exclusively from deterministic CAS/SI verification checks, Bayesian Knowledge Tracing updates, and stated pre-check confidence ratings. Print this page to save as PDF.</footer>
</div>
</body>
</html>`;
}

export function downloadIntelligenceReportHtml(options: {
  geniusState: GeniusForgeState;
  archive: ArchivedHypothesisEntry[];
  lang: 'ru' | 'mn' | 'en';
}): void {
  const html = buildIntelligenceReportHtml(options);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `bilimora-intelligence-report-${new Date().toISOString().slice(0, 10)}.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
