(function () {
  var RETRY_TIMEOUT_MS = 28000;

  function getSavedLanguage() {
    try {
      var saved = window.localStorage && window.localStorage.getItem('app_language');
      if (saved === 'mn' || saved === 'en' || saved === 'ru') return saved;
    } catch (e) {}
    return 'ru';
  }

  var BOOT_COPY = {
    ru: {
      heading: 'Не удалось загрузить интерфейс Bilimora',
      body: 'Прокси предпросмотра временно ограничил число запросов или кэш устарел. Подождите 10–15 секунд и нажмите кнопку ниже.',
      button: 'Обновить страницу',
    },
    mn: {
      heading: 'Bilimora интерфэйсийг ачаалж чадсангүй',
      body: 'Урьдчилан харах прокси хүсэлтийн тоог түр хязгаарласан эсвэл кэш хуучирсан байж болзошгүй. 10–15 секунд хүлээгээд доорх товчийг дарна уу.',
      button: 'Хуудсыг шинэчлэх',
    },
    en: {
      heading: 'Unable to load Bilimora interface',
      body: 'The preview proxy temporarily rate-limited requests or the browser cache is stale. Wait 10–15 seconds and click below.',
      button: 'Reload page',
    },
  };

  function renderFallback() {
    if (window.__bilimoraBooted) return;
    var root = document.getElementById('root');
    if (!root || root.childElementCount > 0) return;

    var lang = getSavedLanguage();
    var copy = BOOT_COPY[lang] || BOOT_COPY.ru;

    root.textContent = '';

    var outer = document.createElement('div');
    outer.style.minHeight = '100vh';
    outer.style.display = 'flex';
    outer.style.alignItems = 'center';
    outer.style.justifyContent = 'center';
    outer.style.padding = '24px';
    outer.style.fontFamily = 'Manrope, system-ui, sans-serif';
    outer.style.textAlign = 'center';

    var card = document.createElement('div');
    card.style.maxWidth = '420px';
    card.style.border = '1px solid #E2E8F0';
    card.style.borderRadius = '16px';
    card.style.padding = '28px';
    card.style.background = '#FFFFFF';
    card.style.color = '#0F172A';

    var heading = document.createElement('h2');
    heading.style.margin = '0 0 8px';
    heading.style.fontSize = '18px';
    heading.style.fontWeight = '700';
    heading.textContent = copy.heading;

    var paragraph = document.createElement('p');
    paragraph.style.margin = '0 0 18px';
    paragraph.style.fontSize = '13px';
    paragraph.style.color = '#475569';
    paragraph.textContent = copy.body;

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.style.padding = '10px 18px';
    btn.style.borderRadius = '8px';
    btn.style.border = '0';
    btn.style.background = '#1D4ED8';
    btn.style.color = '#FFFFFF';
    btn.style.fontSize = '13px';
    btn.style.fontWeight = '600';
    btn.style.cursor = 'pointer';
    btn.textContent = copy.button;
    btn.addEventListener('click', function () {
      window.location.reload();
    });

    card.appendChild(heading);
    card.appendChild(paragraph);
    card.appendChild(btn);
    outer.appendChild(card);
    root.appendChild(outer);
  }

  window.__bilimoraBootFailed = renderFallback;

  var entryScript = document.getElementById('bilimora-entry');
  if (entryScript) {
    entryScript.addEventListener('error', renderFallback, { once: true });
  }

  var timer = window.setTimeout(renderFallback, RETRY_TIMEOUT_MS);
  window.addEventListener(
    'bilimora:mounted',
    function () {
      window.__bilimoraBooted = true;
      window.clearTimeout(timer);
    },
    { once: true }
  );
})();
