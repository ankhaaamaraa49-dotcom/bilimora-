# BILIMORA — PHASE 4: Production Deployment & Security Verification Report

**Дата проверки:** 2026-12-11  
**Итоговый статус:** **66/66 тестов пройдены**, `eslint` и `tsc --noEmit` — **0 ошибок**, production bundle собран чисто, нагрузочные испытания пройдены без 5xx и без утечек памяти.

---

## 1. Проверка 8 пунктов готовности к Production

| № | Проверяемый блок | Результаты и подтверждённые защиты | Статус |
|---|---|---|---|
| 1 | **Реальные сценарии авторизации** | Проверены регистрация (`/api/auth/register`), подтверждение пароля, проверка сложности, блокировка входа неподтверждённого email (`403 EMAIL_NOT_VERIFIED`), активация по 6-значному коду и по одноразовой ссылке `?verifyToken=`, вход по паролю, вход по Email OTP (`/api/auth/send-code` + `/api/auth/verify-code`), Google OAuth с минимальными OIDC scopes (`openid`, `email`, `profile`) и явным дозапросом Gmail. | ПРОВЕРЕНО |
| 2 | **Защита сессий** | Сессии хранятся в подписанных HMAC-SHA256 `HttpOnly`-cookie (`SameSite=None; Secure; Partitioned` на HTTPS/prod), защита от подделки и истечения срока, блокировка межсайтовых CSRF-запросов (`Origin`/`Referer`/`Sec-Fetch-Site`), изоляция гостевых сессий и строгая проверка IDOR (`401`/`403`) и прав администратора. | ПРОВЕРЕНО |
| 3 | **Привязка Google к существующему Email** | Вход через Google на подтверждённый email привязывает провайдер `'google'` и `googleSub` к существующей учётной записи без дубликатов. При подтверждении ранее **неподтверждённого** аккаунта через Google сбрасывается старый неподтверждённый `passwordHash` и повышается `tokenVersion` (защита от pre-hijacking). Поддерживается опциональный фильтр корпоративных доменов `GOOGLE_ALLOWED_DOMAINS`. | ПРОВЕРЕНО |
| 4 | **Восстановление пароля и отзыв старых сессий** | `/api/auth/forgot-password` не раскрывает наличие email в базе; `/api/auth/reset-password` и `/api/auth/set-password` принимают одноразовый код или подписанный `resetToken`, хешируют новый пароль (`scrypt` `N=16384`) и увеличивают `tokenVersion += 1`. Проверено: прежние cookie других устройств немедленно отклоняются (`/api/auth/session` → `authenticated: false`). | ПРОВЕРЕНО |
| 5 | **Ограничения OTP** | CSPRNG 6 цифр, хранение только в HMAC-SHA256-дайджестах, TTL 10 минут (15 мин для verify/reset), cooldown 60 сек на повторную отправку (`429 RESEND_COOLDOWN`), аннулирование challenge после 5 неверных попыток, строгая одноразовость кода и ссылки, лимитирование по `IP + email`, отсутствие возврата кода в HTTP-ответах. | ПРОВЕРЕНО |
| 6 | **Работа при высокой нагрузке** | Выполнено нагрузочное и стресс-тестирование (`scripts/benchmarkPerformance.ts`): 100 конкурентных запросов (`300/300 OK`, `204 req/s`), 250 конкурентных запросов (`500/500 OK`, `572.2 req/s`), всплеск `330` запросов с одного IP (`300` пропущено, `30` ограничено `429`, `0` ошибок `5xx`), 50 отсечений circuit breaker за `0.50 мс`, 5-волновый soak-тест (`500/500 OK`, прирост heap всего `+0.74 MB`). | ПРОВЕРЕНО |
| 7 | **Логи и мониторинг ошибок** | Устранена ошибка захвата группы в `sanitizeLogMessage()` — теперь `password=`, `key=`, `token=`, `verifyToken=`, `resetToken=`, `AIza...`, `re_...`, `blm.*`, `blma.*` и `Bearer ...` полностью редактируются до записи в логи. `globalErrorHandler` передаёт все необработанные `5xx` в `trackErrorEvent` и структурированные JSON-логи, доступные через admin-защищённый `/api/admin/telemetry`. | ПРОВЕРЕНО |
| 8 | **Подготовка к Production Deployment** | Настроен `NODE_ENV=production` startup-валидатор (`SERVER_SECRET >= 32`, строгий `CORS_ORIGIN`, предупреждение об `ADMIN_SECRET` / `GEMINI_API_KEY`), нативный запуск `node server.ts` на Node v22 проверен, проверено отсутствие серверных секретов в `dist/`, подготовлены не-root multi-stage `Dockerfile` + `.dockerignore` + healthcheck `/readyz` и graceful shutdown `SIGTERM`/`SIGINT` с flush всех хранилищ. | ГОТОВО |

---

## 2. Пошаговый чеклист перед публикацией в Production

1. **Обязательные переменные окружения (на сервере, не в Git):**
   - `NODE_ENV=production`
   - `SERVER_SECRET` (минимум 32 случайных символа, например `openssl rand -hex 32`)
   - `ADMIN_EMAIL` (по умолчанию `ankhaaamaraa49@gmail.com`)
   - `ADMIN_SECRET` (минимум 16 надёжных символов, если нужен вход администратора по паролю)
   - `CORS_ORIGIN` (точные HTTPS-домены через запятую; wildcard `*` в production отклоняется при старте)
   - `APP_BASE_URL` (публичный URL приложения для ссылок активации и сброса пароля)
   - `GEMINI_API_KEY` (серверный ключ Gemini)
   - `BILIMORA_DATA_DIR` (путь к постоянному volume, например `/app/data`)
2. **Включение реальной доставки Email (OTP, подтверждение регистрации, сброс пароля):**
   - **Вариант A (Resend):** `RESEND_API_KEY` + `EMAIL_FROM`
   - **Вариант B (SMTP):** `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`
   - Опционально: `REQUIRE_EMAIL_VERIFICATION=true`
3. **Firebase Console & Google OAuth:**
   - Добавить все production и preview домены в **Firebase Console → Authentication → Settings → Authorized domains**.
   - При необходимости корпоративного доступа задать `GOOGLE_ALLOWED_DOMAINS`.
4. **Запуск и health-пробы:**
   - Сборка: `npm run build`
   - Старт: `npm start` (`node server.ts`) или `docker build` по приложенному `Dockerfile`
   - Liveness: `GET /healthz` (`200 OK`)
   - Readiness: `GET /readyz` (`200 ready`, `503 not_ready` при остановке или ошибке диска)
