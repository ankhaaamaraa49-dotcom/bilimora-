# BILIMORA — Целевая архитектура интеллектуальной образовательной системы

**Архитектурный стиль:** **Modular Monolith** (единый транзакционный Node/TypeScript-бэкенд + модульный React SPA) с выделенными ограниченными контекстами (Bounded Contexts), событийной шиной, абстракцией ИИ-провайдеров и 9-слойной изоляцией симуляции SHIVA.  
**Базовый принцип:** *HUMAN FIRST — TEACH PEOPLE HOW TO THINK. AI SECOND.*

---

## 1. Высокоуровневая схема системы

```text
+-----------------------------------------------------------------------------------+
|                          FRONTEND (React 19 + Vite + Three.js)                    |
|  [Onboarding & Interests]  [Discovery Lab (Physics/Math/Chem/Code)]  [Archi Chat] |
|  [9-Modality Thinking Studio]  [Knowledge & Interest Graph]  [Owl Reasoning Quiz] |
|  [Creation Studio (Presentations/Sites)]  [SHIVA 3D Viewports]  [Parent/Teacher]  |
+-----------------------------------------+-----------------------------------------+
                                          | HTTPS / JSON + WebSockets (Post-MVP Quiz)
+-----------------------------------------v-----------------------------------------+
|                    API GATEWAY & SECURITY MIDDLEWARE (Express)                    |
|  Auth (HMAC Cookie / JWT) -> Age Gate & Minor Guard -> Quota/Rate Limit -> Zod    |
+-----------------------------------------+-----------------------------------------+
                                          |
        +---------------------------------+---------------------------------+
        |                                 |                                 |
+-------v--------+               +--------v--------+               +--------v--------+
| PEDAGOGY &     |               | COGNITIVE CORE  |               | EMBODIED WORLD  |
| DISCOVERY      |               |                 |               | (SHIVA 9-Layer) |
| - DiscoveryLab |<-- EventBus ->| - 9 Modalities  |<-- Bridge --->| - World & Life  |
| - FormulaAST   |  (Domain      | - Error DNA     |  (Read-only   | - Planner/Craft |
| - SocraticCore |   Events)     | - Metacognition |   Concept     | - Memory/3D DTO |
| - Verification |               | - InterestGraph |   Queries)    |                 |
+-------+--------+               | - Rest/Pacing   |               +--------+--------+
        |                        +--------+--------+                        |
        |                                 |                                 |
+-------v---------------------------------v---------------------------------v--------+
|                        AI PROVIDER ABSTRACTION LAYER                              |
|  [Prompt Fencing + PII Scrubber] -> [Model Router (fast/deep/media)]              |
|  -> Adapters: [GeminiAdapter] | [LocalAmarAdapter (future)] | [DeterministicEval] |
+-----------------------------------------+-----------------------------------------+
                                          |
+-----------------------------------------v-----------------------------------------+
|                   PERSISTENCE PORT (BilimoraStorePort + Outbox)                   |
|   Primary: PostgreSQL (Cloud SQL + pgvector)   |   Optional Cache: Redis / Memory |
+-----------------------------------------------------------------------------------+
```

---

## 2. Ключевые подсистемы и контракты

### 2.1. AI Provider Abstraction Layer (`AiProviderPort`)
Заменяет прямой вызов `@google/genai` в `aiClient.ts` и `mediaAiService.ts` и устраняет игнорируемый параметр `_aiVersion`:
- **Единый интерфейс:**
  ```ts
  export type AiCapabilityTier = 'socratic_fast' | 'reasoning_deep' | 'media_image' | 'media_tts' | 'embedding';

  export interface AiProviderPort {
    readonly providerId: string;
    generateText(req: AiTextRequest): Promise<AiTextResponse>;
    generateStructured<T>(req: AiStructuredRequest<T>): Promise<T>;
    generateEmbedding?(text: string): Promise<number[]>;
    generateMedia?(req: AiMediaRequest): Promise<AiMediaResponse>;
  }
  ```
- **Model Registry:** маппит пользовательский выбор (`socratic_fast` / `reasoning_deep` / локальный эндпоинт) на реальные актуальные идентификаторы моделей через конфиг окружения (без захардкоженных строк внутри бизнес-логики).
- **Pre- & Post-Guards:**
  1. `piiScrubber`: вырезает/маскирует персональные данные несовершеннолетних до отправки во внешний LLM.
  2. `promptFencing`: изолирует ввод ученика тегами `<student_attempt>` и запрещает смену системных инструкций.
  3. `pedagogicalGuard`: блокирует прямой вывод ответа/канонической формулы, если не завершён этап самостоятельной гипотезы.

### 2.2. Discovery Lab Engine (Объединение Simulation Labs + Mental Simulation + Formula Builder)
Решает проблему разрыва между графиками (`SimulationLabsSection.tsx`) и текстовыми таблицами (`MentalSimulationTab.tsx`). Включает 5 обязательных стадий цикла первооткрывателя:
1. **Явление и вопрос любознательности:** вместо «Выучи $F = ma$» — проблемная ситуация («Почему пустая тележка разгоняется быстрее гружёной при том же усилии?»).
2. **Интерактивный стенд с контролируемым шумом измерений:** ученик меняет параметры ($F$, $m$, длину маятника $L$, температуру $T$), может *изолировать одну переменную* (Control-of-Variables Strategy), снимает серии точек с реалистичной погрешностью ($\pm 2\%$), строит график ($y$ от $x$, лог-масштаб) и выгружает таблицу наблюдений.
3. **Hypothesis Workspace:** ученик выбирает тип зависимости (прямая, обратная, квадратичная, корневая) и формулирует словесную гипотезу **до** показа формулы.
4. **Безопасный Formula Builder & Symbolic Verifier (`FormulaAstEngine`):**
   - Безопасный математический парсер/вычислитель (MathJS или собственный Shunting-Yard AST без `eval`/`Function`) проверяет кандидат-формулу ученика (например, `F = m + a` vs `F = m * a`):
     - **Численная проверка** по собственным измерениям ученика (MSE / относительная ошибка).
     - **Символическая эквивалентность** ($a = F/m \equiv F = m \cdot a$).
     - **Анализ размерностей** ($\text{Н} \stackrel{?}{=} \text{кг} \cdot \text{м}/\text{с}^2$).
     - **Контрпример из таблицы ученика:** если ученик ввёл `F = m + a`, система автоматически находит точку из его журнала (например, $m = 4\text{ кг}, a = 3\text{ м/с}^2 \Rightarrow F_{\text{гип}} = 7$, а измерено $12\text{ Н}$) и показывает расхождение.
5. **Проверка границ модели (Boundary Stress Test):** что будет при $m \to 0$, $v \to c$, больших углах маятника ($\theta > 15^\circ$), трении воздуха?

### 2.3. Universal Thinking Engine — переход к полным 9 модальностям
Консолидирует `universalThinkingEngine.ts` (5 модальностей) и `cognitiveService.ts` (10 навыков) в единую таксономию **9 модальностей мышления** (без выдуманных IQ-шкал):
1. **Abstract Thinking** — выделение инвариантов, перенос структуры задачи в другую область.
2. **Logical Thinking** — дедукция, индукция, проверка кванторов, поиск противоречий и необходимых/достаточных условий.
3. **Critical Thinking** — проверка источника, отделение факта от интерпретации, поиск логических ошибок и когнитивных искажений.
4. **Spatial Thinking** — ментальные повороты, сечения, проекции, 3D-кинематика (интеграция с 6-DoF стендом и SHIVA).
5. **Systems Thinking** — обратные связи, задержки, точки перегиба, каскадные эффекты.
6. **Analytical Thinking** *(добавляется явно)* — декомпозиция задачи, выделение значимых и шумовых параметров, факторный анализ.
7. **Creative Thinking** *(добавляется явно)* — дивергентный синтез, нестандартные способы измерения/моделирования, генерация альтернативных гипотез.
8. **Scientific Thinking** *(добавляется явно)* — изолированный контроль переменных (CVS), фальсифицируемость гипотезы, оценка погрешностей и границ применимости.
9. **Metacognition** *(выводится в полноценный контур)* — калибровка уверенности (Calibration Error: насколько уверенность ученика совпадает с реальной точностью), выбор стратегии до начала решения и анализ собственной ошибки («почему я так подумал?»).

**Измерение прогресса (Anti-Gaming):**
- Метрики строятся как **интервальные профили по наблюдаемым действиям** (доля самостоятельных выводов, число пройденных задач переноса, калибровка уверенности, повторяемость Error DNA), а не одноразовый балл.
- Для каждого показателя хранится `confidence` (низкая достоверность при малом числе задач) — защита от поспешных ярлыков.

### 2.4. Interest & Talent Discovery + Knowledge & Interest Graph (Part XVIII)
Объединяет академическую карту знаний с живыми интересами ученика:
- **Граф знаний (`knowledge_nodes`):** узлы тем, строгие связи `PREREQUISITE`, `EXPLAINS`, `CONTRADICTS_MISCONCEPTION`, привязанные реальные первоисточники и лабораторные эксперименты.
- **Граф интересов (`interest_nodes`):** теги жизненных интересов (космос, роботы, биология, игры, музыка, спорт, экология, рисование). Связи `MOTIVATES(interest -> knowledge_node)` позволяют подавать *ту же математику или физику* через точку любопытства ученика (например, второй закон Ньютона через ускорение марсохода, ракеты или баллистику мяча).
- **Анти-детерминистический профиль склонностей:** система фиксирует *текущие зоны высокой вовлечённости и успешного переноса*, явно предупреждая пользователя/родителя, что склонности меняются со временем и не являются приговором или диагнозом.

### 2.5. Educational Rest & Natural Learning Pace
Встроенный в ядро контур здоровья и естественного темпа (Part XVIII):
- Отслеживание длительности непрерывной когнитивной нагрузки (`sessionDurationMin`, падение точности + рост числа импульсивных ошибок).
- Мягкие рекомендации отдыха (пауза без геймификационного наказания: нет штрафов за пропущенный «стрик», вместо этого **«спокойный ритм и закрепление»**).
- Режим «Заметки любопытства без оценок» (Sandbox Curiosity Mode) — безопасное исследование вопросов вне экзаменов и рейтингов.

### 2.6. Внутренняя событийная шина (Domain Event Bus)
Заменяет разрозненные прямые записи в 8 файлов:
- События: `HypothesisEvaluated`, `FormulaVerified`, `SocraticTurnCompleted`, `ClaimVerified`, `QuizArgumentScored`, `RestBreakTaken`, `ShivaConceptExplored`.
- Подписчики асинхронно обновляют:
  1. Профиль 9 модальностей и Error DNA;
  2. Очередь интервального повторения SM-2 (`knowledgeDecay`);
  3. Рекомендации по интересам (`InterestGraphEngine`);
  4. Агрегаты родительского/учительского отчёта (без раскрытия приватных черновиков без согласия).

---

## 3. 9-слойная целевая архитектура SHIVA

Чтобы SHIVA не превращалась ни в «вторую независимую Bilimora», ни в бесконтрольный клиентский симулятор, она разделяется на 9 строгих слоёв:

| № | Слой | Ответственность | Где исполняется |
|---|---|---|---|
| 1 | **World & Environment** | Биомы, ресурсы, погода, день/ночь, геометрия препятствий | Сервер (истина состояния) + Клиент (интерполяция) |
| 2 | **Biology, Needs & Infection** | 10 потребностей, термобаланс, заражения, лечение | Серверная модель правил (валидирует тики/события) |
| 3 | **Perception & Sensors** | Луч зрения Архи, дистанция до ресурсов, хищников, воды | Детерминированный модуль `shivaPerception` |
| 4 | **Memory Subsystems** | Episodic, Semantic, Procedural, Spatial (с TTL и весами) | БД PostgreSQL (`shiva_memories`) |
| 5 | **Deliberative Planner** | Конечный/поведенческий автомат (Utility AI + 8-фазный цикл) | Клиентский loop с серверной проверкой ключевых переходов |
| 6 | **Crafting & Tech Progression** | Валидные рецепты, постройки, инвентарь (от топора до импульс-инструмента) | Серверный валидатор крафта (запрещает спавн вещей из ниоткуда) |
| 7 | **Bilimora Pedagogical Bridge** | Связывает события мира SHIVA с задачами Discovery Lab (напр. прочность, теплообмен костра, баллистика, экосистема волков/оленей) | `orchestrateArchiChat` + контекст SHIVA; **жёсткий дисклеймер: программная модель, без субъективного сознания** |
| 8 | **Auth-Scoped Sync & Snapshots** | Сохранение состояния по `userId`, версионирование, снапшоты | PostgreSQL + `shivaRoutes` без `'public'` fallback |
| 9 | **Three.js Presentation** | `ShivaWorldViewport`, `ShivaBodyViewport`, `ShivaBrainViewport` | Исключительно визуализация состояния (read-only от логики) |

---

## 4. Эволюция базы данных (PostgreSQL + опциональный Firestore/pgvector)

На основе `docs/DATABASE_MIGRATION_ARCHITECTURE.md` целевая БД расширяется с 6 до **12 основных таблиц** (все с внешними ключами `ON DELETE CASCADE` для гарантированного GDPR/детского удаления):
1. `users` + `minor_consents` (возрастная группа, статус согласия родителя, ID родителя/учителя).
2. `cognitive_profiles` (расширено под `interest_weights`, `confidence_calibration`, `learning_rhythm`).
3. `thinking_modalities` (все **9** модальностей + поле `confidence_level` + `evidence_count`).
4. `cognitive_capabilities` & `domain_events` (журнал событий вместо прямых перезаписей).
5. `development_programs` (30/90 дней с мягким ритмом без карательных стрик-штрафов).
6. `discovery_attempts` (сценарий, снятые измерения, гипотеза, AST формулы, вердикт контрпримеров).
7. `knowledge_nodes` & `knowledge_edges` + `user_interest_edges` (Граф знаний + Граф интересов).
8. `research_sessions` (для честных RCT/когортных сравнений с полем `cohort_assignment`).
9. `predictive_units` с расширением `pgvector` (`VECTOR(768/1536)`) вместо 128-словного массива.
10. `shiva_workspaces`, `shiva_memories`, `shiva_snapshots` (изоляция по `user_id`).
11. `audit_logs` (действия админа, экспорт, удаление аккаунта, срабатывания Minor Safety).
12. `quiz_rooms` *(Post-MVP)* — для реального классного режима через WebSockets.

---

## 5. Ключевые API-контракты (эволюция текущих роутов)

- `POST /api/v1/discovery/measure` — фиксирует измерение с контролируемым физическим шумом (сервер выдаёт точку на основе детерминированной модели + seeded/bounded noise, логирует эксперимент).
- `POST /api/v1/discovery/verify-formula` — прогоняет AST-парсер + проверку размерностей + поиск контрпримеров в журнале ученика; при провале возвращает только контрпример и Сократовский вопрос, скрывая формулу.
- `POST /api/v1/thinking/reflect` — фиксирует уверенность до/после и пересчитывает `Metacognition` (Calibration Score).
- `GET /api/v1/graph/personalized` — отдаёт подграф знаний, соединённый с узлами интересов ученика (`WHY_THIS_MATTERS`) и статусом владения.
- `POST /api/v1/shiva/command` — серверно-валидируемые команды мира (`craft`, `build`, `gather`, `reset`, `directive`) вместо слепого `sync` произвольного JSON.
- `POST /api/v1/minor/consent` & `GET /api/v1/minor/summary` — согласие родителя и сводка прогресса/времени отдыха без слива приватных черновиков ученика.

---

## 6. CI/CD, наблюдаемость и горизонтальное масштабирование

1. **Пайплайн CI (`.github/workflows/ci.yml`):**
   - Добавить `npm ci` с закоммиченным `package-lock.json`, `npm audit --audit-level=high`, `npm run lint`, `npm test`, **Vitest/Playwright smoke E2E** и проверку Docker-сборки.
2. **Инфраструктура деплоя:**
   - Убрать `vercel.json` (несовместим со stateful/WebSocket монолитом) либо вынести SPA на CDN/Vercel, а API (`server.ts`) в **Cloud Run / Fly.io / Kubernetes** с managed PostgreSQL (Cloud SQL) и Upstash/Redis для распределённого rate-limit и WebSocket pub/sub.
3. **Масштабирование и квотирование:**
   - Redis-backed rate limiting (вместо `Map` в памяти одного процесса).
   - Строгий бюджет токенов на пользователя/сессию, семантический кэш через `pgvector`, асинхронная очередь предгенерации и генерации презентаций/изображений.
