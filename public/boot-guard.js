(function () {
  var INITIAL_TIMEOUT_MS = 32000;
  var MAX_AUTO_RETRIES = 2;
  var autoRetryCount = 0;
  var retryInProgress = false;
  var countdownTimer = null;

  function getSavedLanguage() {
    try {
      var saved = window.localStorage && window.localStorage.getItem('app_language');
      if (saved === 'mn' || saved === 'en' || saved === 'ru') return saved;
    } catch (e) {}
    return 'ru';
  }

  var BOOT_COPY = {
    ru: {
      recoveringHeading: 'Подключаем интерфейс Bilimora...',
      recoveringBody: 'Прокси предпросмотра временно ограничил частоту запросов. Автоматический повтор через ',
      secondsUnit: 'с.',
      heading: 'Не удалось загрузить интерфейс Bilimora',
      body: 'Прокси предпросмотра временно ограничил число запросов или кэш устарел. Подождите 10–15 секунд и нажмите кнопку ниже.',
      button: 'Обновить страницу',
      retryNow: 'Повторить сейчас',
    },
    mn: {
      recoveringHeading: 'Bilimora интерфэйсийг холбож байна...',
      recoveringBody: 'Урьдчилан харах прокси хүсэлтийг түр хязгаарлалаа. Автоматаар дахин оролдох хугацаа: ',
      secondsUnit: 'сек.',
      heading: 'Bilimora интерфэйсийг ачаалж чадсангүй',
      body: 'Урьдчилан харах прокси хүсэлтийн тоог түр хязгаарласан эсвэл кэш хуучирсан байж болзошгүй. 10–15 секунд хүлээгээд доорх товчийг дарна уу.',
      button: 'Хуудсыг шинэчлэх',
      retryNow: 'Одоо дахин оролдох',
    },
    en: {
      recoveringHeading: 'Reconnecting to Bilimora...',
      recoveringBody: 'The preview proxy temporarily rate-limited module requests. Retrying automatically in ',
      secondsUnit: 's.',
      heading: 'Unable to load Bilimora interface',
      body: 'The preview proxy temporarily rate-limited requests or the browser cache is stale. Wait 10–15 seconds and click below.',
      button: 'Reload page',
      retryNow: 'Retry now',
    },
  };

  function clearTimers() {
    if (countdownTimer) {
      window.clearInterval(countdownTimer);
      countdownTimer = null;
    }
  }

  function renderCard(headingText, bodyText, btnLabel, onBtnClick) {
    if (window.__bilimoraBooted) return;
    var root = document.getElementById('root');
    if (!root || root.childElementCount > 0 && !root.getAttribute('data-boot-guard')) return;

    root.setAttribute('data-boot-guard', 'true');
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
    card.style.maxWidth = '440px';
    card.style.border = '1px solid #E2E8F0';
    card.style.borderRadius = '16px';
    card.style.padding = '28px';
    card.style.background = '#FFFFFF';
    card.style.color = '#0F172A';

    var heading = document.createElement('h2');
    heading.style.margin = '0 0 8px';
    heading.style.fontSize = '18px';
    heading.style.fontWeight = '700';
    heading.textContent = headingText;

    var paragraph = document.createElement('p');
    paragraph.style.margin = '0 0 18px';
    paragraph.style.fontSize = '13px';
    paragraph.style.lineHeight = '1.5';
    paragraph.style.color = '#475569';
    paragraph.textContent = bodyText;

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
    btn.textContent = btnLabel;
    btn.addEventListener('click', onBtnClick);

    card.appendChild(heading);
    card.appendChild(paragraph);
    card.appendChild(btn);
    outer.appendChild(card);
    root.appendChild(outer);

    return paragraph;
  }

  function renderFinalFallback() {
    clearTimers();
    retryInProgress = false;
    var lang = getSavedLanguage();
    var copy = BOOT_COPY[lang] || BOOT_COPY.ru;
    renderCard(copy.heading, copy.body, copy.button, function () {
      window.location.reload();
    });
  }

  function attemptDynamicEntryRetry() {
    if (window.__bilimoraBooted) return;
    clearTimers();
    var root = document.getElementById('root');
    if (root && root.getAttribute('data-boot-guard')) {
      root.removeAttribute('data-boot-guard');
      root.textContent = '';
    }
    var script = document.createElement('script');
    script.type = 'module';
    script.src = '/src/main.tsx?boot_retry=' + Date.now();
    script.addEventListener('error', function () {
      retryInProgress = false;
      scheduleRecoveryOrFallback();
    }, { once: true });
    document.head.appendChild(script);
  }

  function scheduleRecoveryOrFallback() {
    if (window.__bilimoraBooted || retryInProgress) return;
    var root = document.getElementById('root');
    if (root && root.childElementCount > 0 && !root.getAttribute('data-boot-guard')) return;

    if (autoRetryCount >= MAX_AUTO_RETRIES) {
      renderFinalFallback();
      return;
    }

    autoRetryCount += 1;
    retryInProgress = true;
    var delaySec = autoRetryCount === 1 ? 4 : 8;
    var remaining = delaySec;
    var lang = getSavedLanguage();
    var copy = BOOT_COPY[lang] || BOOT_COPY.ru;

    var pEl = renderCard(
      copy.recoveringHeading,
      copy.recoveringBody + remaining + ' ' + copy.secondsUnit,
      copy.retryNow,
      function () {
        attemptDynamicEntryRetry();
      }
    );

    countdownTimer = window.setInterval(function () {
      if (window.__bilimoraBooted) {
        clearTimers();
        return;
      }
      remaining -= 1;
      if (remaining <= 0) {
        attemptDynamicEntryRetry();
        return;
      }
      if (pEl) {
        pEl.textContent = copy.recoveringBody + remaining + ' ' + copy.secondsUnit;
      }
    }, 1000);
  }

  window.__bilimoraBootFailed = scheduleRecoveryOrFallback;

  var entryScript = document.getElementById('bilimora-entry');
  if (entryScript) {
    entryScript.addEventListener('error', scheduleRecoveryOrFallback, { once: true });
  }

  var timer = window.setTimeout(scheduleRecoveryOrFallback, INITIAL_TIMEOUT_MS);
  window.addEventListener(
    'bilimora:mounted',
    function () {
      window.__bilimoraBooted = true;
      clearTimers();
      window.clearTimeout(timer);
      var root = document.getElementById('root');
      if (root) root.removeAttribute('data-boot-guard');
    },
    { once: true }
  );
})();
