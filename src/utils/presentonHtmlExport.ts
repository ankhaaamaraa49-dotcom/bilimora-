import type { GeneratedPresentation, ThemeConfig } from '../types.ts';

export function generatePresentonHtmlBundle(
  presentation: GeneratedPresentation,
  theme: ThemeConfig
): string {
  const isDark = theme.isDark;
  const slides = presentation.slides || [];
  const title = presentation.title || 'Презентация';
  const topic = presentation.topic || '';

  const slidesJson = JSON.stringify(slides);
  const themeJson = JSON.stringify(theme);

  return `<!DOCTYPE html>
<html lang="ru">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(title)} — Интерактивная презентация (Presenton)</title>
  <!-- KaTeX for crisp LaTeX Math Formula rendering -->
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.8/dist/katex.min.css">
  <script defer src="https://cdn.jsdelivr.net/npm/katex@0.16.8/dist/katex.min.js"></script>
  <script defer src="https://cdn.jsdelivr.net/npm/katex@0.16.8/dist/contrib/auto-render.min.js" onload="renderMathInBody()"></script>
  <style>
    :root {
      --bg: #${theme.bg};
      --text: #${theme.text};
      --title: #${theme.title};
      --subtitle: #${theme.subtitle};
      --accent: #${theme.accent};
      --card-bg: ${isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.03)'};
      --border: ${isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.08)'};
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background-color: var(--bg);
      color: var(--text);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      overflow-x: hidden;
      user-select: none;
    }
    /* Top Progress Bar */
    #progress-container {
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 4px;
      background: rgba(255, 255, 255, 0.1);
      z-index: 100;
    }
    #progress-bar {
      height: 100%;
      background: #${theme.accent};
      width: 0%;
      transition: width 0.3s ease;
    }
    /* Navigation Bar */
    header {
      padding: 16px 24px;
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
    .badge {
      background: ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)'};
      padding: 4px 10px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 600;
      color: var(--subtitle);
      border: 1px solid var(--border);
    }
    .controls {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    button.btn {
      background: ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.05)'};
      color: var(--text);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 6px 14px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s;
    }
    button.btn:hover {
      background: #${theme.accent};
      color: ${isDark ? '#000000' : '#ffffff'};
      border-color: transparent;
    }
    /* Main Slide Stage */
    main {
      flex: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 30px 20px;
      position: relative;
    }
    .slide-card {
      max-width: 1100px;
      width: 100%;
      background: var(--bg);
      border: 1px solid var(--border);
      border-radius: 28px;
      padding: 44px;
      box-shadow: 0 20px 40px rgba(0,0,0,0.3);
      position: relative;
      overflow: hidden;
      display: none;
      animation: fadeIn 0.4s ease forwards;
    }
    .slide-card.active {
      display: block;
    }
    @keyframes fadeIn {
      from { opacity: 0; transform: translateY(8px) scale(0.99); }
      to { opacity: 1; transform: translateY(0) scale(1); }
    }
    .slide-meta {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 24px;
      padding-bottom: 14px;
      border-bottom: 1px solid var(--border);
      font-size: 12px;
      color: var(--subtitle);
    }
    .slide-number {
      background: #${theme.accent};
      color: ${isDark ? '#020617' : '#ffffff'};
      width: 28px;
      height: 28px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      border-radius: 8px;
      font-weight: 900;
      font-size: 13px;
      margin-right: 10px;
    }
    .slide-content-grid {
      display: grid;
      grid-template-columns: 1.2fr 0.8fr;
      gap: 36px;
      align-items: center;
    }
    @media (max-width: 860px) {
      .slide-content-grid { grid-template-columns: 1fr; }
      .slide-card { padding: 24px; }
    }
    h2.slide-title {
      font-size: 32px;
      font-weight: 800;
      color: var(--title);
      line-height: 1.25;
      margin-bottom: 10px;
    }
    p.slide-subtitle {
      font-size: 16px;
      color: var(--subtitle);
      margin-bottom: 24px;
      line-height: 1.5;
    }
    ul.bullets {
      list-style: none;
      display: flex;
      flex-direction: column;
      gap: 14px;
      margin-bottom: 24px;
    }
    ul.bullets li {
      font-size: 15px;
      line-height: 1.6;
      display: flex;
      align-items: flex-start;
      gap: 12px;
    }
    .bullet-dot {
      width: 8px;
      height: 8px;
      background: #${theme.accent};
      border-radius: 50%;
      margin-top: 7px;
      flex-shrink: 0;
    }
    .highlight-fact {
      background: var(--card-bg);
      border: 1px solid var(--border);
      border-left: 4px solid #${theme.accent};
      padding: 14px 18px;
      border-radius: 14px;
      font-size: 14px;
      font-weight: 600;
      color: var(--title);
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .slide-media {
      position: relative;
      border-radius: 20px;
      overflow: hidden;
      border: 1px solid var(--border);
      background: #000;
      height: 340px;
    }
    .slide-media img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    /* Speaker Notes Drawer */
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
      color: var(--text);
    }
    #notes-drawer.open {
      display: block;
    }
    /* Bottom Controls */
    footer {
      padding: 16px 24px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-top: 1px solid var(--border);
    }
    .hotkey-hint {
      font-size: 11px;
      color: var(--subtitle);
    }
    kbd {
      background: ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.06)'};
      padding: 2px 6px;
      border-radius: 4px;
      font-family: monospace;
      font-size: 10px;
      border: 1px solid var(--border);
    }
  </style>
</head>
<body>
  <div id="progress-container"><div id="progress-bar"></div></div>

  <header>
    <div class="brand">
      <span>✨ Presenton Viewer</span>
      <span class="badge">${escapeHtml(presentation.templateName || theme.name)}</span>
      <span class="badge" style="display:none;" id="fullscreen-badge">⛶ Fullscreen</span>
    </div>
    <div class="controls">
      <button class="btn" onclick="toggleNotes()" title="Заметки спикера (клавиша N)">📝 Заметки [N]</button>
      <button class="btn" onclick="toggleFullscreen()" title="Полноэкранный режим (клавиша F)">⛶ [F]</button>
    </div>
  </header>

  <main id="slide-stage">
    ${slides.map((s, idx) => `
      <div class="slide-card ${idx === 0 ? 'active' : ''}" id="slide-${idx}">
        <div class="slide-meta">
          <div style="display: flex; align-items: center;">
            <span class="slide-number">${idx + 1}</span>
            <span>Слайд ${idx + 1} из ${slides.length}</span>
          </div>
          <div>${escapeHtml(topic)}</div>
        </div>

        <div class="slide-content-grid">
          <div>
            <h2 class="slide-title">${escapeHtml(s.title || '')}</h2>
            ${s.subtitle ? `<p class="slide-subtitle">${escapeHtml(s.subtitle)}</p>` : ''}

            <ul class="bullets">
              ${(s.bulletPoints || []).map(bp => `
                <li>
                  <span class="bullet-dot"></span>
                  <span>${escapeHtml(bp)}</span>
                </li>
              `).join('')}
            </ul>

            ${s.highlightFact ? `
              <div class="highlight-fact">
                <span>💡</span>
                <span>${escapeHtml(s.highlightFact)}</span>
              </div>
            ` : ''}
          </div>

          <div class="slide-media">
            <img src="${s.imageUrl || 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1200&q=80'}" 
                 alt="${escapeHtml(s.title || '')}"
                 onerror="this.src='https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1200&q=80'">
          </div>
        </div>
      </div>
    `).join('')}
  </main>

  <div id="notes-drawer">
    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
      <strong style="color:var(--title)">🗣️ Заметки спикера:</strong>
      <button onclick="toggleNotes()" style="background:none; border:none; color:var(--subtitle); cursor:pointer">✕ Закрыть</button>
    </div>
    <div id="notes-text"></div>
  </div>

  <footer>
    <div class="hotkey-hint">
      Навигация: <kbd>←</kbd> <kbd>→</kbd> <kbd>Пробел</kbd> | На весь экран: <kbd>F</kbd> | Заметки: <kbd>N</kbd>
    </div>
    <div class="controls">
      <button class="btn" onclick="prevSlide()">◀ Назад</button>
      <span id="counter" style="font-weight:700; font-size:13px; padding:0 8px;">1 / ${slides.length}</span>
      <button class="btn" onclick="nextSlide()">Вперёд ▶</button>
    </div>
  </footer>

  <script>
    const slides = ${slidesJson};
    let currentIndex = 0;
    const total = slides.length;

    function updateView() {
      document.querySelectorAll('.slide-card').forEach((el, i) => {
        el.classList.toggle('active', i === currentIndex);
      });
      document.getElementById('counter').innerText = (currentIndex + 1) + ' / ' + total;
      document.getElementById('progress-bar').style.width = (((currentIndex + 1) / total) * 100) + '%';
      
      const notes = slides[currentIndex]?.speakerNotes || 'Для этого слайда нет дополнительных заметок.';
      document.getElementById('notes-text').innerText = notes;
      
      renderMathInBody();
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
      const drawer = document.getElementById('notes-drawer');
      drawer.classList.toggle('open');
    }

    function toggleFullscreen() {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(() => {});
        document.getElementById('fullscreen-badge').style.display = 'inline-block';
      } else {
        document.exitFullscreen().catch(() => {});
        document.getElementById('fullscreen-badge').style.display = 'none';
      }
    }

    window.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') {
        e.preventDefault();
        nextSlide();
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        prevSlide();
      } else if (e.key.toLowerCase() === 'f') {
        toggleFullscreen();
      } else if (e.key.toLowerCase() === 'n') {
        toggleNotes();
      }
    });

    // Touch swipe navigation for mobile
    let touchStartX = 0;
    window.addEventListener('touchstart', (e) => {
      touchStartX = e.changedTouches[0].screenX;
    }, false);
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

function escapeHtml(str: string): string {
  if (!str) return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
