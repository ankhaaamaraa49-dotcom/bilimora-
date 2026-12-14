# Архитектура миграции хранилища BILIMORA на транзакционную БД

**Статус:** Детализированный технический проект Phase 3.3 (автоматическая миграция данных на текущем этапе не запускается; существующие контракты API и `firestore.rules` сохранены без изменений).

---

## 1. Текущая архитектура и причины ограничений

Серверное состояние Bilimora хранится в семи JSON-хранилищах, управляемых через `server/utils/atomicStore.ts`:

1. `.server_user_store.json` — учётные записи, хеши `scrypt`, роли (`user` / `admin`), тарифы, лимиты квот.
2. `.server_cognitive_store.json` — профили учеников, `humanFirst`, 10 когнитивных навыков, 7 категорий `errorDna`, `knowledgeDecay` (SM-2), `mirrorHistory`.
3. `.server_thinking_store.json` — 5 модальностей мышления (`abstract`, `critical`, `logical`, `spatial`, `systems`).
4. `.server_capabilities_store.json` — 7 когнитивных метрик (`abstraction`, `critical_reasoning`, `logical_inference`, `spatial_orientation`, `systems_synthesis`, `metacognitive_monitoring`, `problem_decomposition`) и истории.
5. `.server_programs_store.json` — программы развития 30 и 90 дней (ежедневные миссии, рефлексии, чекпоинты Дня 10/30/90).
6. `.server_research_store.json` — экспериментальные сессии `PreTest -> LearningPhase -> PostTest -> TransferTask`.
7. `.server_predictive_store.json` — кэш L1/L2 и предсгенерированные учебные единицы `PredictivePreGenerationEngine`.

### Ограничения локального файлового слоя при горизонтальном масштабировании:
- **Отсутствие распределённой блокировки:** при запуске `>= 2` экземпляров сервиса одновременный цикл *read → modify → renameSync* вызывает перезапись чужих изменений (*lost updates*).
- **Линейный рост сериализации:** каждая мутация переписывает весь JSON-файл целиком (`O(N_users)`), создавая нагрузку на диск и паузы Event Loop при тысячах активных учеников.
- **Эфемерность контейнерного диска:** без общего сетевого тома или управляемой БД рестарт/пересоздание инстанса приводит к потере локальных изменений.

---

## 2. Детальное сравнение целевых платформ БД

| Критерий | Вариант A: Cloud Firestore (`ai-studio-2689c986-f6aa-40a9-8ac2-c9f4e806f4fd`) | Вариант B: Cloud SQL (PostgreSQL 16) + Drizzle ORM |
|---|---|---|
| **Модель данных и соответствие** | Документно-ориентированная: текущие JSON-объекты профилей, модальностей и миссий переносятся почти 1:1. `firebase-blueprint.json` и `firestore.rules` уже описаны и протестированы. | Реляционная нормализованная схема с внешними ключами `ON DELETE CASCADE`, строгими `CHECK`-ограничениями и JSONB для вложенных массивов (`history`, `missions`). |
| **Безопасность и RBAC** | `firestore.rules` изолирует `/users/{userId}` и подколлекции по `request.auth.uid == userId`. Для серверного доступа через Firebase Admin SDK в production необходима корректно настроенная роль IAM сервисного аккаунта; альтернативно сервер может использовать транзакционный REST/SDK доступ. | Параметризованные запросы Drizzle ORM исключают SQL-инъекции; TLS + Cloud SQL Auth Proxy + Row-Level Security (`app.current_user_id`), строгая изоляция серверного пользователя. |
| **Конкурентные записи** | Лимит **~1 запись/сек на один документ**. Требует разнесения `profile`, `thinking_modalities`, `capabilities`, `programs` и `research_sessions` в отдельные подколлекции `/users/{uid}/...`. | Построчная блокировка `SELECT ... FOR UPDATE` + ACID MVCC легко обрабатывает десятки параллельных событий на одного пользователя и тысячи транзакций/сек по разным пользователям. |
| **Индексы и аналитика** | Требует явных композитных индексов (`firestore.indexes.json`) для выборок по `userId + createdAt` и админских агрегаций; расчёт глобальных метрик (`GET /api/research/report`) требует счётчиков или чтения коллекции. | Богатые B-tree и GIN-индексы + быстрые SQL-агрегации (`AVG`, `PERCENTILE_CONT`, `COUNT`) для когортного сравнения `socratic_bilimora` vs `direct_ai_control`. |
| **Целостность удаления (`DELETE /api/user/account`)** | Требует итеративного `WriteBatch` (до 500 операций на пакет) или `firestore.recursiveDelete()` + явной проверки остатков в `research_sessions`. | **Атомарная ACID-транзакция:** `DELETE FROM users WHERE id = $1` с `ON DELETE CASCADE` удаляет все связанные записи гарантированно и одномоментно. |
| **Масштабируемость и стоимость** | Автоматический шардинг и scale-to-zero, оплата за каждое чтение/запись (при частой телеметрии стоимость растёт линейно с событиями). | Scale-to-zero / пул соединений (`pg` + PgBouncer) + read-реплики; предсказуемая стоимость при высокой частоте фоновых событий (`record-event`, L1/L2 `hitCount`). |

### Архитектурная рекомендация
1. **Если приоритет — минимальное время запуска в текущей экосистеме Firebase:** **Firestore** с обязательным разбиением на подколлекции `/users/{uid}/thinking_modalities/{modId}`, `/users/{uid}/programs/{programType}`, `/users/{uid}/research_sessions/{sessionId}` и подтверждёнными правами сервисного аккаунта Admin SDK в целевом окружении.
2. **Рекомендуемый долгосрочный стандарт для продакшена (1 000+ активных учеников и аналитики):** **PostgreSQL (Cloud SQL) + Drizzle ORM**, благодаря истинному ACID, `ON DELETE CASCADE`, отсутствию лимита «1 запись/сек на документ» и быстрым SQL-агрегациям для `research/report` и `cognitive/export`.

---

## 3. Целевая схема и индексы (PostgreSQL + Firestore)

### 3.1. Реляционная схема PostgreSQL (Cloud SQL) + индексы

```sql
CREATE TABLE users (
  id                TEXT PRIMARY KEY,
  email             TEXT NOT NULL UNIQUE,
  name              TEXT NOT NULL,
  role              TEXT NOT NULL CHECK (role IN ('user', 'admin')),
  plan              TEXT NOT NULL CHECK (plan IN ('free', 'pro', 'ultra')),
  password_hash     TEXT,
  subscription_expires_at TIMESTAMPTZ,
  requests_today    INTEGER NOT NULL DEFAULT 0,
  last_date_str     DATE NOT NULL DEFAULT CURRENT_DATE,
  has_used_trial    BOOLEAN NOT NULL DEFAULT FALSE,
  version           INTEGER NOT NULL DEFAULT 1,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_active_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_users_email_lower ON users (LOWER(email));
CREATE INDEX idx_users_last_active ON users (last_active_at DESC);

CREATE TABLE cognitive_profiles (
  user_id           TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  personal_profile  JSONB NOT NULL,
  human_first       JSONB NOT NULL,
  skills            JSONB NOT NULL,
  error_dna         JSONB NOT NULL,
  knowledge_decay   JSONB NOT NULL DEFAULT '[]'::jsonb,
  mirror_history    JSONB NOT NULL DEFAULT '[]'::jsonb,
  version           INTEGER NOT NULL DEFAULT 1,
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_cognitive_skills_gin ON cognitive_profiles USING GIN (skills);

CREATE TABLE thinking_modalities (
  user_id           TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  modality_id       TEXT NOT NULL CHECK (modality_id IN ('abstract', 'critical', 'logical', 'spatial', 'systems')),
  level             SMALLINT NOT NULL CHECK (level BETWEEN 0 AND 100),
  tasks_attempted   INTEGER NOT NULL DEFAULT 0,
  tasks_mastered    INTEGER NOT NULL DEFAULT 0,
  invariant_accuracy SMALLINT NOT NULL DEFAULT 0,
  last_practiced_at TIMESTAMPTZ,
  version           INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY (user_id, modality_id)
);

CREATE TABLE cognitive_capabilities (
  user_id           TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  capability_id     TEXT NOT NULL,
  score             SMALLINT NOT NULL CHECK (score BETWEEN 0 AND 100),
  trend             TEXT NOT NULL CHECK (trend IN ('up', 'stable', 'down')),
  history           JSONB NOT NULL DEFAULT '[]'::jsonb,
  version           INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY (user_id, capability_id)
);

CREATE TABLE development_programs (
  user_id              TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  program_type         TEXT NOT NULL CHECK (program_type IN ('30_days', '90_days')),
  current_day          SMALLINT NOT NULL DEFAULT 1,
  completed_days_count SMALLINT NOT NULL DEFAULT 0,
  missions             JSONB NOT NULL,
  checkpoints          JSONB NOT NULL DEFAULT '[]'::jsonb,
  started_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  version              INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY (user_id, program_type)
);

CREATE TABLE research_sessions (
  id                   TEXT PRIMARY KEY,
  user_id              TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  topic_id             TEXT NOT NULL,
  topic_title          TEXT NOT NULL,
  method               TEXT NOT NULL CHECK (method IN ('socratic_bilimora', 'direct_ai_control')),
  pre_test_score       NUMERIC(5,2) NOT NULL,
  post_test_score      NUMERIC(5,2) NOT NULL,
  learning_gain_points NUMERIC(6,2) NOT NULL,
  transfer_solved      BOOLEAN NOT NULL DEFAULT FALSE,
  payload              JSONB NOT NULL,
  created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_research_user_created ON research_sessions (user_id, created_at DESC);
CREATE INDEX idx_research_method_topic ON research_sessions (method, topic_id);
```

### 3.2. Структура подколлекций и индексы Firestore (`ai-studio-2689c986-f6aa-40a9-8ac2-c9f4e806f4fd`)

- `/users/{userId}` — профиль учётной записи, роль, тариф, счётчик квоты (`User` из `firebase-blueprint.json`).
- `/users/{userId}/cognitive_profiles/primary` — агрегат `humanFirst`, `skills`, `errorDna`, `knowledgeDecay` (`CognitiveProfile` из `firebase-blueprint.json`).
- `/users/{userId}/thinking_modalities/{modalityId}` — раздельное хранение по 5 модальностям (исключает конкурентные перезаписи при параллельных циклах).
- `/users/{userId}/programs/{programType}` — отдельные документы `30_days` и `90_days`.
- `/users/{userId}/research_sessions/{sessionId}` — неизменяемые экспериментальные записи.
- **Композитные индексы (`firestore.indexes.json`):**
  - Collection group `research_sessions`: `(userId ASC, createdAt DESC)` и `(method ASC, createdAt DESC)`.
  - Collection `mirror_history`: `(userId ASC, createdAt DESC)`.

---

## 4. Транзакции и управление конкурентностью (Concurrency Control)

1. **Оптимистичная блокировка (Optimistic Concurrency Control):**
   - Каждая изменяемая сущность содержит монотонное поле `version`.
   - Запрос обновления выполняет `UPDATE ... SET ..., version = version + 1 WHERE user_id = $1 AND version = $expected_version`; при `rowCount === 0` операция повторяется с перечитыванием актуального состояния (до 3 попыток с jitter 10–30 мс).
2. **Транзакционная согласованность в `processUnifiedCognitiveLoop`:**
   - В PostgreSQL обновление модальностей (`thinking_modalities`), способностей (`cognitive_capabilities`) и метрики `independenceRatio` (`cognitive_profiles`) выполняется внутри одной ACID-транзакции (`db.transaction`) с предсказуемым порядком блокировки строк `ORDER BY table, user_id` для полного исключения deadlock.
   - В Firestore используется `db.runTransaction()` с чтением документов `primary` + `modalityDoc` перед записью.
3. **Идемпотентность критических мутаций:**
   - Эндпоинты записи эксперимента (`POST /api/research/record-session`) и завершения дня программы (`POST /api/programs/:type/complete-day`) используют детерминированный ключ `(user_id, program_type, day)` либо клиентский `idempotencyKey`, предотвращая дублирование при сетевых повторах.

---

## 5. Резервное копирование, восстановление и GDPR / User Lifecycle

### 5.1. Политика резервного копирования и проверки (Backup & Recovery Testing)
- **Текущий файловый слой (`atomicStore.ts`):** при записи создаётся снимок во временный файл с `fsyncSync`, ротируются до 5 `.bak`-копий в `.backups/`, выполняется автоматический fallback на валидную резервную копию при повреждении основного JSON, а функция `verifyLatestBackupIntegrity()` позволяет проверять читаемость и целостность снимков.
- **PostgreSQL (Cloud SQL):** автоматические ежедневные резервные копии (retention 14 дней) + непрерывное архивирование WAL для **Point-in-Time Recovery (PITR)** с RPO ≤ 5 минут и RTO ≤ 15 минут. Еженедельный автоматизированный тест восстановления в изолированный staging-инстанс с проверкой `COUNT(*)` и контрольных сумм таблиц.
- **Firestore:** расписание Cloud Scheduler → `gcloud firestore export` в защищённый бакет GCS (retention 30 дней, Customer-Managed / Google-Managed KMS) + периодическая проверка импорта в тестовую БД.

### 5.2. Гарантии сохранения `/api/user/export` и каскадного `DELETE /api/user/account`
- **`GET /api/user/export`:** реализован поверх единого метода порта `BilimoraStorePort.getExportBundle(userKeys)`, объединяющего данные из всех подсистем (`account`, `cognitiveProfile`, `thinkingModalities`, `cognitiveCapabilities`, `programs`, `researchSessions`) в единый JSON без утечки `passwordHash`.
- **`DELETE /api/user/account`:**
  - В PostgreSQL выполняется `DELETE FROM users WHERE id = $1 OR LOWER(email) = LOWER($2)` внутри транзакции — внешние ключи `ON DELETE CASCADE` гарантируют каскадное удаление всех профилей, модальностей, программ и научных сессий без остаточных записей.
  - В Firestore используется `bulkWriter` / `recursiveDelete` для `/users/{userId}` + пакетное удаление по `email` (legacy-ключи) с повторной проверкой `0 documents remaining` перед возвратом `{ success: true, deleted: true }` и очисткой cookie сессии.

---

## 6. Целевой порт хранилища (`BilimoraStorePort`) и поэтапная миграция без простоев

```ts
export interface BilimoraStorePort {
  getUserById(userId: string): Promise<StoredUser | null>;
  upsertUser(user: StoredUser): Promise<void>;
  getCognitiveBundle(userKeys: string[]): Promise<ExportedCognitiveBundle>;
  runInTransaction<T>(fn: (tx: StoreTransaction) => Promise<T>): Promise<T>;
  deleteAccountCascade(userKeys: string[]): Promise<boolean>;
}
```

### План переключения без простоев (Zero-Downtime Migration):
1. **Этап 1 — Абстракция и `STORAGE_MODE=dual_write`:** маршруты (`authRoutes`, `cognitiveRoutes`, `researchAndKnowledgeRoutes`) работают через `BilimoraStorePort`. Основное чтение остаётся на `atomicStore`, записи асинхронно дублируются в целевую БД с счётчиком расхождений.
2. **Этап 2 — Идемпотентный Backfill и сверка контрольных сумм:** пакетный перенос существующих пользователей и нормализация ключей (`email.toLowerCase()`), сверка `usersCount`, `completedDaysCount`, `independenceRatio` и `researchSessions.length`.
3. **Этап 3 — Канареечное переключение чтений (`STORAGE_MODE=db_primary`):** перевод чтений 10% → 50% → 100% трафика на целевую БД с мониторингом p95 задержек, ошибок транзакций и проверкой `/api/ready`.
4. **Этап 4 — Вывод JSON-файлов из эксплуатации:** после 7 суток без расхождений локальный файловый слой отключается; в оперативной памяти каждого инстанса остаётся только кэш L1/L2 `PredictivePreGenerationEngine` с периодической синхронизацией.
