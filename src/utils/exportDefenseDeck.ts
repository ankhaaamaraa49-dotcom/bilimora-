import type { PresentationSlideDraft } from '../math/hypothesisLab.ts';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildDefenseDeckHtml(options: {
  title: string;
  subtitle?: string;
  checksum?: string;
  slides: PresentationSlideDraft[];
}): string {
  const { title, subtitle, checksum, slides } = options;
  const slidesHtml = slides
    .map((s, i) => {
      const bulletsHtml = s.bullets
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => `<li>${escapeHtml(line)}</li>`)
        .join('\n');
      return `<section class="slide${i === 0 ? ' active' : ''}" data-index="${i}">
        <div class="meta">SLIDE ${i + 1} / ${slides.length} · ${escapeHtml(s.id.toUpperCase())}</div>
        <h2>${escapeHtml(s.title)}</h2>
        <ul class="body">${bulletsHtml || '<li>—</li>'}</ul>
        ${
          s.speakerNote.trim()
            ? `<aside class="note"><strong>Speaker note:</strong> ${escapeHtml(s.speakerNote)}</aside>`
            : ''
        }
      </section>`;
    })
    .join('\n');

  return `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${escapeHtml(title)} — Bilimora Defense Deck</title>
<style>
  *{box-sizing:border-box}
  body{margin:0;font-family:system-ui,-apple-system,sans-serif;background:#0b0c0e;color:#f4f1ea;min-height:100vh;display:flex;flex-direction:column}
  header{padding:14px 24px;border-bottom:1px solid #262a33;display:flex;justify-content:space-between;align-items:center;font-size:12px;color:#94a3b8;font-family:ui-monospace,monospace}
  main{flex:1;display:flex;align-items:center;justify-content:center;padding:24px}
  .slide{display:none;width:min(100%,960px);aspect-ratio:16/9;background:#121418;border:1px solid #2c3340;border-radius:18px;padding:44px 52px;flex-direction:column;justify-content:space-between}
  .slide.active{display:flex}
  .meta{font-family:ui-monospace,monospace;font-size:12px;letter-spacing:.08em;color:#818cf8;text-transform:uppercase}
  h2{margin:12px 0 18px;font-size:32px;line-height:1.18}
  .body{flex:1;margin:0;padding-left:22px;font-size:20px;line-height:1.55;color:#e2e8f0;overflow:auto;white-space:pre-wrap}
  .note{margin-top:20px;padding:12px 16px;border-radius:10px;background:#0b0c0e;border:1px solid #262a33;font-size:13px;color:#94a3b8}
  footer{padding:14px 24px;border-top:1px solid #262a33;display:flex;justify-content:space-between;align-items:center}
  button{background:#f4f1ea;color:#0b0c0e;border:0;border-radius:10px;padding:8px 16px;font-weight:600;cursor:pointer}
  button:disabled{opacity:.35;cursor:not-allowed}
  @media print{header,footer{display:none}.slide{display:flex!important;page-break-after:always;width:100%;height:auto;border:1px solid #ccc;color:#111;background:#fff}.body,.note{color:#222;background:#f8fafc}}
</style>
</head>
<body>
<header>
  <span>${escapeHtml(title)}${subtitle ? ' · ' + escapeHtml(subtitle) : ''}</span>
  <span>${checksum ? escapeHtml(checksum) : 'BILIMORA DEFENSE'}</span>
</header>
<main>${slidesHtml}</main>
<footer>
  <button id="prev">← Prev</button>
  <span id="counter" style="font-family:ui-monospace,monospace;font-size:13px;color:#94a3b8">1 / ${slides.length}</span>
  <button id="next">Next →</button>
</footer>
<script>
(function(){
  var slides = Array.prototype.slice.call(document.querySelectorAll('.slide'));
  var idx = 0;
  function render(){
    slides.forEach(function(el, i){ el.classList.toggle('active', i === idx); });
    document.getElementById('counter').textContent = (idx + 1) + ' / ' + slides.length;
    document.getElementById('prev').disabled = idx === 0;
    document.getElementById('next').disabled = idx === slides.length - 1;
  }
  document.getElementById('prev').onclick = function(){ if (idx > 0) { idx--; render(); } };
  document.getElementById('next').onclick = function(){ if (idx < slides.length - 1) { idx++; render(); } };
  window.addEventListener('keydown', function(e){
    if (e.key === 'ArrowRight' && idx < slides.length - 1) { idx++; render(); }
    if (e.key === 'ArrowLeft' && idx > 0) { idx--; render(); }
  });
  render();
})();
</script>
</body>
</html>`;
}

export function downloadDefenseDeckHtml(options: {
  title: string;
  subtitle?: string;
  checksum?: string;
  slides: PresentationSlideDraft[];
}): void {
  const html = buildDefenseDeckHtml(options);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const safeSlug =
    options.title
      .toLowerCase()
      .replace(/[^a-z0-9а-яёөү]+/gi, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 48) || 'bilimora-defense';
  const a = document.createElement('a');
  a.href = url;
  a.download = `${safeSlug}.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
