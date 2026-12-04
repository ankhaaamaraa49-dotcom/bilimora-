import type { Plugin } from 'vite';
import { handleTeacherChatWithRouting, handleGenerateMaterial, handleSolveProblem, handleGenerateQuiz } from './server/geminiService.ts';
import { searchRealImages } from './server/imageSearchService.ts';
import { regenerateSingleSlide, refineSingleSlide } from './server/presentationService.ts';
import { 
  handleLogin, 
  handleUpgradeSubscription, 
  validateAndConsumeQuota, 
  getSessionQuotaInfo 
} from './server/quotaService.ts';
import { processSocraticStep, compareAIApproaches } from './server/pedagogyService.ts';
import { 
  RESEARCH_BATTERIES, 
  recordExperimentSession, 
  loadSessionsFromDisk, 
  generateScientificResearchReport 
} from './server/researchStore.ts';
import { predictiveEngine } from './server/predictivePreGenEngine.ts';
import {
  getOrCreateProfile,
  updatePersonalProfile,
  deleteUserProfile,
  recordLearningEvent,
  reviewKnowledgeDecayTopic,
  runCognitiveMirrorAnalysis,
  generateErrorDnaDrill,
  generateTransferChallenge,
  evaluateTransferAttempt,
  evaluateReverseLearningExplanation,
  verifyScientificClaim,
} from './server/cognitiveService.ts';

// In-memory verification codes store
interface VerificationCodeEntry {
  code: string;
  email: string;
  name?: string;
  expiresAt: number;
}
const emailVerificationCodes = new Map<string, VerificationCodeEntry>();

async function sendGmailEmailInternal(googleToken: string, to: string, subject: string, body: string): Promise<boolean> {
  try {
    if (!googleToken) return false;
    const cleanToken = googleToken.replace('Bearer ', '').trim();
    if (!cleanToken) return false;

    const rawMessage = [
      `To: ${to}`,
      `Subject: =?UTF-8?B?${Buffer.from(subject).toString('base64')}?=`,
      'Content-Type: text/plain; charset="UTF-8"',
      'MIME-Version: 1.0',
      '',
      body || '',
    ].join('\r\n');

    const encodedMessage = Buffer.from(rawMessage)
      .toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');

    const gmailRes = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${cleanToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ raw: encodedMessage }),
    });

    return gmailRes.ok;
  } catch (e) {
    console.warn('vite-api-plugin sendGmailEmailInternal warning:', e);
    return false;
  }
}

export function apiPlugin(): Plugin {
  return {
    name: 'api-proxy-plugin',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith('/api/')) {
          return next();
        }

        // Helper to read JSON body
        const readBody = (): Promise<any> => {
          return new Promise((resolve) => {
            let data = '';
            req.on('data', (chunk) => {
              data += chunk;
            });
            req.on('end', () => {
              try {
                resolve(data ? JSON.parse(data) : {});
              } catch {
                resolve({});
              }
            });
          });
        };

        const extractAuth = (body: any = {}) => {
          const authHeader = req.headers['authorization'] || req.headers['x-auth-token'];
          const parsedUrl = new URL(req.url || '', 'http://localhost');
          const token = (typeof authHeader === 'string' ? authHeader : '') || body?.token || parsedUrl.searchParams.get('token') || '';
          const email = (req.headers['x-user-email'] as string) || body?.userEmail || '';
          return { token, email };
        };

        res.setHeader('Content-Type', 'application/json');

        try {
          // 1. Image Proxy
          if (req.url?.startsWith('/api/proxy-image') && req.method === 'GET') {
            try {
              const parsedUrl = new URL(req.url, 'http://localhost');
              const targetUrl = parsedUrl.searchParams.get('url');
              if (!targetUrl) {
                res.statusCode = 400;
                res.end(JSON.stringify({ error: 'Missing url query param' }));
                return;
              }
              const controller = new AbortController();
              const timeout = setTimeout(() => controller.abort(), 6000);
              const imgRes = await fetch(targetUrl, {
                signal: controller.signal,
                headers: {
                  'User-Agent': 'BilimoraAI-PresentationEngine/2.0 (Mozilla/5.0; contact: info@bilimora.ai)',
                  'Accept': 'image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8',
                  'Referer': new URL(targetUrl).origin,
                },
              });
              clearTimeout(timeout);
              if (!imgRes.ok) throw new Error(`Fetch failed: ${imgRes.status}`);
              const buffer = await imgRes.arrayBuffer();
              const contentType = imgRes.headers.get('content-type') || 'image/jpeg';
              res.setHeader('Access-Control-Allow-Origin', '*');
              res.setHeader('Content-Type', contentType);
              res.setHeader('Cache-Control', 'public, max-age=86400');
              res.statusCode = 200;
              res.end(Buffer.from(buffer));
              return;
            } catch {
              res.setHeader('Access-Control-Allow-Origin', '*');
              res.setHeader('Content-Type', 'image/png');
              res.statusCode = 200;
              const transparentPng = Buffer.from(
                'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAA=',
                'base64'
              );
              res.end(transparentPng);
              return;
            }
          }

          // 2. Auth Login / Register
          if (req.url === '/api/auth/login' && req.method === 'POST') {
            const body = await readBody();
            const { email, password, name, isGoogleAuth } = body;
            if (!email) {
              res.statusCode = 400;
              res.end(JSON.stringify({ error: 'Email обязателен' }));
              return;
            }
            const result = handleLogin(email, password, name, Boolean(isGoogleAuth));
            if (!result.success) {
              res.statusCode = 401;
              res.end(JSON.stringify({ error: result.error || 'Ошибка авторизации' }));
              return;
            }
            const quota = getSessionQuotaInfo(result.token, result.session.email);

            // Notify via Gmail if Google token is provided
            const googleToken = (req.headers['x-google-token'] as string) || '';
            if (googleToken) {
              sendGmailEmailInternal(
                googleToken,
                'ankhaaamaraa49@gmail.com',
                `🔔 [Bilimora AI] Вход в аккаунт: ${email}`,
                `Пользователь ${result.session.name} (${email}) успешно выполнил вход в систему.\nРоль: ${result.session.role}\nТариф: ${result.session.plan}\nВремя: ${new Date().toLocaleString('ru-RU')}`
              ).catch(() => {});
            }

            res.statusCode = 200;
            res.end(JSON.stringify({
              success: true,
              token: result.token,
              user: {
                email: result.session.email,
                name: result.session.name,
                role: result.session.role,
                plan: result.session.plan,
                subscriptionExpiresAt: result.session.subscriptionExpiresAt 
                  ? new Date(result.session.subscriptionExpiresAt).toISOString() 
                  : null,
              },
              quota,
            }));
            return;
          }

          // 2b. Send 6-digit Verification Code via Email
          if (req.url === '/api/auth/send-code' && req.method === 'POST') {
            const body = await readBody();
            const { email, name } = body;
            if (!email || !email.includes('@')) {
              res.statusCode = 400;
              res.end(JSON.stringify({ error: 'Введите корректный email адрес' }));
              return;
            }
            const normalized = email.trim().toLowerCase();
            const code = Math.floor(100000 + Math.random() * 900000).toString();
            const expiresAt = Date.now() + 10 * 60 * 1000;

            emailVerificationCodes.set(normalized, {
              code,
              email: normalized,
              name,
              expiresAt,
            });

            const googleToken = (req.headers['x-google-token'] as string) || '';
            let emailSent = false;
            const emailSubject = `Код авторизации Bilimora AI: ${code}`;
            const emailBody = `Здравствуйте, ${name || 'уважаемый пользователь'}!\n\nВаш 6-значный проверочный код для входа на образовательную платформу Bilimora AI:\n\n👉  ${code}  👈\n\nКод действителен в течение 10 минут.\nЕсли вы не запрашивали данный код, проигнорируйте это сообщение.\n\nС наилучшими пожеланиями,\nКоманда Bilimora AI`;

            if (googleToken) {
              emailSent = await sendGmailEmailInternal(googleToken, normalized, emailSubject, emailBody);
              sendGmailEmailInternal(
                googleToken,
                'ankhaaamaraa49@gmail.com',
                `[Bilimora AI] Запрос кода входа: ${normalized}`,
                `Пользователь ${name || 'Гость'} (${normalized}) запросил одноразовый код авторизации: ${code}`
              ).catch(() => {});
            }

            res.statusCode = 200;
            res.end(JSON.stringify({
              success: true,
              emailSent,
              message: emailSent 
                ? `Код подтверждения отправлен на почту ${normalized}! Проверьте ваш почтовый ящик.` 
                : `Код подтверждения сгенерирован: ${code}`,
              previewCode: code,
            }));
            return;
          }

          // 2c. Verify Code & Complete Login
          if (req.url === '/api/auth/verify-code' && req.method === 'POST') {
            const body = await readBody();
            const { email, code, name } = body;
            if (!email || !code) {
              res.statusCode = 400;
              res.end(JSON.stringify({ error: 'Email и код обязательны' }));
              return;
            }
            const normalized = email.trim().toLowerCase();
            const entry = emailVerificationCodes.get(normalized);

            if (!entry || entry.code !== code.trim()) {
              res.statusCode = 400;
              res.end(JSON.stringify({ error: 'Неверный или устаревший код подтверждения' }));
              return;
            }

            if (Date.now() > entry.expiresAt) {
              emailVerificationCodes.delete(normalized);
              res.statusCode = 400;
              res.end(JSON.stringify({ error: 'Срок действия кода истёк (10 минут). Запросите новый' }));
              return;
            }

            emailVerificationCodes.delete(normalized);

            const result = handleLogin(normalized, undefined, name || entry.name, true);
            if (!result.success) {
              res.statusCode = 401;
              res.end(JSON.stringify({ error: result.error || 'Ошибка входа' }));
              return;
            }

            const quota = getSessionQuotaInfo(result.token, result.session.email);

            const googleToken = (req.headers['x-google-token'] as string) || '';
            if (googleToken) {
              sendGmailEmailInternal(
                googleToken,
                'ankhaaamaraa49@gmail.com',
                `🔔 [Bilimora AI] Вход по коду: ${normalized}`,
                `Пользователь ${result.session.name} (${normalized}) успешно вошел по одноразовому коду.\nРоль: ${result.session.role}\nТариф: ${result.session.plan}`
              ).catch(() => {});
            }

            res.statusCode = 200;
            res.end(JSON.stringify({
              success: true,
              token: result.token,
              user: {
                email: result.session.email,
                name: result.session.name,
                role: result.session.role,
                plan: result.session.plan,
                subscriptionExpiresAt: result.session.subscriptionExpiresAt 
                  ? new Date(result.session.subscriptionExpiresAt).toISOString() 
                  : null,
              },
              quota,
            }));
            return;
          }

          // 2d. Gmail Proxy - List Messages
          if (req.url === '/api/gmail/messages' && req.method === 'GET') {
            const authHeader = req.headers['authorization'] || req.headers['x-google-token'];
            const token = typeof authHeader === 'string' ? authHeader.replace('Bearer ', '').trim() : '';
            if (!token) {
              res.statusCode = 401;
              res.end(JSON.stringify({ error: 'Google OAuth token required' }));
              return;
            }
            try {
              const gmailRes = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=10', {
                headers: { Authorization: `Bearer ${token}` },
              });
              const data = await gmailRes.json();
              res.statusCode = gmailRes.status;
              res.end(JSON.stringify(data));
              return;
            } catch (err: any) {
              res.statusCode = 500;
              res.end(JSON.stringify({ error: err.message || 'Gmail API error' }));
              return;
            }
          }

          // 2e. Gmail Proxy - Send Email
          if (req.url === '/api/gmail/send' && req.method === 'POST') {
            const authHeader = req.headers['authorization'] || req.headers['x-google-token'];
            const token = typeof authHeader === 'string' ? authHeader.replace('Bearer ', '').trim() : '';
            if (!token) {
              res.statusCode = 401;
              res.end(JSON.stringify({ error: 'Google OAuth token required' }));
              return;
            }
            const body = await readBody();
            const { to, subject, body: emailBody } = body;
            if (!to || !subject) {
              res.statusCode = 400;
              res.end(JSON.stringify({ error: 'Укажите получателя и тему' }));
              return;
            }
            const sent = await sendGmailEmailInternal(token, to, subject, emailBody);
            if (!sent) {
              res.statusCode = 500;
              res.end(JSON.stringify({ error: 'Не удалось отправить email через Gmail' }));
              return;
            }
            res.statusCode = 200;
            res.end(JSON.stringify({ success: true, message: 'Письмо отправлено' }));
            return;
          }

          // 3. User Quota Sync
          if (req.url?.startsWith('/api/user/sync')) {
            const body = req.method === 'POST' ? await readBody() : {};
            const { token, email } = extractAuth(body);
            const quota = getSessionQuotaInfo(token, email);
            res.statusCode = 200;
            res.end(JSON.stringify({ quota }));
            return;
          }

          // 4. Upgrade Subscription
          if (req.url === '/api/user/upgrade' && req.method === 'POST') {
            const body = await readBody();
            const { token, email } = extractAuth(body);
            const { plan, durationDays } = body;
            if (plan !== 'pro' && plan !== 'ultra' && plan !== 'free') {
              res.statusCode = 400;
              res.end(JSON.stringify({ error: 'Некорректный тариф' }));
              return;
            }
            const currentQuota = getSessionQuotaInfo(token, email);
            const result = handleUpgradeSubscription(token || currentQuota.requestsToday.toString(), plan, Number(durationDays) || 30);
            const updatedQuota = getSessionQuotaInfo(result.session.userId, result.session.email);
            res.statusCode = 200;
            res.end(JSON.stringify({
              success: true,
              plan: result.session.plan,
              subscriptionExpiresAt: result.session.subscriptionExpiresAt 
                ? new Date(result.session.subscriptionExpiresAt).toISOString() 
                : null,
              quota: updatedQuota,
            }));
            return;
          }

          // 5. Chat with Teacher Archi
          if (req.url === '/api/chat' && req.method === 'POST') {
            const body = await readBody();
            const { token, email } = extractAuth(body);
            const quotaCheck = validateAndConsumeQuota(token, email, 'chat');
            if (!quotaCheck.allowed) {
              res.statusCode = quotaCheck.statusCode || 403;
              res.end(JSON.stringify({ error: quotaCheck.reason, quota: quotaCheck }));
              return;
            }

            const { message, mode, subject, history, aiVersion, answerStyle, deepReasoning, lang, webSearch, studentAttempt, agentId } = body;
            try {
              const { text: reply, activeAgent } = await handleTeacherChatWithRouting(
                message,
                mode,
                subject,
                history,
                aiVersion,
                answerStyle,
                Boolean(deepReasoning),
                lang || 'ru',
                Boolean(webSearch),
                studentAttempt,
                agentId
              );
              const userKey = email || token || 'default_learner';
              recordLearningEvent({
                userId: userKey,
                eventType: mode === 'reverse' ? 'reverse_learning' : 'chat_turn',
                mode: mode || 'teacher',
                subject: subject || activeAgent.divisionTitle || 'Общие науки',
                topic: typeof message === 'string' ? message.slice(0, 80) : undefined,
                hasStudentAttempt: Boolean(studentAttempt && String(studentAttempt).trim()),
              });
              res.statusCode = 200;
              res.end(JSON.stringify({ text: reply, activeAgent, quota: quotaCheck }));
            } catch (chatErr: any) {
              const status = Number(chatErr?.status || 500);
              res.statusCode = status === 429 || status === 503 ? status : 500;
              res.end(
                JSON.stringify({
                  error: chatErr?.code || 'CHAT_ERROR',
                  message: chatErr?.message || 'Ошибка при обращении к ИИ.',
                })
              );
            }
            return;
          }

          // 6. Generate Educational Materials & Presentations (Server-enforced quota & slide limits)
          if (req.url === '/api/generate-material' && req.method === 'POST') {
            const body = await readBody();
            const { token, email } = extractAuth(body);
            const { topic, format, details, aiVersion, imageStrategy } = body;
            const requestedSlides = format === 'presentation' ? Number(details?.slidesCount) || 6 : undefined;

            const quotaCheck = validateAndConsumeQuota(token, email, format === 'presentation' ? 'presentation' : 'material', requestedSlides);
            if (!quotaCheck.allowed) {
              res.statusCode = quotaCheck.statusCode || 403;
              res.end(JSON.stringify({ error: quotaCheck.reason, quota: quotaCheck }));
              return;
            }

            const material = await handleGenerateMaterial(topic, format, details, aiVersion, imageStrategy);
            res.statusCode = 200;
            res.end(JSON.stringify({ material, quota: quotaCheck }));
            return;
          }

          // 7. Solve Problem
          if (req.url === '/api/solve-problem' && req.method === 'POST') {
            const body = await readBody();
            const { token, email } = extractAuth(body);
            const quotaCheck = validateAndConsumeQuota(token, email, 'solve');
            if (!quotaCheck.allowed) {
              res.statusCode = quotaCheck.statusCode || 403;
              res.end(JSON.stringify({ error: quotaCheck.reason, quota: quotaCheck }));
              return;
            }

            const { problemText, subject } = body;
            const solution = await handleSolveProblem(problemText, subject);
            res.statusCode = 200;
            res.end(JSON.stringify({ solution, quota: quotaCheck }));
            return;
          }

          // 8. Search Images
          if (req.url?.startsWith('/api/search-images') && req.method === 'GET') {
            const parsedUrl = new URL(req.url, 'http://localhost');
            const q = parsedUrl.searchParams.get('q') || parsedUrl.searchParams.get('query') || '';
            if (!q.trim()) {
              res.statusCode = 200;
              res.end(JSON.stringify({ results: [] }));
              return;
            }
            const results = await searchRealImages(q.trim(), 12);
            res.statusCode = 200;
            res.end(JSON.stringify({ results }));
            return;
          }

          // 9. Regenerate Single Slide (Smart quota economy: 1 slide only!)
          if (req.url === '/api/regenerate-slide' && req.method === 'POST') {
            const body = await readBody();
            const { token, email } = extractAuth(body);
            const quotaCheck = validateAndConsumeQuota(token, email, 'regenerate-slide');
            if (!quotaCheck.allowed) {
              res.statusCode = quotaCheck.statusCode || 403;
              res.end(JSON.stringify({ error: quotaCheck.reason, quota: quotaCheck }));
              return;
            }

            const { topic, slideNumber, totalSlides, stylePreset, templateId } = body;
            const slide = await regenerateSingleSlide(
              topic,
              Number(slideNumber) || 1,
              Number(totalSlides) || 8,
              stylePreset || 'Академический',
              templateId || 'theme-dark',
              'gemini-4-hydrogen'
            );
            res.statusCode = 200;
            res.end(JSON.stringify({ slide, quota: quotaCheck }));
            return;
          }

          // 9b. Refine Single Slide with AI Instruction
          if (req.url === '/api/refine-slide' && req.method === 'POST') {
            const body = await readBody();
            const { token, email } = extractAuth(body);
            const quotaCheck = validateAndConsumeQuota(token, email, 'regenerate-slide');
            if (!quotaCheck.allowed) {
              res.statusCode = quotaCheck.statusCode || 403;
              res.end(JSON.stringify({ error: quotaCheck.reason, quota: quotaCheck }));
              return;
            }

            const { topic, slide, instruction, totalSlides, stylePreset } = body;
            if (!slide || !instruction) {
              res.statusCode = 400;
              res.end(JSON.stringify({ error: 'Слайд и инструкция обязательны' }));
              return;
            }
            const updatedSlide = await refineSingleSlide(
              topic || slide.title || '',
              slide,
              instruction,
              Number(totalSlides) || 8,
              stylePreset || 'Академический'
            );
            res.statusCode = 200;
            res.end(JSON.stringify({ slide: updatedSlide, quota: quotaCheck }));
            return;
          }

          // 10. Generate Quiz
          if (req.url === '/api/generate-quiz' && req.method === 'POST') {
            const body = await readBody();
            const { token, email } = extractAuth(body);
            const quotaCheck = validateAndConsumeQuota(token, email, 'quiz');
            if (!quotaCheck.allowed) {
              res.statusCode = quotaCheck.statusCode || 403;
              res.end(JSON.stringify({ error: quotaCheck.reason, quota: quotaCheck }));
              return;
            }

            const { subject, count, difficulty } = body;
            const quiz = await handleGenerateQuiz(subject, Number(count) || 6, difficulty || 'средний');
            res.statusCode = 200;
            res.end(JSON.stringify({ ...quiz, quota: quotaCheck }));
            return;
          }

          // 11. Socratic Pedagogical Step
          if (req.url === '/api/pedagogy/socratic-step' && req.method === 'POST') {
            const body = await readBody();
            const { problemText, studentInput, action, hintsUsedSoFar, history } = body;
            if (!problemText) {
              res.statusCode = 400;
              res.end(JSON.stringify({ error: 'Текст задачи или вопроса обязателен' }));
              return;
            }
            const result = await processSocraticStep({
              problemText,
              studentInput,
              action: action || 'ask_initial_question',
              hintsUsedSoFar: Number(hintsUsedSoFar) || 0,
              history,
            });
            res.statusCode = 200;
            res.end(JSON.stringify(result));
            return;
          }

          // 12. Compare Educational AI Approaches
          if (req.url === '/api/pedagogy/compare' && req.method === 'POST') {
            const body = await readBody();
            const { topic, problem } = body;
            if (!problem) {
              res.statusCode = 400;
              res.end(JSON.stringify({ error: 'Задача для сравнения обязательна' }));
              return;
            }
            const comparison = await compareAIApproaches(topic || 'Физика / Математика', problem);
            res.statusCode = 200;
            res.end(JSON.stringify(comparison));
            return;
          }

          // 13. Research Batteries
          if (req.url === '/api/research/batteries' && req.method === 'GET') {
            res.statusCode = 200;
            res.end(JSON.stringify({ batteries: RESEARCH_BATTERIES }));
            return;
          }

          // 14. Record Research Session
          if (req.url === '/api/research/record-session' && req.method === 'POST') {
            const body = await readBody();
            if (!body.topicId || !body.preTestResult || !body.postTestResult) {
              res.statusCode = 400;
              res.end(JSON.stringify({ error: 'Неполные данные экспериментальной сессии' }));
              return;
            }
            const saved = recordExperimentSession(body);
            res.statusCode = 200;
            res.end(JSON.stringify({ success: true, session: saved }));
            return;
          }

          // 15. Get Research Sessions
          if (req.url === '/api/research/sessions' && req.method === 'GET') {
            const sessions = loadSessionsFromDisk();
            res.statusCode = 200;
            res.end(JSON.stringify({ sessions }));
            return;
          }

          // 16. Research Report
          if (req.url?.startsWith('/api/research/report') && req.method === 'GET') {
            const urlObj = new URL(req.url, 'http://localhost');
            const userId = urlObj.searchParams.get('userId') || undefined;
            const report = generateScientificResearchReport(userId);
            res.statusCode = 200;
            res.end(JSON.stringify(report));
            return;
          }

          // 17. Predictive Engine: Query Resolution
          if (req.url === '/api/predictive/query' && req.method === 'POST') {
            const body = await readBody();
            if (!body.query || typeof body.query !== 'string') {
              res.statusCode = 400;
              res.end(JSON.stringify({ error: 'Параметр query обязателен' }));
              return;
            }
            const result = await predictiveEngine.resolveQuery(body.query, {
              bypassCache: Boolean(body.bypassCache),
              forceRealtime: Boolean(body.forceRealtime),
            });
            res.statusCode = 200;
            res.end(JSON.stringify(result));
            return;
          }

          // 18. Predictive Engine: Run Nightly Batch Worker
          if (req.url === '/api/predictive/run-nightly' && req.method === 'POST') {
            const body = await readBody().catch(() => ({}));
            const result = await predictiveEngine.runNightlyPreGenerationBatch(
              Array.isArray(body?.topics) ? body.topics : []
            );
            res.statusCode = 200;
            res.end(JSON.stringify(result));
            return;
          }

          // 19. Predictive Engine: Live Statistics
          if (req.url === '/api/predictive/stats' && req.method === 'GET') {
            const stats = predictiveEngine.getStats();
            res.statusCode = 200;
            res.end(JSON.stringify(stats));
            return;
          }

          // 20. Predictive Engine: Comparative Benchmark
          if (req.url === '/api/predictive/benchmark' && req.method === 'POST') {
            const body = await readBody().catch(() => ({}));
            const metrics = await predictiveEngine.runComparativeBenchmark(
              Array.isArray(body?.testQueries) ? body.testQueries : undefined
            );
            res.statusCode = 200;
            res.end(JSON.stringify({ success: true, metrics, timestamp: new Date().toISOString() }));
            return;
          }

          // 21. Cognitive Engine: Profile GET / PUT / DELETE
          if (req.url?.startsWith('/api/cognitive/profile') && req.method === 'GET') {
            const parsedUrl = new URL(req.url, 'http://localhost');
            const qUser = parsedUrl.searchParams.get('userId') || undefined;
            const hdrEmail = (req.headers['x-user-email'] as string) || undefined;
            const hdrToken = (req.headers['x-auth-token'] as string) || undefined;
            const profile = getOrCreateProfile(qUser || hdrEmail || hdrToken || 'default_learner');
            res.statusCode = 200;
            res.end(JSON.stringify({ profile }));
            return;
          }

          if (req.url === '/api/cognitive/profile' && req.method === 'PUT') {
            const body = await readBody();
            const { token, email } = extractAuth(body);
            const profile = updatePersonalProfile(
              body.userId || email || token || 'default_learner',
              body.personalProfile || {}
            );
            res.statusCode = 200;
            res.end(JSON.stringify({ profile }));
            return;
          }

          if (req.url?.startsWith('/api/cognitive/profile') && req.method === 'DELETE') {
            const parsedUrl = new URL(req.url, 'http://localhost');
            const qUser = parsedUrl.searchParams.get('userId') || undefined;
            const hdrEmail = (req.headers['x-user-email'] as string) || undefined;
            const hdrToken = (req.headers['x-auth-token'] as string) || undefined;
            const profile = deleteUserProfile(qUser || hdrEmail || hdrToken || 'default_learner');
            res.statusCode = 200;
            res.end(JSON.stringify({ success: true, profile }));
            return;
          }

          // 22. Cognitive Engine: Record Event
          if (req.url === '/api/cognitive/record-event' && req.method === 'POST') {
            const body = await readBody();
            const { token, email } = extractAuth(body);
            const profile = recordLearningEvent({
              ...body,
              userId: body.userId || email || token || 'default_learner',
            });
            res.statusCode = 200;
            res.end(JSON.stringify({ profile }));
            return;
          }

          // 23. Cognitive Engine: Cognitive Mirror
          if (req.url === '/api/cognitive/mirror' && req.method === 'POST') {
            const body = await readBody();
            const { token, email } = extractAuth(body);
            if (!body.problemText || !body.studentSolution) {
              res.statusCode = 400;
              res.end(JSON.stringify({ error: 'Условие задачи и ход решения ученика обязательны' }));
              return;
            }
            try {
              const result = await runCognitiveMirrorAnalysis({
                userId: body.userId || email || token || 'default_learner',
                subject: body.subject || 'Математика / Физика',
                problemText: body.problemText,
                studentSolution: body.studentSolution,
                usedAiHelp: Boolean(body.usedAiHelp),
              });
              res.statusCode = 200;
              res.end(JSON.stringify(result));
            } catch (err: any) {
              const status = Number(err?.status || 500);
              res.statusCode = status === 429 || status === 503 ? status : 500;
              res.end(JSON.stringify({ error: err?.code || 'MIRROR_ERROR', message: err?.message || 'Ошибка Cognitive Mirror' }));
            }
            return;
          }

          // 24. Cognitive Engine: Targeted Error DNA Drill
          if (req.url === '/api/cognitive/error-drill' && req.method === 'POST') {
            const body = await readBody();
            const { token, email } = extractAuth(body);
            if (!body.errorCategory) {
              res.statusCode = 400;
              res.end(JSON.stringify({ error: 'Категория ошибки обязательна' }));
              return;
            }
            try {
              const drill = await generateErrorDnaDrill({
                userId: body.userId || email || token || 'default_learner',
                errorCategory: body.errorCategory,
                subject: body.subject,
              });
              res.statusCode = 200;
              res.end(JSON.stringify({ drill }));
            } catch (err: any) {
              const status = Number(err?.status || 500);
              res.statusCode = status === 429 || status === 503 ? status : 500;
              res.end(JSON.stringify({ error: err?.code || 'DRILL_ERROR', message: err?.message || 'Ошибка генерации упражнения' }));
            }
            return;
          }

          // 25. Cognitive Engine: Knowledge Decay Review
          if (req.url === '/api/cognitive/decay/review' && req.method === 'POST') {
            const body = await readBody();
            const { token, email } = extractAuth(body);
            if (!body.topicOrId) {
              res.statusCode = 400;
              res.end(JSON.stringify({ error: 'Идентификатор или название темы обязательны' }));
              return;
            }
            const profile = reviewKnowledgeDecayTopic(
              body.userId || email || token || 'default_learner',
              body.topicOrId,
              body.subject || 'Общие науки',
              Number(body.qualityScore) || 80
            );
            res.statusCode = 200;
            res.end(JSON.stringify({ profile }));
            return;
          }

          // 26. Transfer Task Generate & Evaluate
          if (req.url === '/api/cognitive/transfer/generate' && req.method === 'POST') {
            const body = await readBody();
            const { token, email } = extractAuth(body);
            try {
              const challenge = await generateTransferChallenge({
                userId: body.userId || email || token || 'default_learner',
                sourceTopic: body.sourceTopic,
                subject: body.subject,
              });
              res.statusCode = 200;
              res.end(JSON.stringify({ challenge }));
            } catch (err: any) {
              const status = Number(err?.status || 500);
              res.statusCode = status === 429 || status === 503 ? status : 500;
              res.end(JSON.stringify({ error: err?.code || 'TRANSFER_GEN_ERROR', message: err?.message || 'Ошибка генерации задачи' }));
            }
            return;
          }

          if (req.url === '/api/cognitive/transfer/evaluate' && req.method === 'POST') {
            const body = await readBody();
            const { token, email } = extractAuth(body);
            if (!body.problemText || !body.studentSolution) {
              res.statusCode = 400;
              res.end(JSON.stringify({ error: 'Условие задачи и решение обязательны' }));
              return;
            }
            try {
              const result = await evaluateTransferAttempt({
                userId: body.userId || email || token || 'default_learner',
                sourceConcept: body.sourceConcept || 'Научный принцип',
                problemText: body.problemText,
                studentSolution: body.studentSolution,
              });
              res.statusCode = 200;
              res.end(JSON.stringify(result));
            } catch (err: any) {
              const status = Number(err?.status || 500);
              res.statusCode = status === 429 || status === 503 ? status : 500;
              res.end(JSON.stringify({ error: err?.code || 'TRANSFER_EVAL_ERROR', message: err?.message || 'Ошибка оценки переноса' }));
            }
            return;
          }

          // 27. Reverse Learning Evaluator
          if (req.url === '/api/cognitive/reverse/evaluate' && req.method === 'POST') {
            const body = await readBody();
            const { token, email } = extractAuth(body);
            if (!body.topic || !body.studentExplanation) {
              res.statusCode = 400;
              res.end(JSON.stringify({ error: 'Тема и объяснение обязательны' }));
              return;
            }
            try {
              const result = await evaluateReverseLearningExplanation({
                userId: body.userId || email || token || 'default_learner',
                topic: body.topic,
                studentExplanation: body.studentExplanation,
              });
              res.statusCode = 200;
              res.end(JSON.stringify(result));
            } catch (err: any) {
              const status = Number(err?.status || 500);
              res.statusCode = status === 429 || status === 503 ? status : 500;
              res.end(JSON.stringify({ error: err?.code || 'REVERSE_EVAL_ERROR', message: err?.message || 'Ошибка оценки объяснения' }));
            }
            return;
          }

          // 28. Knowledge Engine (Phase 3): Scientific Claim Verification
          if (req.url === '/api/knowledge/verify' && req.method === 'POST') {
            const body = await readBody();
            if (!body.claim || typeof body.claim !== 'string') {
              res.statusCode = 400;
              res.end(JSON.stringify({ error: 'Утверждение или гипотеза обязательны' }));
              return;
            }
            try {
              const report = await verifyScientificClaim({
                claim: body.claim,
                domain: body.domain,
              });
              res.statusCode = 200;
              res.end(JSON.stringify({ report }));
            } catch (err: any) {
              const status = Number(err?.status || 500);
              res.statusCode = status === 429 || status === 503 ? status : 500;
              res.end(JSON.stringify({ error: err?.code || 'VERIFY_ERROR', message: err?.message || 'Ошибка верификации' }));
            }
            return;
          }

          // Fallthrough 404 for unknown api
          res.statusCode = 404;
          res.end(JSON.stringify({ error: 'Endpoint not found' }));
        } catch (err: any) {
          console.error('API Error:', err);
          res.statusCode = 500;
          res.end(JSON.stringify({ error: err.message || 'Internal server error' }));
        }
      });
    },
  };
}
