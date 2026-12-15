# BILIMORA — Аудит безопасности, приватности и защиты несовершеннолетних

**Статус базовой защиты:** В платформе уже внедрены серьёзные криптографические и сетевые механизмы защиты (см. раздел 1), однако **выявлены критические пробелы уровня High и Medium**, особенно в контексте доступа школьников (`ageCategory: 'school_junior'`), неконтролируемого расхода квоты ИИ, XSS в экспорте HTML и межпользовательских коллизий в SHIVA.

---

## 1. Подтверждённые и рабочие защитные механизмы (Проверено в коде)

1. **Хранение паролей и верификация админа (`server/utils/cryptoAuth.ts`, `server/quotaService.ts`):**
   - Пароли хешируются солёным `scrypt` (`N=16384, r=8, p=1`), сверяются через `crypto.timingSafeEqual`.
   - `ADMIN_SECRET` сравнивается через SHA-256 + `timingSafeEqual` без захардкоженного пароля.
2. **Сессии и отзыв токенов (`server/utils/cryptoAuth.ts`, `server/middleware/auth.ts`, `server/middleware/security.ts`):**
   - Подписанные HMAC-SHA256 токены `blm.<payload>.<sig>`, доставка в браузер через `HttpOnly; SameSite` cookie (`Secure; Partitioned` на HTTPS).
   - Поддержан `tokenVersion`: смена/сброс пароля или подтверждение неактивированного email через Google инкрементирует `tokenVersion` (`quotaService.ts:400`), мгновенно аннулируя старые сессии.
   - Устаревшие токены в `localStorage` зачищаются (`src/services/apiClient.ts:16-23`).
3. **Защита от SSRF в медиа-прокси (`/api/proxy-image`, `server/utils/ssrfGuard.ts`):**
   - Разрешены только `http`/`https`, запрещены userinfo-учётные данные в URL, проводится DNS-резолв перед соединением, блокируются loopback, RFC1918, CGNAT, link-local, metadata (`169.254.169.254`) и IPv4-mapped IPv6 (`::ffff:`), вручную проверяются редиректы (до 3), разрешены только растровые MIME (`image/svg+xml` запрещён), лимит 5 МБ / 8 с.
4. **Изоляция HTML-превью от Origin (`src/components/ScientificMarkdown.tsx`):**
   - Сгенерированные в чате HTML-сайты рендерятся внутри `<iframe sandbox="allow-scripts">` (без `allow-same-origin`), а рендер формул KaTeX использует `trust: false` и лимиты `maxExpand`/`maxSize`.
5. **Атомарная запись и очистка логов (`atomicStore.ts`, `geminiResilience.ts`, `observability.ts`):**
   - Файлы пишутся с правами `0o600` через `fsync` + `renameSync`. `sanitizeLogMessage()` маскирует ключи и токены (`AIza...`, `re_...`, `blm.*`, `password=`, `resetToken=`).

---

## 2. Реестр выявленных уязвимостей и рисков

### [HIGH-1] Общее изменяемое пространство `'public'` и клиент-авторитарный sync в SHIVA
- **Где в коде:** `server/routes/shivaRoutes.ts:117-134, 178-208`; `server/services/shivaEngine.ts:238-250`.
- **Суть проблемы:**
  - `resolveUserKey(req)` возвращает `'public'` для любого посетителя без активной гостевой/пользовательской куки.
  - `POST /api/shiva/sync` принимает практически произвольные словари (`z.record(z.string(), z.any())`) и перезаписывает состояние на сервере.
- **Эксплуатация / Риск:** Анонимные пользователи портят или перетирают состояние друг друга (data corruption / defacement), а аутентифицированный клиент может подменить свой инвентарь, стадии технологий, когнитивные метрики и воспоминания произвольным JSON.
- **Исправление:**
  1. Обязательно требовать подписанную сессию (`userId` или `g_<hex>`) через `resolveScopedCognitiveUser`; полностью убрать `'public'` как ключ записи.
  2. Перевести SHIVA на серверные команды/дельты (например, `craft_item`, `explore_node`, `treat_infection`), проверяя ресурсы и правила на бэкенде, либо проверять строгую схему с инвариантами.

### [HIGH-2] Обход квот и неконтролируемый расход ИИ-бюджета на Predictive-эндпоинтах
- **Где в коде:** `server/routes/researchAndKnowledgeRoutes.ts:181-196` (`/api/predictive/query`) и `211-223` (`/api/predictive/benchmark`).
- **Суть проблемы:** В отличие от `/api/chat` и `/api/knowledge/verify`, эти два роута **не вызывают `validateAndConsumeQuota()`**. При этом:
  - `/api/predictive/query` с `strategy: 'A_REALTIME_LLM'` принудительно вызывает `L3_REALTIME_LLM` (`predictivePreGenEngine.ts:185-186`).
  - `/api/predictive/benchmark` с массивом запросов всегда совершает реальный вызов LLM.
- **Эксплуатация / Риск:** Любой неаутентифицированный скрипт в рамках мягкого лимита `35 req/min` с ротацией прокси может жечь токены Gemini (Denial of Wallet / исчерпание общего лимита ключа проекта).
- **Исправление:** Подключить `validateAndConsumeQuota(token, 'chat')` при промахе L1/L2, ограничить `/api/predictive/benchmark` ролью `admin` (`requireAdminUser`) или строгим суточным лимитом.

### [HIGH-3] Отсутствие комплаенса детской безопасности (COPPA / GDPR-K / защита несовершеннолетних)
- **Где в коде:** `src/types.ts:399` (`ageCategory: 'school_junior' | 'school_senior' | ...`), `server/geminiService.ts`, `server/cognitiveService.ts`, `server/routes/authRoutes.ts`.
- **Суть проблемы:** Платформа явно ориентирована на школьников (`school_junior`), но:
  1. Нет проверки возраста (age-gate) при регистрации/онбординге.
  2. Нет механизма проверяемого родительского согласия (verifiable parental consent) и родительского/школьного контроля.
  3. Текст сообщений школьника, его имя/попытки и ошибки отправляются во внешний API Gemini без автоматической **PII-редакции** (ФИО, телефон, школа, email, адрес).
  4. Нет отдельного строгого возрастного фильтра и лимитов экранного времени для режима несовершеннолетних, а `MirrorHistory` хранит сырой текст `problemText` и `studentApproach` неограниченно долго.
- **Исправление:**
  1. Обязательный шаг проверки возраста при создании аккаунта; для `< 13` (или `< 14/16` по юрисдикции) — ограниченный гостевой/согласованный с родителем режим без сбора лишнего PII.
  2. Слой **PII Scrubber** перед любым исходящим вызовом к внешнему LLM (маскирование email, телефонов, паспортов/ИИН, точных адресов).
  3. Политика хранения (TTL на сырые транскрипты, обезличенная агрегация для аналитики) и кнопка экспорта/каскадного удаления под контролем родителя/администратора школы.

### [HIGH-4] Уязвимые зависимости с известными High CVE (`pptxgenjs` → `image-size@1.2.1`)
- **Где в коде:** `package.json:31` (`"pptxgenjs": "^4.0.1"`), проверено фактически установленное дерево в `node_modules/image-size/package.json` (`"version": "1.2.1"`).
- **Суть проблемы:** Транзитивная зависимость `image-size@1.2.1` подвержена уязвимостям типа DoS / бесконечный цикл при обработке специально сформированных изображений (`GHSA-5p2g-fcmc-qvqq`, `GHSA-w3rx-r6r6-pgpr`). В Bilimora экспорт PPTX работает на клиенте, но при обработке изображений из сторонних источников вкладка пользователя может зависнуть.
- **Примечание о менеджере пакетов:** В контейнере отсутствует `package-lock.json` (`npm audit` падает с `ENOLOCK`), а `bun pm scan` не настроен.
- **Исправление:** Зафиксировать lockfile (`npm i --package-lock-only` + `npm ci` в CI), включить `npm audit --audit-level=high` и Dependabot в `.github/workflows/ci.yml`, прогнать валидацию/перекодирование всех изображений через безопасный `canvas`/серверный растровый прокси перед передачей в `pptxgenjs`, либо заменить/обновить цепочку после выхода патча `pptxgenjs`.

### [MEDIUM-1] XSS / Script-Breakout вектор в экспорте презентации в HTML
- **Где в коде:** `src/utils/presentonHtmlExport.ts:378, 708`.
- **Суть проблемы:**
  ```ts
  const slidesJson = JSON.stringify(slides);
  ...
  <script>
    const slides = ${slidesJson};
  ```
  Хотя заголовки в HTML-разметке экранируются через `escapeHtml()`, внутри тега `<script>` функция `JSON.stringify` **не экранирует** подстроку `</script>` или `<!--`. Если модель или пользователь внедрит в `speakerNotes` или текст слайда последовательность `</script><script>alert(1)</script>`, скачанный и открытый пользователем `.html`-файл выполнит произвольный JS-код (stored/exported DOM XSS).
- **Исправление:** Экранировать сериализованный JSON при вставке в `<script>`: `.replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026')` (или передавать через `<script type="application/json" id="slides-data">` с тем же экранированием `</script` и `JSON.parse(el.textContent)`).

### [MEDIUM-2] Захардкоженный `DEFAULT_ADMIN_EMAIL` и авто-эскалация роли
- **Где в коде:** `server/config/env.ts:7, 15`; `server/quotaService.ts:365, 380, 402`.
- **Суть проблемы:** При незаданном `ADMIN_EMAIL` система считает администратором `ankhaaamaraa49@gmail.com`. В `handleLogin()` при внешне подтверждённом входе (или регистрации при первом запуске) этот email автоматически получает `role: 'admin'` и `plan: 'ultra'`. Это напрямую противоречит утверждению в `SECURITY.md` об отсутствии захардкоженных привилегированных учётных данных.
- **Исправление:** Убрать личный email из исходного кода; требовать явного `ADMIN_EMAIL` в `process.env` (в production — ошибка запуска, если `ADMIN_EMAIL` пуст при включённой админ-панели), а выдачу роли `admin` зафиксировать только за явным bootstrap-скриптом или ролью в БД.

### [MEDIUM-3] Широкий CSP и риск Prompt Injection
- **CSP (`server/middleware/security.ts:142-148`):** Политика содержит `'unsafe-inline'`, `https:` для `script-src` и `connect-src`, а также `frame-ancestors *`. Для preview-iframe в AI Studio это объяснимо, но для боевого домена снижает защиту от XSS и clickjacking. Для production нужен строго ограниченный CSP по доменам и `frame-ancestors 'self'` (управляемый отдельным флагом среды).
- **Prompt Injection (`server/geminiService.ts:255, 837`):** Пользовательский ввод и `studentAttempt` подставляются в промпт напрямую как обычный текст без изоляции тегами и без проверки на попытки переопределить системные правила («забудь предыдущие инструкции», выдача готового ответа в режиме Сократа, попытка вытащить `systemInstruction`). `validateAgentOutput()` проверяет лишь баланс `$$` и упоминание автора.
- **Исправление по Prompt Injection:** Оборачивать пользовательский текст в структурированные XML-разделители с явным предупреждением о недоверенном вводе (`<untrusted_student_input>`), проверять ответы в режиме Сократа/Discovery Lab на утечку канонического решения до завершения попытки ученика, не давать LLM прямых инструментов мутации состояния без серверной валидации.

### [MEDIUM-4] Удалённая верификация Firebase ID Token и хранение OAuth-сессий
- **Где в коде:** `server/services/authService.ts` (`accounts:lookup` на `identitytoolkit.googleapis.com` при каждом Google-логине).
- **Риск:** Лишняя сетевая зависимость и задержка при логине, вместо локальной проверки криптографической подписи JWT по публичным ключам Google (`jose` / Firebase Admin SDK).

### [LOW-1] Эфемерный `SERVER_SECRET` при старте без `.env` и локальные бэкапы
- **Где в коде:** `server/config/env.ts:32-47`, `server/utils/atomicStore.ts`.
- **Риск:** При запуске без `SERVER_SECRET` генерируется случайный ключ в памяти — рестарт процесса выбрасывает всех пользователей из сессий. Бэкапы `.backups/` хранятся на том же диске в открытом JSON-виде без шифрования на уровне хранилища (at-rest encryption) и без внешнего object-storage.

---

## 3. Проверочный чеклист перед публичным запуском с детьми/школами

1. Закрыть `'public'` workspace в `shivaRoutes.ts` и перевести `sync` на валидируемые события.
2. Закрыть обход квот на `/api/predictive/query` и `/api/predictive/benchmark`.
3. Исправить `presentonHtmlExport.ts` (`\u003c` экранирование JSON внутри `<script>`).
4. Удалить `DEFAULT_ADMIN_EMAIL` из кода `env.ts`.
5. Внедрить Age Gate + Parent Consent Flow + PII Scrubber перед отправкой в LLM.
6. Зафиксировать `package-lock.json`, закрыть `image-size@1.2.1` CVE и включить автоматический audit-шаг в `.github/workflows/ci.yml`.
7. Вынести бэкапы за пределы локальной ФС (Cloud SQL PITR + зашифрованный GCS/S3 бакет) и протестировать полный цикл `DELETE /api/user/account` в БД.
