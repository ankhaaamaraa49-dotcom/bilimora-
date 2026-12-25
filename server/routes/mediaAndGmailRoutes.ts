import { Router, type Request, type Response } from 'express';
import { createRateLimiter } from '../middleware/security.ts';
import { searchRealImages } from '../imageSearchService.ts';
import { safeFetchImage } from '../utils/ssrfGuard.ts';
import { gmailSendSchema, validateInput } from '../validators/schemas.ts';

const proxyLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 60,
  message: 'Слишком много запросов к медиа-сервису. Повторите через минуту.',
});

const gmailLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 25,
  message: 'Превышен лимит запросов к Gmail API.',
});

function extractSafeGoogleToken(req: Request): string | null {
  const raw = req.headers['x-google-token'];
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length < 16 || trimmed.length > 4096) return null;
  if (/[\s\r\n\0]/.test(trimmed)) return null;
  return trimmed;
}

export function createMediaAndGmailRouter(): Router {
  const router = Router();

  router.get('/api/proxy-image', proxyLimiter, async (req: Request, res: Response) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url.trim() : '';
    if (!rawUrl || rawUrl.length > 2048) {
      res.status(400).json({ error: 'Требуется корректный параметр url' });
      return;
    }

    const result = await safeFetchImage(rawUrl);
    if (!result.ok) {
      res.status(result.status).json({ error: result.reason });
      return;
    }

    res.setHeader('Content-Type', result.contentType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
    res.setHeader('Content-Disposition', 'inline');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.send(result.buffer);
  });

  router.get('/api/search-images', proxyLimiter, async (req: Request, res: Response) => {
    const query = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    if (!query || query.length > 200) {
      res.status(400).json({ error: 'Параметр q должен содержать от 1 до 200 символов' });
      return;
    }

    try {
      const images = await searchRealImages(query, 12);
      res.json({ results: images, images });
    } catch {
      res.status(502).json({ error: 'Не удалось выполнить поиск изображений' });
    }
  });

  router.get('/api/gmail/messages', gmailLimiter, async (req: Request, res: Response) => {
    const googleToken = extractSafeGoogleToken(req);
    if (!googleToken) {
      res.status(401).json({ error: 'Требуется корректный токен доступа Google (x-google-token)' });
      return;
    }

    try {
      const listRes = await fetch(
        'https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=10',
        {
          headers: { Authorization: `Bearer ${googleToken}` },
          signal: AbortSignal.timeout(8000),
        }
      );
      if (!listRes.ok) {
        res.status(listRes.status).json({ error: 'Не удалось получить список писем из Gmail' });
        return;
      }

      const listData = (await listRes.json()) as any;
      const messageRefs = Array.isArray(listData.messages) ? listData.messages.slice(0, 10) : [];

      const details = await Promise.all(
        messageRefs.map(async (msg: { id: string }) => {
          const msgRes = await fetch(
            `https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(msg.id)}?format=metadata&metadataHeaders=Subject&metadataHeaders=From&metadataHeaders=Date`,
            {
              headers: { Authorization: `Bearer ${googleToken}` },
              signal: AbortSignal.timeout(8000),
            }
          );
          if (!msgRes.ok) return null;
          const msgData = (await msgRes.json()) as any;
          const headers = msgData.payload?.headers || [];
          const getHeader = (name: string) =>
            headers.find((h: any) => h.name?.toLowerCase() === name.toLowerCase())?.value || '';
          return {
            id: msg.id,
            snippet: msgData.snippet,
            subject: getHeader('Subject') || '(Без темы)',
            from: getHeader('From'),
            date: getHeader('Date'),
          };
        })
      );

      res.json({ messages: details.filter(Boolean) });
    } catch {
      res.status(502).json({ error: 'Ошибка соединения с Gmail API' });
    }
  });

  router.get('/api/gmail/message/:id', gmailLimiter, async (req: Request, res: Response) => {
    const googleToken = extractSafeGoogleToken(req);
    if (!googleToken) {
      res.status(401).json({ error: 'Требуется корректный токен доступа Google' });
      return;
    }

    const messageId = String(req.params.id || '').trim();
    if (!/^[A-Za-z0-9_-]{1,128}$/.test(messageId)) {
      res.status(400).json({ error: 'Некорректный идентификатор письма' });
      return;
    }

    try {
      const msgRes = await fetch(
        `https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(messageId)}?format=full`,
        {
          headers: { Authorization: `Bearer ${googleToken}` },
          signal: AbortSignal.timeout(8000),
        }
      );
      if (!msgRes.ok) {
        res.status(msgRes.status).json({ error: 'Не удалось загрузить письмо' });
        return;
      }
      const msgData = await msgRes.json();
      res.json(msgData);
    } catch {
      res.status(502).json({ error: 'Ошибка загрузки письма' });
    }
  });

  router.post('/api/gmail/send', gmailLimiter, async (req: Request, res: Response, next) => {
    const googleToken = extractSafeGoogleToken(req);
    if (!googleToken) {
      res.status(401).json({ error: 'Требуется корректный токен доступа Google' });
      return;
    }

    try {
      const payload = validateInput(gmailSendSchema, req.body);
      const safeTo = payload.to.replace(/[\r\n\0,]+/g, '').trim();
      const safeSubject = payload.subject.replace(/[\r\n\0]+/g, ' ').trim();
      if (!safeTo || !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(safeTo)) {
        res.status(400).json({ error: 'Некорректный адрес получателя' });
        return;
      }
      const rawMessage = [
        `To: ${safeTo}`,
        'Content-Type: text/plain; charset="UTF-8"',
        'MIME-Version: 1.0',
        `Subject: =?UTF-8?B?${Buffer.from(safeSubject).toString('base64')}?=`,
        '',
        payload.body,
      ].join('\r\n');

      const encodedEmail = Buffer.from(rawMessage)
        .toString('base64')
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '');

      const sendRes = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${googleToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ raw: encodedEmail }),
        signal: AbortSignal.timeout(8000),
      });

      if (!sendRes.ok) {
        res.status(sendRes.status).json({ error: 'Ошибка отправки письма через Gmail' });
        return;
      }

      const sendData = await sendRes.json();
      res.json({ success: true, data: sendData });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
