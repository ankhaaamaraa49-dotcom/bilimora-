# BILIMORA — Глубокий технический аудит кодовой базы

**Объект аудита:** Bilimora (`https://github.com/ankhaaamaraa49-dotcom/bilimora-`)  
**Философия системы:** *HUMAN FIRST — TEACH PEOPLE HOW TO THINK. AI SECOND.*  
**Методология:** Прямая верификация исходного кода, маршрутов API, сервисов, React-компонентов, конфигураций деплоя, схем хранения и живой прогон тестов (`npm test`, `npm run lint`).  
**Принцип точности:** В документе строго разделены **проверенные факты из кода**, **архитектурные выводы** и **предложения по доработке**.

---

## 1. Исполнительное резюме и текущее состояние сборки

- **Стек:** React 19.0.1 + Vite 8.3.0 + Tailwind CSS v4 + Three.js 0.186.1 (`package.json`), Express 4.22.3 + TypeScript 5.9.3 (`server.ts`, `server/app.ts`), `@google/genai` 3.9.0, `zod` 4.6.7, `katex` 0.19.0, `pptxgenjs` 4.0.1, `nodemailer` 10.6.6, `firebase` 13.5.0.
- **Унификация dev/prod:** И `vite-api-plugin.ts` (dev), и `server.ts` (prod) монтируют единый Express-инстанс `createApiApp()` из `server/app.ts`. Дублирования маршрутов между dev и prod нет.
- **Состояние проверок на момент аудита:**
  - `npm test`: **74/74 тестов пройдено** (9 test suites в `server/cognitiveService.test.ts` и `tests/*.test.ts`).
  - `npm run lint` (`eslint . && tsc --noEmit`): **0 ошибок**.
- **Главный системный вывод:** В репозитории уже создан не прототип, а функционально богатый монолит с качественной криптографической аутентификацией, SSRF/CSRF-защитой, оркестратором Архи, рабочими математическими симуляциями и сложной автономной 3D-средой SHIVA. Однако система страдает от **фрагментации хранилищ (8 несвязанных JSON-файлов)**, **расхождения между задекларированной БД/документацией и реальным runtime**, **UI-заглушек в ряде модулей**, **рисков детской безопасности/нелимитируемых ИИ-роутов** и **клиент-авторитарной синхронизации SHIVA**.

---

## 2. Матрица фактической зрелости модулей (Факты из кода)

### 2.1. Что действительно реализовано и работает

| Подсистема | Файлы и символы (проверено) | Что реально работает |
|---|---|---|
| **Auth, сессии, криптография** | `server/utils/cryptoAuth.ts`, `server/services/authService.ts`, `server/routes/authRoutes.ts`, `server/quotaService.ts` | Хеширование паролей `scrypt` + `timingSafeEqual`; stateless HMAC-SHA256 cookie `bilimora_session` (`blm.<payload>.<sig>`) + глобальный отзыв через `tokenVersion`; 6-значные OTP на базе `crypto.randomInt` в HMAC-дайджесте с TTL 10 мин и блокировкой после 5 попыток; привязка Google OAuth через `accounts:lookup` и `oauth2/v3/userinfo` с защитой от pre-hijacking. |
| **Защита периметра** | `server/middleware/security.ts`, `server/middleware/auth.ts`, `server/utils/ssrfGuard.ts` | Sliding-window rate limiters (с ограничением числа бакетов до 10 000); CSRF-проверка `Origin`/`Referer`/`Sec-Fetch-Site`; SSRF-фильтр в `/api/proxy-image` с DNS-резолвом, блокировкой приватных/loopback/CGNAT/link-local/IPv4-mapped IPv6 адресов, проверкой редиректов (макс. 3), MIME-фильтром растровых изображений (SVG запрещён) и лимитом 5 МБ / 8 сек. |
| **Агентный оркестратор Архи** | `server/services/agentOrchestrator.ts` (`orchestrateArchiChat`, `validateAgentOutput`, `evaluateEducationalResponse`) | Жёстко ограниченный пайплайн (`MAX_EXECUTION_STEPS = 4`, `MAX_DELEGATION_DEPTH = 2`), обогащение слабым когнитивным навыком/ошибкой профиля, поиск в `FLAT_700_DISCOVERIES`, автозакрытие непарных `$$` для KaTeX, эвристическая оценка сократичности ответа. |
| **Mental Simulation Engine** | `server/services/mentalSimulationService.ts`, `src/components/cognitive/MentalSimulationTab.tsx` | 6 сценариев с независимой математикой и санитайзингом `NaN`/`Infinity`; анти-чит детектор мусорных строк (`aaaa...`) и типовых заблуждений; строгий запрет раскрытия канонической формулы до прохождения проверки гипотезы (`canRevealCanonicalFormula`). |
| **Simulation Labs (визуальные)** | `src/components/SimulationLabsSection.tsx` | Клиентская физика и ML на Canvas/SVG: RK4 затухающий маятник с фазовым портретом, 3D-каркасная поверхность градиента, кривая диссоциации $O_2$ (эффект Бора), SGD vs Momentum с проверкой гипотез. |
| **AMAR Lab (математический стенд)** | `src/utils/amarLabMath.ts`, `src/components/cognitive/AmarLaboratoryTab.tsx` | Прямая 3D-кинематика 6-DoF манипулятора по Денавиту–Хартенбергу ($\theta_1\text{–}\theta_6$), численный Якобиан $3\times 6$, индекс манипулируемости Йошикавы $w=\sqrt{\det(JJ^T)}$, детектор сингулярностей, расчёт $\Delta G = \Delta H^\circ - T\Delta S^\circ$ для 3 реакций. |
| **SHIVA 3D & Автономная жизнь** | `src/components/shiva/useShivaSimulation.ts`, `src/simulation/*`, `src/components/shiva/three/*`, `server/services/shivaEngine.ts` | 15 Гц автономный цикл жизни Архи (10 потребностей, 4 вида инфекций, охота/бой с животными, 4 тех-этапа крафта до пистолета и турели, 8-фазная когнитивная машина, 4 типа памяти, 3 Three.js вьюпорта с пульсирующей корой/нейронами/синапсами). Мороз полностью удалён (`shivaEngine.ts:214-224`). |
| **Экспорт презентаций и рендер** | `server/presentationService.ts`, `src/utils/presentonHtmlExport.ts`, `src/components/ScientificMarkdown.tsx` | Генерация слайдов в JSON + экспорт PPTX (`pptxgenjs`) и автономного HTML с KaTeX (`trust: false`). Сгенерированные в чате HTML-сайты рендерятся в `<iframe sandbox="allow-scripts">` без `allow-same-origin`. |

### 2.2. Что реализовано частично (есть разрыв между обещанием и глубиной)

1. **Universal Thinking Engine (`server/services/universalThinkingEngine.ts`, `src/types.ts:525-530`):**
   - В коде реализованы **5 модальностей** (`abstract`, `critical`, `logical`, `spatial`, `systems`), а не 9, заявленных в целевой методологии.
   - Направления `analytical`, `creative`, `scientific` и `metacognition` не встроены в `universalThinkingEngine.ts`: первые три существуют как `CognitiveSkillId` в другом сервисе (`server/cognitiveService.ts`), а рефлексия `MetacognitiveReflection` (`types.ts:616`) не имеет диагностической траектории, переноса и оценки прогресса внутри единого движка.
   - Классификатор когнитивных искажений и проверка качества рассуждений в `processUnifiedCognitiveLoop` опираются на эвристики длины и регулярных выражений, что легко обходится осмысленным по форме, но логически слабым текстом.
2. **Research Lab (`server/researchStore.ts`, `src/components/ResearchLabSection.tsx`):**
   - Реализована запись сессий `PreTest -> LearningPhase -> PostTest -> TransferTask`, но нет автоматической рандомизации когорт (`socratic_bilimora` vs `direct_ai_control`), слепой проверки и защиты от самоотчётных искажений в клиенте.
3. **Predictive Pre-Generation (`server/predictivePreGenEngine.ts`):**
   - Вместо векторных эмбеддингов используется локальный 128-мерный частотный вектор по фиксированному словарю `EDUCATIONAL_TERMS_LEXICON` (`predictivePreGenEngine.ts:61-107`) с порогом косинусного сходства `0.78`. На новых доменах (история, программирование, биология вне 128 слов) вектор вырождается в нулевой.
4. **Email-транспорт (`server/services/emailService.ts`):**
   - Реальная отправка через Resend HTTPS или SMTP (`nodemailer`) написана, но без настроенных переменных окружения возвращает `503 EMAIL_TRANSPORT_NOT_CONFIGURED`.
5. **Knowledge Graph (`src/components/KnowledgeGraphSection.tsx`):**
   - Статический граф тем + форма верификации утверждений (`POST /api/knowledge/verify`). Отсутствуют персонализация под уровень владения навыками ученика, граф интересов и верифицируемые ссылки на первоисточники.
6. **Поиск изображений (`server/imageSearchService.ts`):**
   - Опирается на скрапинг HTML/vqd-токена DuckDuckGo, Wikipedia, Wikimedia Commons и fallback на статичные URL Unsplash. Изменения разметки DuckDuckGo ломают поиск без детекции до отката.

### 2.3. Что существует только как интерфейс или спецификация (UI-only / заглушки)

| Элемент | Где находится | Реальное состояние в коде |
|---|---|---|
| **«Классный режим (Онлайн)» в Owl Quiz** | `src/components/OwlQuizModal.tsx` (`isMultiplayerMode`) | Переключатель выводит статичный баннер со строкой комнаты `#OWL-8842`. На сервере нет ни WebSocket-комнат, ни синхронизации игроков, ни таблицы лидеров. |
| **Тарифы и оплата (`StripeCheckoutModal`)** | `src/components/StripeCheckoutModal.tsx`, `server/quotaService.ts:163-175` | Название файла отсылает к Stripe, но платёжного SDK нет. Модал сообщает, что платформа бесплатна (`$0 / навсегда`), лимиты в `quotaService.ts` выставлены на `100 000` запросов/день. |
| **GPU-кластер AMAR LABORATORY** | `server/services/universalThinkingEngine.ts:493`, `AmarLaboratoryTab.tsx:175-198` | `workstationCluster` (`amar-lab-primary-workstation-01`, `ARCHI-Math/Core/Edge`) — статический JSON-объект со статусом `'planned'`. В браузере работают только DH-кинематика и расчёт Гиббса. |
| **Интерактивный редактор тем слайдов / Gamma** | `src/types.ts:237` (`gammaUrl`) | Поле контракта присутствует в типе, интеграции с внешним сервисом нет; работает собственный генератор JSON + PPTX/HTML. |

### 2.4. Что не работает, сломано или вводит в заблуждение

1. **Конфликт деплоя `vercel.json` и дисковой БД (`vercel.json` vs `atomicStore.ts`):**
   - `vercel.json` направляет `/api/(.*)` на `server.ts`, тогда как вся персистентность (`atomicStore.ts`) работает через локальные JSON-файлы на диске. На serverless/stateless-платформе Vercel локальные файлы не разделяются между воркерами и сбрасываются при холодном старте.
2. **Неиспользуемый Firestore (`firebase-applet-config.json`, `firestore.rules`, `firebase-blueprint.json`):**
   - В зависимостях есть `firebase@13.5.0`, есть правила и схема БД, однако **ни на фронтенде, ни на бэкенде нет ни одного чтения/записи в Firestore**. Firebase используется исключительно для `signInWithPopup` Google OAuth в `src/services/googleAuth.ts`.
3. **Искажённый бенчмарк в Predictive Pre-Gen (`server/predictivePreGenEngine.ts:565-663`):**
   - Метод `runComparativeBenchmark` делает один реальный LLM-запрос `workload[0]` (`line 586`), а задержки всех остальных запросов для Стратегии A (`A_REALTIME_LLM`) и промахов Стратегии B (`B_EXACT_CACHE`) **симулирует с помощью `Math.random()` jitter** (`lines 593, 610`). Называть это полноценным сравнительным бенчмарком некорректно.
4. **Нерабочий переключатель версий модели (`_aiVersion`):**
   - Клиент передаёт `aiVersion` (`ultra-3.8`, `pro-3.8`, `academic-3.5`), но `handleTeacherChatWithRouting` (`server/geminiService.ts:154`) принимает его как `_aiVersion` и полностью игнорирует — все запросы уходят в захардкоженный `PRIMARY_TEXT_MODEL = 'gemini-4-hydrogen'` с откатом на `'gemini-3.1-flash-lite'` (`server/services/aiClient.ts:46-47`).
5. **Нестандартные/внутренние алиасы медиа-моделей (`server/services/mediaAiService.ts:61, 194`):**
   - Вызовы рисунков и TTS захардкожены на строки `'gemini-3.1-flash-lite-image'` и `'gemini-3.8-flash-lite-tts'`, без централизованной таблицы моделей и без fallback-цепочки, аналогичной текстовой.
6. **Расхождение проектной документации с кодом:**
   - `DATABASE.md` описывает только 4 JSON-хранилища, упуская `.server_thinking_store.json`, `.server_capabilities_store.json`, `.server_programs_store.json` и `.server_shiva_store.json`.
   - `ARCHITECTURE.md` не упоминает модули SHIVA (`shivaRoutes.ts`, `shivaEngine.ts`), `universalThinkingEngine.ts`, `mentalSimulationService.ts` и `developmentProgramsService.ts`.
   - `SECURITY.md` (строка 7) утверждает, что захардкоженных учётных данных нет, однако `DEFAULT_ADMIN_EMAIL = 'ankhaaamaraa49@gmail.com'` зашит в `server/config/env.ts:7` и автоматически выдаёт `role: 'admin'` в `server/quotaService.ts:365, 380, 402`.

### 2.5. Дублирование логики в системе

- **Две несвязанные когнитивные модели:**
  1. `server/cognitiveService.ts` — 10 навыков `CognitiveSkillId`, 7 категорий `ErrorDnaCategory`, `HumanFirstMetrics`, SM-2 `KnowledgeDecayTopic`.
  2. `server/services/universalThinkingEngine.ts` — 5 модальностей `ThinkingModalityId` (своё хранилище `.server_thinking_store.json`) и 7 метрик `CognitiveCapabilityId` (отдельное хранилище `.server_capabilities_store.json`). Связь между ними ограничивается ручным пересчётом `independenceRatio` внутри `processUnifiedCognitiveLoop` при отсутствии общей шины событий.
- **Две параллельные лаборатории моделирования:**
  - `SimulationLabsSection.tsx` (богатая визуализация на клиенте: RK4, Bohr, SGD, 3D-поверхность, только выбор из вариантов A/B/C/D) и `MentalSimulationTab.tsx` (текстовый/табличный вывод формул без графиков). Они не обмениваются ни данными, ни формулами.
- **Три точки входа для генерации ответов Архи:**
  - `orchestrateArchiChat` (`agentOrchestrator.ts`) → `handleTeacherChatWithRouting` (`geminiService.ts`) → `converseWithShivaAgent` (`shivaEngine.ts`) и отдельно прямой `generateContentWithTextFallback` в `pedagogyService.ts` и `cognitiveService.ts`.

### 2.6. Что архитектурно неверно

1. **8 локальных JSON-файлов (`atomicStore.ts`) вместо транзакционной БД:** невозможно горизонтальное масштабирование (`>= 2` инстансов теряют обновления), линейный рост сериализации `O(N_users)` и отсутствие ACID-связей между профилем, навыками, программами и SHIVA.
2. **Клиент-авторитарная симуляция SHIVA + общий ключ `'public'` (`shivaRoutes.ts:178-208`):** клиент крутит физику/потребности/инвентарь в браузере и шлёт произвольный JSON в `POST /api/shiva/sync`, который сервер слепо сохраняет; для неаутентифицированных посетителей `resolveUserKey` возвращает `'public'`, позволяя разным пользователям перезаписывать мир друг друга.
3. **Утечка квоты и стоимости ИИ:** `POST /api/predictive/query` и `POST /api/predictive/benchmark` (`server/routes/researchAndKnowledgeRoutes.ts:181-223`) могут доходить до реального LLM-вызова (`L3_REALTIME_LLM`) без проверки `validateAndConsumeQuota`.
4. **Жесткая привязка провайдера ИИ:** весь ИИ-слой жёстко прибит к `@google/genai` внутри `aiClient.ts` и `geminiService.ts` без интерфейса абстракции провайдеров.

---

## 3. Матрица решений: что сохранить, а что переработать

| Компонент | Решение | Обоснование |
|---|---|---|
| `server/app.ts` + `vite-api-plugin.ts` + `server.ts` | **Сохранить** | Чистая единая точка сборки dev/prod без дублирования роутов. |
| `cryptoAuth.ts`, `authService.ts`, `ssrfGuard.ts`, `security.ts` | **Сохранить и доукрепить** | Надёжный крипто-базис (`scrypt`, HMAC cookies, `tokenVersion`, SSRF-фильтр). Нужно убрать `DEFAULT_ADMIN_EMAIL`, ужесточить CSP и добавить защиту от XSS при экспорте HTML-слайдов. |
| `MentalSimulationTab.tsx` + `mentalSimulationService.ts` + `SimulationLabsSection.tsx` | **Объединить в Discovery Lab** | Сохранить визуализации (RK4, Bohr, SGD) и анти-чит проверку гипотез; объединить их с безопасным парсером формул (MathJS/AST), виртуальным шумом датчиков и проверкой размерностей. |
| `universalThinkingEngine.ts` + `cognitiveService.ts` | **Переработать в единое ядро (9 модальностей)** | Устранить дублирование 3 JSON-хранилищ, расширить с 5 до 9 модальностей, связать через единую шину когнитивных событий и реальный адаптивный граф. |
| `AmarLaboratoryTab.tsx` + `amarLabMath.ts` | **Сохранить стенд, пометить кластер как Roadmap** | 6-DoF DH/Якобиан и термодинамика Гиббса — отличный рабочий образовательный инструмент; спецификацию GPU-кластера вынести из продуктового интерфейса в раздел дорожной карты / конфиг. |
| `OwlQuizModal.tsx` | **Переработать** | Убрать фейковую комнату `#OWL-8842`; заменить чистую угадайку на время режимами аргументации («Объясни почему», «Найди ошибку», «Защити гипотезу»), мультиплеер вынести в Post-MVP через WebSockets. |
| `src/simulation/*` + `shivaEngine.ts` + `shivaRoutes.ts` | **Рефакторить по 9-слойной модели** | Убрать общий `'public'` workspace, перенести критичные правила/валидацию состояния на сервер и связать симуляцию с образовательным мостом Bilimora без заявлений о «сознании» агента. |
| `atomicStore.ts` (8 JSON-файлов) | **Заменить на PostgreSQL (Cloud SQL)** | Миграция по уже начатому проекту `docs/DATABASE_MIGRATION_ARCHITECTURE.md` с расширением таблиц под SHIVA, Discovery Lab, Interest Graph и согласия несовершеннолетних. |
