# BILIMORA — Приоритизированный каталог технического долга

Все пункты ниже подтверждены прямым чтением кода и сгруппированы по критичности (P0–P3) и стоимости устранения.

---

## P0 — Критический технический долг (блокирует production и масштабирование)

| ID | Проблема | Где в коде | Последствия | Целевое решение |
|---|---|---|---|---|
| **TD-01** | **8 несвязанных локальных JSON-хранилищ вместо БД** | `server/utils/atomicStore.ts`, `quotaService.ts`, `cognitiveService.ts`, `universalThinkingEngine.ts`, `developmentProgramsService.ts`, `researchStore.ts`, `predictivePreGenEngine.ts`, `shivaEngine.ts` | Невозможен запуск >1 инстанса (lost updates), не работает `vercel.json` на serverless, линейное время перезаписи, риск потери данных при эфемерном диске. | Миграция на PostgreSQL (Cloud SQL) через `BilimoraStorePort` с оптимистичной блокировкой (`version`) и ACID-транзакциями. |
| **TD-02** | **Клиент-авторитарный `/api/shiva/sync` и общий ключ `'public'`** | `server/routes/shivaRoutes.ts:117-134, 178-208` | Анонимные пользователи перетирают состояние друг друга; клиент может подменить любые показатели, инвентарь и тех-уровень. | Обязательная изоляция по подписанному `userId`/`g_<hex>`, валидация дельт/событий на сервере. |
| **TD-03** | **Обход квоты ИИ на `/api/predictive/*`** | `server/routes/researchAndKnowledgeRoutes.ts:181-223` | Любой клиент может вызывать L3 LLM через `strategy: 'A_REALTIME_LLM'` или `/benchmark` мимо `validateAndConsumeQuota`. | Добавить `validateAndConsumeQuota` для L3 и `requireAdminUser` для бенчмарка. |
| **TD-04** | **Stored/Exported DOM XSS в HTML-презентациях** | `src/utils/presentonHtmlExport.ts:378, 708` | Неэкранированный `</script>` внутри `JSON.stringify(slides)` ломает `<script>` в экспортированном HTML. | Замена `<`, `>`, `&` на `\u003c`, `\u003e`, `\u0026` при сериализации в тег скрипта. |
| **TD-05** | **High CVE в транзитивном `image-size@1.2.1` + отсутствие lockfile** | `package.json:31` (`pptxgenjs@4.0.1`), `node_modules/image-size/package.json` | DoS/зависание при парсинге битых/вредоносных изображений; `npm audit` не работает без lockfile. | Сгенерировать lockfile, перекодировать/валидировать изображения на безопасном прокси/canvas, добавить audit в CI. |

---

## P1 — Высокий долг (искажает архитектуру, ИИ-роутинг и педагогику)

| ID | Проблема | Где в коде | Последствия | Целевое решение |
|---|---|---|---|---|
| **TD-06** | **Отсутствие AI Provider Abstraction + мёртвый параметр `_aiVersion`** | `server/services/aiClient.ts`, `server/geminiService.ts:154`, `server/services/mediaAiService.ts` | Жёсткий vendor lock-in на `@google/genai`, переключение версий модели в UI ничего не меняет, медиа-алиасы (`gemini-3.1-flash-lite-image`, `gemini-3.8-flash-lite-tts`) разбросаны по коду без fallback. | Ввести `AiProviderPort` с маршрутизацией тиров, конфигурируемым реестром моделей и поддержкой нескольких провайдеров. |
| **TD-07** | **Раздвоение когнитивного движка и неполные модальности (5 вместо 9)** | `server/cognitiveService.ts` vs `server/services/universalThinkingEngine.ts` | 10 навыков, 5 модальностей и 7 capabilities живут в разных файлах и обновляются вразнобой; отсутствуют единые контуры `analytical`, `creative`, `scientific`, `metacognition` в UTE. | Консолидировать в единую модель 9 модальностей + Event Bus. |
| **TD-08** | **Фейковые/неполные режимы в UI и искажённый бенчмарк** | `OwlQuizModal.tsx` (`#OWL-8842`), `StripeCheckoutModal.tsx`, `predictivePreGenEngine.ts:585-614` | «Онлайн-класс» показывает фиктивный код комнаты; бенчмарк Pre-Gen генерирует данные `Math.random()` jitter; `AMAR_LABORATORY` кластер только `planned`. | Убрать фиктивные мультиплеер-баннеры до реализации WebSocket; сделать честный бенчмарк по реальным прогонам; чётко разделить живые стенды и roadmap. |
| **TD-09** | **Разрыв между Simulation Labs и Mental Simulation** | `src/components/SimulationLabsSection.tsx` vs `MentalSimulationTab.tsx` | Сильные физические симуляции (RK4, Bohr, SGD) не связаны с выводом формул, таблицей наблюдений и проверкой гипотез. | Объединить в единую **Discovery Lab** с виртуальными измерениями, шумом и AST-парсером формул. |
| **TD-10** | **Отсутствие защиты несовершеннолетних и PII-редакции** | `src/types.ts:399` (`school_junior`), `server/geminiService.ts` | Невозможно безопасно пилотировать платформу в школах без Age Gate, Parental Consent и фильтра PII перед LLM. | Внедрить модуль `minorSafety` и `piiScrubber` на входе в AI-роуты. |

---

## P2 — Средний долг (поддерживаемость, качество кода и наблюдаемость)

| ID | Проблема | Где в коде | Целевое решение |
|---|---|---|---|
| **TD-11** | **Мёртвая конфигурация Firebase Firestore и конфликт `vercel.json`** | `firebase-blueprint.json`, `firestore.rules`, `vercel.json` | Удалить вводящий в заблуждение `vercel.json` (либо вынести API в Cloud Run/Railway/Fly с постоянной БД), согласовать реальное использование Firebase (только Auth или Firestore sync). |
| **TD-12** | **Монолитные God-компоненты и огромные файлы промптов** | `MaterialGeneratorSection.tsx` (~93 KB), `ResearchLabSection.tsx` (~75 KB), `CognitiveEngineSection.tsx` (~77 KB), `GoogleAuthModal.tsx` (~72 KB), `geminiService.ts` (~93 KB / 1468 строк) | Декомпозировать UI-секции на контейнеры и презентеры, вынести промпты в версионируемые шаблоны с отдельной схемой вывода. |
| **TD-13** | **Слабые текстовые эмбеддинги в `PredictivePreGenEngine`** | `server/predictivePreGenEngine.ts:61-107` (`EDUCATIONAL_TERMS_LEXICON`) | Заменить 128-словный словарь на реальные векторные эмбеддинги (или pgvector / TF-IDF + BM25 гибрид) и честную валидацию cache hit. |
| **TD-14** | **Хрупкий HTML-скрапинг картинок в DuckDuckGo** | `server/imageSearchService.ts` | Уменьшить зависимость от regex по `vqd`-токену, перевести на официальные/лицензионные API-источники с атрибуцией (Wikimedia API / Unsplash API) и circuit breaker на всех провайдерах. |
| **TD-15** | **Захардкоженный `DEFAULT_ADMIN_EMAIL` и дрейф документации** | `server/config/env.ts:7`, `DATABASE.md`, `ARCHITECTURE.md`, `SECURITY.md` | Убрать личный email из исходников; актуализировать или заменить старые markdown-описания на достоверные. |

---

## P3 — Низкий долг (тесты, DX, полировка)

| ID | Проблема | Где в коде | Целевое решение |
|---|---|---|---|
| **TD-16** | **Отсутствие фронтенд- и E2E-тестов** | `tests/` (7 файлов проверяют только Node-бэкенд и чистую математику) | Добавить Vitest + React Testing Library на ключевые сценарии Discovery Lab/Auth и Playwright E2E для критических потоков. |
| **TD-17** | **Локальная верификация Google JWT вместо HTTP `accounts:lookup`** | `server/services/authService.ts` | Проверять подпись ID-токена локально через кэшированные JWKS ключи Google/Firebase. |
| **TD-18** | **Дублирующиеся legacy-типы тем и стилей** | `src/types.ts:37-65` (`theme-*` vs `neuroslide-*` vs прочие) | Привести шаблоны презентаций к единому нормализованному реестру. |
| **TD-19** | **Нет версионирования API (`/api/v1/...`) и контрактов OpenAPI** | `server/routes/*.ts` | Ввести генерацию OpenAPI из Zod-схем (`server/validators/schemas.ts`) и префикс `/api/v1` при следующем крупном релизе. |
