import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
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
import {
  classifyGeminiError,
  sanitizeLogMessage,
  GeminiQuotaExceededError,
  GeminiUnavailableError
} from './server/geminiResilience.ts';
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

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function sendGeminiApiError(err: any, res: express.Response, fallbackLogTitle: string) {
  const classification = classifyGeminiError(err);
  console.warn(`[API Error] ${fallbackLogTitle}: ${classification.message}`);

  if (err instanceof GeminiQuotaExceededError || classification.isQuota) {
    return res.status(429).json({
      error: 'AI_QUOTA_EXCEEDED',
      message: 'Лимит ИИ временно исчерпан. Попробуйте позже.',
      retryAfter: classification.retryAfterSeconds,
    });
  }

  if (err instanceof GeminiUnavailableError || classification.isUnavailable || classification.isTimeout) {
    return res.status(503).json({
      error: 'AI_TEMPORARILY_UNAVAILABLE',
      message: 'ИИ временно не отвечает. Попробуйте ещё раз.',
    });
  }

  return res.status(500).json({
    error: sanitizeLogMessage(err?.message || 'Внутренняя ошибка сервера'),
  });
}

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: '10mb' }));

// Helper to extract authentication credentials from request
function extractAuth(req: express.Request) {
  const authHeader = req.headers['authorization'] || req.headers['x-auth-token'];
  const token = typeof authHeader === 'string' ? authHeader : ((req.body?.token as string) || (req.query?.token as string));
  const email = (req.headers['x-user-email'] as string) || req.body?.userEmail;
  return { token, email };
}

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
    console.warn('sendGmailEmailInternal notification warning:', e);
    return false;
  }
}

// 1. Auth Login / Session Endpoint
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password, name, isGoogleAuth } = req.body;
    if (!email) {
      return res.status(400).json({ error: 'Email обязателен' });
    }
    const result = handleLogin(email, password, name, Boolean(isGoogleAuth));
    if (!result.success) {
      return res.status(401).json({ error: result.error || 'Ошибка авторизации' });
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

    res.json({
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
    });
  } catch (err: any) {
    console.error('Auth login error:', err);
    res.status(500).json({ error: err.message || 'Ошибка сервера' });
  }
});

// 1b. Send 6-digit Verification Code via Email
app.post('/api/auth/send-code', async (req, res) => {
  try {
    const { email, name } = req.body;
    if (!email || !email.includes('@')) {
      return res.status(400).json({ error: 'Введите корректный email адрес' });
    }
    const normalized = email.trim().toLowerCase();
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = Date.now() + 10 * 60 * 1000; // 10 minutes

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
      // Also notify administrator email
      sendGmailEmailInternal(
        googleToken,
        'ankhaaamaraa49@gmail.com',
        `[Bilimora AI] Запрос кода входа: ${normalized}`,
        `Пользователь ${name || 'Гость'} (${normalized}) запросил одноразовый код авторизации: ${code}`
      ).catch(() => {});
    }

    res.json({
      success: true,
      emailSent,
      message: emailSent 
        ? `Код подтверждения отправлен на почту ${normalized}! Проверьте ваш почтовый ящик.`
        : `Код подтверждения сгенерирован: ${code}`,
      previewCode: code,
    });
  } catch (err: any) {
    console.error('Send code error:', err);
    res.status(500).json({ error: err.message || 'Ошибка отправки кода' });
  }
});

// 1c. Verify Code & Complete Login
app.post('/api/auth/verify-code', async (req, res) => {
  try {
    const { email, code, name } = req.body;
    if (!email || !code) {
      return res.status(400).json({ error: 'Email и код обязательны' });
    }
    const normalized = email.trim().toLowerCase();
    const entry = emailVerificationCodes.get(normalized);

    if (!entry || entry.code !== code.trim()) {
      return res.status(400).json({ error: 'Неверный или устаревший код подтверждения' });
    }

    if (Date.now() > entry.expiresAt) {
      emailVerificationCodes.delete(normalized);
      return res.status(400).json({ error: 'Срок действия кода истёк (10 минут). Запросите новый' });
    }

    emailVerificationCodes.delete(normalized);

    // Login with verified status
    const result = handleLogin(normalized, undefined, name || entry.name, true);
    if (!result.success) {
      return res.status(401).json({ error: result.error || 'Ошибка входа' });
    }

    const quota = getSessionQuotaInfo(result.token, result.session.email);

    // Send login notification via Gmail if token available
    const googleToken = (req.headers['x-google-token'] as string) || '';
    if (googleToken) {
      sendGmailEmailInternal(
        googleToken,
        'ankhaaamaraa49@gmail.com',
        `🔔 [Bilimora AI] Вход по коду: ${normalized}`,
        `Пользователь ${result.session.name} (${normalized}) успешно вошел по одноразовому коду.\nРоль: ${result.session.role}\nТариф: ${result.session.plan}`
      ).catch(() => {});
    }

    res.json({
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
    });
  } catch (err: any) {
    console.error('Verify code error:', err);
    res.status(500).json({ error: err.message || 'Ошибка проверки кода' });
  }
});

// 2. User Quota & Subscription Sync Endpoint
app.get('/api/user/sync', (req, res) => {
  const { token, email } = extractAuth(req);
  const quota = getSessionQuotaInfo(token, email);
  res.json({ quota });
});

app.post('/api/user/sync', (req, res) => {
  const { token, email } = extractAuth(req);
  const quota = getSessionQuotaInfo(token, email);
  res.json({ quota });
});

// 3. Subscription Upgrade Endpoint
app.post('/api/user/upgrade', (req, res) => {
  try {
    const { token, email } = extractAuth(req);
    const { plan, durationDays } = req.body;
    if (plan !== 'pro' && plan !== 'ultra' && plan !== 'free') {
      return res.status(400).json({ error: 'Некорректный тариф' });
    }
    const currentQuota = getSessionQuotaInfo(token, email);
    // If upgrading to pro/ultra
    const result = handleUpgradeSubscription(token || currentQuota.requestsToday.toString(), plan, Number(durationDays) || 30);
    const updatedQuota = getSessionQuotaInfo(result.session.userId, result.session.email);
    res.json({
      success: true,
      plan: result.session.plan,
      subscriptionExpiresAt: result.session.subscriptionExpiresAt 
        ? new Date(result.session.subscriptionExpiresAt).toISOString() 
        : null,
      quota: updatedQuota,
    });
  } catch (err: any) {
    console.error('Upgrade subscription error:', err);
    res.status(500).json({ error: err.message || 'Ошибка обновления тарифа' });
  }
});

// 4. Image proxy with CORS and fallback
app.get('/api/proxy-image', async (req, res) => {
  try {
    const rawUrl = (req.query.url as string) || '';
    if (!rawUrl) {
      return res.status(400).send('Missing url parameter');
    }
    const targetUrl = decodeURIComponent(rawUrl);
    if (!targetUrl.startsWith('http://') && !targetUrl.startsWith('https://')) {
      return res.status(400).send('Invalid url format');
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);

    let origin = 'https://duckduckgo.com';
    try {
      origin = new URL(targetUrl).origin;
    } catch {}

    const imgRes = await fetch(targetUrl, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'BilimoraAI-PresentationEngine/2.0 (Mozilla/5.0; contact: info@bilimora.ai)',
        'Accept': 'image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8',
        'Referer': origin,
      },
    });
    clearTimeout(timeout);

    if (!imgRes.ok) {
      return res.status(imgRes.status).send('Failed to fetch upstream image');
    }

    const contentType = imgRes.headers.get('content-type') || 'image/jpeg';
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=86400');
    const arrayBuffer = await imgRes.arrayBuffer();
    return res.send(Buffer.from(arrayBuffer));
  } catch (err: any) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Content-Type', 'image/png');
    const transparentPng = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAA=',
      'base64'
    );
    res.send(transparentPng);
  }
});

// 5. AI Chat with Teacher Archi
app.post('/api/chat', async (req, res) => {
  try {
    const { token, email } = extractAuth(req);
    const quotaCheck = validateAndConsumeQuota(token, email, 'chat');
    if (!quotaCheck.allowed) {
      return res.status(quotaCheck.statusCode || 403).json({
        error: quotaCheck.reason,
        quota: quotaCheck,
      });
    }

    const { message, mode, subject, history, aiVersion, answerStyle, deepReasoning, lang, webSearch, studentAttempt, agentId } = req.body;
    const { text, activeAgent } = await handleTeacherChatWithRouting(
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
    res.json({ text, activeAgent, quota: quotaCheck });
  } catch (err: any) {
    sendGeminiApiError(err, res, 'Chat');
  }
});

// 6. Generate Educational Materials & Presentations (Server Enforced Limits & Trial PRO)
app.post('/api/generate-material', async (req, res) => {
  try {
    const { token, email } = extractAuth(req);
    const { topic, format, details, aiVersion, imageStrategy } = req.body;
    const requestedSlides = format === 'presentation' ? Number(details?.slidesCount) || 6 : undefined;

    const quotaCheck = validateAndConsumeQuota(token, email, format === 'presentation' ? 'presentation' : 'material', requestedSlides);
    if (!quotaCheck.allowed) {
      return res.status(quotaCheck.statusCode || 403).json({
        error: quotaCheck.reason,
        quota: quotaCheck,
      });
    }

    const material = await handleGenerateMaterial(topic, format, details, aiVersion, imageStrategy);
    res.json({ material, quota: quotaCheck });
  } catch (err: any) {
    sendGeminiApiError(err, res, 'GenerateMaterial');
  }
});

// 7. Image Search
app.get('/api/search-images', async (req, res) => {
  try {
    const q = (req.query.q as string) || (req.query.query as string) || '';
    if (!q.trim()) {
      return res.json({ results: [] });
    }
    const results = await searchRealImages(q.trim(), 16);
    res.json({ results });
  } catch (err: any) {
    console.error('Image search route error:', err);
    res.status(500).json({ error: err.message || 'Image search failed', results: [] });
  }
});

// 8. Regenerate Single Slide (Smart quota economy: only 1 slide regenerated!)
app.post('/api/regenerate-slide', async (req, res) => {
  try {
    const { token, email } = extractAuth(req);
    const quotaCheck = validateAndConsumeQuota(token, email, 'regenerate-slide');
    if (!quotaCheck.allowed) {
      return res.status(quotaCheck.statusCode || 403).json({
        error: quotaCheck.reason,
        quota: quotaCheck,
      });
    }

    const { topic, slideNumber, totalSlides, stylePreset, templateId } = req.body;
    const slide = await regenerateSingleSlide(
      topic,
      Number(slideNumber) || 1,
      Number(totalSlides) || 8,
      stylePreset || 'Академический',
      templateId || 'theme-dark',
      'gemini-4-hydrogen'
    );
    res.json({ slide, quota: quotaCheck });
  } catch (err: any) {
    sendGeminiApiError(err, res, 'RegenerateSlide');
  }
});

// 8b. Refine Single Slide with AI Instruction
app.post('/api/refine-slide', async (req, res) => {
  try {
    const { token, email } = extractAuth(req);
    const quotaCheck = validateAndConsumeQuota(token, email, 'regenerate-slide');
    if (!quotaCheck.allowed) {
      return res.status(quotaCheck.statusCode || 403).json({
        error: quotaCheck.reason,
        quota: quotaCheck,
      });
    }

    const { topic, slide, instruction, totalSlides, stylePreset } = req.body;
    if (!slide || !instruction) {
      return res.status(400).json({ error: 'Слайд и инструкция обязательны' });
    }
    const updatedSlide = await refineSingleSlide(
      topic || slide.title || '',
      slide,
      instruction,
      Number(totalSlides) || 8,
      stylePreset || 'Академический'
    );
    res.json({ slide: updatedSlide, quota: quotaCheck });
  } catch (err: any) {
    sendGeminiApiError(err, res, 'RefineSlide');
  }
});

// 9. Solve Problem with Steps
app.post('/api/solve-problem', async (req, res) => {
  try {
    const { token, email } = extractAuth(req);
    const quotaCheck = validateAndConsumeQuota(token, email, 'solve');
    if (!quotaCheck.allowed) {
      return res.status(quotaCheck.statusCode || 403).json({
        error: quotaCheck.reason,
        quota: quotaCheck,
      });
    }

    const { problemText, subject } = req.body;
    const solution = await handleSolveProblem(problemText, subject);
    res.json({ solution, quota: quotaCheck });
  } catch (err: any) {
    sendGeminiApiError(err, res, 'SolveProblem');
  }
});

// 10. Generate Quiz
app.post('/api/generate-quiz', async (req, res) => {
  try {
    const { token, email } = extractAuth(req);
    const quotaCheck = validateAndConsumeQuota(token, email, 'quiz');
    if (!quotaCheck.allowed) {
      return res.status(quotaCheck.statusCode || 403).json({
        error: quotaCheck.reason,
        quota: quotaCheck,
      });
    }

    const { subject, count, difficulty } = req.body;
    const quiz = await handleGenerateQuiz(subject, Number(count) || 6, difficulty || 'средний');
    res.json({ ...quiz, quota: quotaCheck });
  } catch (err: any) {
    sendGeminiApiError(err, res, 'GenerateQuiz');
  }
});

// 11. Gmail Proxy Endpoints
app.get('/api/gmail/messages', async (req, res) => {
  try {
    const authHeader = req.headers['authorization'] || req.headers['x-google-token'];
    const token = typeof authHeader === 'string' ? authHeader.replace('Bearer ', '') : '';
    if (!token) {
      return res.status(401).json({ error: 'Google OAuth token required' });
    }
    const gmailRes = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=10', {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!gmailRes.ok) {
      const errText = await gmailRes.text();
      return res.status(gmailRes.status).json({ error: 'Failed to fetch messages from Gmail API', details: errText });
    }
    const data = await gmailRes.json();
    res.json(data);
  } catch (err: any) {
    console.error('Gmail messages error:', err);
    res.status(500).json({ error: err.message || 'Server error' });
  }
});

app.get('/api/gmail/message/:id', async (req, res) => {
  try {
    const authHeader = req.headers['authorization'] || req.headers['x-google-token'];
    const token = typeof authHeader === 'string' ? authHeader.replace('Bearer ', '') : '';
    const { id } = req.params;
    if (!token) {
      return res.status(401).json({ error: 'Google OAuth token required' });
    }
    const gmailRes = await fetch(`https://gmail.googleapis.com/gmail/v1/users/me/messages/${id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!gmailRes.ok) {
      return res.status(gmailRes.status).json({ error: 'Failed to fetch message details' });
    }
    const data = await gmailRes.json();
    res.json(data);
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Server error' });
  }
});

app.post('/api/gmail/send', async (req, res) => {
  try {
    const authHeader = req.headers['authorization'] || req.headers['x-google-token'];
    const token = typeof authHeader === 'string' ? authHeader.replace('Bearer ', '') : '';
    if (!token) {
      return res.status(401).json({ error: 'Google OAuth token required' });
    }
    const { to, subject, body } = req.body;
    if (!to || !subject) {
      return res.status(400).json({ error: 'Recipient and subject are required' });
    }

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
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ raw: encodedMessage }),
    });

    if (!gmailRes.ok) {
      const errText = await gmailRes.text();
      return res.status(gmailRes.status).json({ error: 'Failed to send email via Gmail API', details: errText });
    }
    const result = await gmailRes.json();
    res.json({ success: true, result });
  } catch (err: any) {
    console.error('Gmail send error:', err);
    res.status(500).json({ error: err.message || 'Server error' });
  }
});

// 12. Pedagogical Socratic Step & Scaffolding Endpoint
app.post('/api/pedagogy/socratic-step', async (req, res) => {
  try {
    const { problemText, studentInput, action, hintsUsedSoFar, history } = req.body;
    if (!problemText) {
      return res.status(400).json({ error: 'Текст задачи или вопроса обязателен' });
    }
    const result = await processSocraticStep({
      problemText,
      studentInput,
      action: action || 'ask_initial_question',
      hintsUsedSoFar: Number(hintsUsedSoFar) || 0,
      history,
    });
    res.json(result);
  } catch (err: any) {
    sendGeminiApiError(err, res, 'PedagogySocraticStep');
  }
});

// 13. Compare AI Educational Approaches Endpoint
app.post('/api/pedagogy/compare', async (req, res) => {
  try {
    const { topic, problem } = req.body;
    if (!problem) {
      return res.status(400).json({ error: 'Задача для сравнения обязательна' });
    }
    const comparison = await compareAIApproaches(topic || 'Физика / Математика', problem);
    res.json(comparison);
  } catch (err: any) {
    sendGeminiApiError(err, res, 'PedagogyCompare');
  }
});

// 14. Research Laboratory: Get Topic Batteries
app.get('/api/research/batteries', (req, res) => {
  res.json({ batteries: RESEARCH_BATTERIES });
});

// 15. Research Laboratory: Record Real Experiment Session
app.post('/api/research/record-session', (req, res) => {
  try {
    const sessionData = req.body;
    if (!sessionData.topicId || !sessionData.preTestResult || !sessionData.postTestResult) {
      return res.status(400).json({ error: 'Неполные данные экспериментальной сессии' });
    }
    const saved = recordExperimentSession(sessionData);
    res.json({ success: true, session: saved });
  } catch (err: any) {
    console.error('Record session error:', err);
    res.status(500).json({ error: err.message || 'Ошибка сохранения сессии' });
  }
});

// 16. Research Laboratory: Get User Sessions
app.get('/api/research/sessions', (req, res) => {
  try {
    const sessions = loadSessionsFromDisk();
    res.json({ sessions });
  } catch (err: any) {
    console.error('Get sessions error:', err);
    res.status(500).json({ error: err.message || 'Ошибка чтения данных' });
  }
});

// 17. Research Laboratory: Generate Academic Report for "Шаг в будущее"
app.get('/api/research/report', (req, res) => {
  try {
    const userId = (req.query.userId as string) || undefined;
    const report = generateScientificResearchReport(userId);
    res.json(report);
  } catch (err: any) {
    console.error('Report generation error:', err);
    res.status(500).json({ error: err.message || 'Ошибка генерации отчёта' });
  }
});

// 18. Predictive Token Pre-Generation Engine: Query Resolution
app.post('/api/predictive/query', async (req, res) => {
  try {
    const { query, bypassCache, forceRealtime } = req.body;
    if (!query || typeof query !== 'string') {
      return res.status(400).json({ error: 'Параметр query обязателен' });
    }
    const result = await predictiveEngine.resolveQuery(query, {
      bypassCache: Boolean(bypassCache),
      forceRealtime: Boolean(forceRealtime),
    });
    res.json(result);
  } catch (err: any) {
    console.error('Predictive query error:', err);
    res.status(500).json({ error: err.message || 'Ошибка обработки запроса' });
  }
});

// 19. Predictive Token Pre-Generation Engine: Trigger Nightly Batch Worker
app.post('/api/predictive/run-nightly', async (req, res) => {
  try {
    const { topics } = req.body;
    const result = await predictiveEngine.runNightlyPreGenerationBatch(Array.isArray(topics) ? topics : []);
    res.json(result);
  } catch (err: any) {
    console.error('Predictive nightly batch error:', err);
    res.status(500).json({ error: err.message || 'Ошибка фоновой пре-генерации' });
  }
});

// 20. Predictive Token Pre-Generation Engine: Live Statistics
app.get('/api/predictive/stats', (req, res) => {
  try {
    const stats = predictiveEngine.getStats();
    res.json(stats);
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Ошибка получения статистики' });
  }
});

// 21. Predictive Token Pre-Generation Engine: Comparative Benchmark (A vs B vs C)
app.post('/api/predictive/benchmark', async (req, res) => {
  try {
    const { testQueries } = req.body;
    const metrics = await predictiveEngine.runComparativeBenchmark(
      Array.isArray(testQueries) ? testQueries : undefined
    );
    res.json({ success: true, metrics, timestamp: new Date().toISOString() });
  } catch (err: any) {
    console.error('Predictive benchmark error:', err);
    res.status(500).json({ error: err.message || 'Ошибка выполнения бенчмарка' });
  }
});

// 22. Cognitive Engine: Profile GET / PUT / DELETE (Section 12 Personalization & Privacy)
app.get('/api/cognitive/profile', (req, res) => {
  try {
    const { token, email } = extractAuth(req);
    const userKey = (req.query.userId as string) || email || token || 'default_learner';
    const profile = getOrCreateProfile(userKey);
    res.json({ profile });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Ошибка чтения когнитивного профиля' });
  }
});

app.put('/api/cognitive/profile', (req, res) => {
  try {
    const { token, email } = extractAuth(req);
    const userKey = req.body?.userId || email || token || 'default_learner';
    const profile = updatePersonalProfile(userKey, req.body?.personalProfile || {});
    res.json({ profile });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Ошибка обновления профиля' });
  }
});

app.delete('/api/cognitive/profile', (req, res) => {
  try {
    const { token, email } = extractAuth(req);
    const userKey = (req.query.userId as string) || req.body?.userId || email || token || 'default_learner';
    const profile = deleteUserProfile(userKey);
    res.json({ success: true, profile });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Ошибка удаления когнитивных данных' });
  }
});

// 23. Cognitive Engine: Record Human First / Reverse Learning / Transfer Event
app.post('/api/cognitive/record-event', (req, res) => {
  try {
    const { token, email } = extractAuth(req);
    const userKey = req.body?.userId || email || token || 'default_learner';
    const profile = recordLearningEvent({
      ...req.body,
      userId: userKey,
    });
    res.json({ profile });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Ошибка записи когнитивного события' });
  }
});

// 24. Cognitive Engine: Cognitive Mirror Analysis
app.post('/api/cognitive/mirror', async (req, res) => {
  try {
    const { token, email } = extractAuth(req);
    const userKey = req.body?.userId || email || token || 'default_learner';
    const { subject, problemText, studentSolution, usedAiHelp } = req.body;
    if (!problemText || !studentSolution) {
      return res.status(400).json({ error: 'Условие задачи и ход решения ученика обязательны' });
    }
    const result = await runCognitiveMirrorAnalysis({
      userId: userKey,
      subject: subject || 'Математика / Физика',
      problemText,
      studentSolution,
      usedAiHelp: Boolean(usedAiHelp),
    });
    res.json(result);
  } catch (err: any) {
    sendGeminiApiError(err, res, 'CognitiveMirror');
  }
});

// 25. Cognitive Engine: Targeted Error DNA Drill
app.post('/api/cognitive/error-drill', async (req, res) => {
  try {
    const { token, email } = extractAuth(req);
    const userKey = req.body?.userId || email || token || 'default_learner';
    const { errorCategory, subject } = req.body;
    if (!errorCategory) {
      return res.status(400).json({ error: 'Категория ошибки обязательна' });
    }
    const drill = await generateErrorDnaDrill({
      userId: userKey,
      errorCategory,
      subject,
    });
    res.json({ drill });
  } catch (err: any) {
    sendGeminiApiError(err, res, 'ErrorDnaDrill');
  }
});

// 26. Cognitive Engine: Knowledge Decay Review
app.post('/api/cognitive/decay/review', (req, res) => {
  try {
    const { token, email } = extractAuth(req);
    const userKey = req.body?.userId || email || token || 'default_learner';
    const { topicOrId, subject, qualityScore } = req.body;
    if (!topicOrId) {
      return res.status(400).json({ error: 'Идентификатор или название темы обязательны' });
    }
    const profile = reviewKnowledgeDecayTopic(
      userKey,
      topicOrId,
      subject || 'Общие науки',
      Number(qualityScore) || 80
    );
    res.json({ profile });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Ошибка обновления повторения темы' });
  }
});

// 27. Cognitive Engine: Transfer Task Generator & Evaluator
app.post('/api/cognitive/transfer/generate', async (req, res) => {
  try {
    const { token, email } = extractAuth(req);
    const userKey = req.body?.userId || email || token || 'default_learner';
    const challenge = await generateTransferChallenge({
      userId: userKey,
      sourceTopic: req.body?.sourceTopic,
      subject: req.body?.subject,
    });
    res.json({ challenge });
  } catch (err: any) {
    sendGeminiApiError(err, res, 'TransferChallengeGen');
  }
});

app.post('/api/cognitive/transfer/evaluate', async (req, res) => {
  try {
    const { token, email } = extractAuth(req);
    const userKey = req.body?.userId || email || token || 'default_learner';
    const { sourceConcept, problemText, studentSolution } = req.body;
    if (!problemText || !studentSolution) {
      return res.status(400).json({ error: 'Условие задачи и решение обязательны' });
    }
    const result = await evaluateTransferAttempt({
      userId: userKey,
      sourceConcept: sourceConcept || 'Научный принцип',
      problemText,
      studentSolution,
    });
    res.json(result);
  } catch (err: any) {
    sendGeminiApiError(err, res, 'TransferEval');
  }
});

// 28. Cognitive Engine: Reverse Learning Evaluator (Student teaches Archi)
app.post('/api/cognitive/reverse/evaluate', async (req, res) => {
  try {
    const { token, email } = extractAuth(req);
    const userKey = req.body?.userId || email || token || 'default_learner';
    const { topic, studentExplanation } = req.body;
    if (!topic || !studentExplanation) {
      return res.status(400).json({ error: 'Тема и объяснение обязательны' });
    }
    const result = await evaluateReverseLearningExplanation({
      userId: userKey,
      topic,
      studentExplanation,
    });
    res.json(result);
  } catch (err: any) {
    sendGeminiApiError(err, res, 'ReverseLearningEval');
  }
});

// 29. Knowledge Engine (Phase 3): Scientific Claim & Assumption Verification
app.post('/api/knowledge/verify', async (req, res) => {
  try {
    const { claim, domain } = req.body;
    if (!claim || typeof claim !== 'string') {
      return res.status(400).json({ error: 'Утверждение или гипотеза для проверки обязательны' });
    }
    const report = await verifyScientificClaim({
      claim,
      domain,
    });
    res.json({ report });
  } catch (err: any) {
    sendGeminiApiError(err, res, 'KnowledgeVerify');
  }
});

// Health check endpoint for Cloud Run deployment and container lifecycle probes
app.get(['/api/health', '/healthz'], (req, res) => {
  res.status(200).json({
    status: 'healthy',
    service: 'bilimora-ai',
    timestamp: new Date().toISOString(),
    uptime: Math.floor(process.uptime()),
  });
});

// Serve static frontend with caching to prevent excessive GET bursts and 429 errors
const distPath = path.join(__dirname, 'dist');
app.use(express.static(distPath, {
  maxAge: '1h',
  etag: true,
}));

app.get('*', (req, res) => {
  res.sendFile(path.join(distPath, 'index.html'));
});

const server = app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

// Graceful shutdown on Cloud Run SIGTERM to avoid deployment resource conflicts
process.on('SIGTERM', () => {
  console.info('[Cloud Run Lifecycle] SIGTERM received. Shutting down gracefully...');
  server.close(() => {
    console.info('[Cloud Run Lifecycle] HTTP server closed cleanly.');
    process.exit(0);
  });
});
