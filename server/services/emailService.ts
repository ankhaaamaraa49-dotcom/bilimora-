import nodemailer, { type Transporter } from 'nodemailer';
import { sanitizeLogMessage } from '../geminiResilience.ts';

export interface AuthEmailMessage {
  to: string;
  subject: string;
  text: string;
  html?: string;
  purpose: 'otp' | 'verify' | 'reset';
}

export interface EmailSendResult {
  sent: boolean;
  configured: boolean;
  provider?: 'resend' | 'smtp' | 'gmail' | 'test';
  reasonCode?: 'EMAIL_TRANSPORT_NOT_CONFIGURED' | 'EMAIL_TIMEOUT' | 'EMAIL_DELIVERY_FAILED';
  error?: string;
}

export type TestEmailTransport = (message: AuthEmailMessage) => Promise<void> | void;

let testEmailTransport: TestEmailTransport | null = null;
let cachedSmtpTransporter: Transporter | null = null;
let cachedSmtpSignature: string | null = null;

export function setEmailTransportForTests(transport: TestEmailTransport | null): void {
  testEmailTransport = transport;
}

function getEmailFrom(): string {
  return process.env.EMAIL_FROM?.trim() || process.env.SMTP_USER?.trim() || 'Bilimora <no-reply@bilimora.edu>';
}

function getResendConfig() {
  const apiKey = process.env.RESEND_API_KEY?.trim() || '';
  return apiKey ? { apiKey, from: getEmailFrom() } : null;
}

function getSmtpConfig() {
  const host = process.env.SMTP_HOST?.trim() || '';
  if (!host) return null;
  const port = Number(process.env.SMTP_PORT || '587');
  const secure = process.env.SMTP_SECURE === 'true' || port === 465;
  const user = process.env.SMTP_USER?.trim() || '';
  const pass = process.env.SMTP_PASS?.trim() || '';
  return {
    host,
    port: Number.isFinite(port) && port > 0 ? port : 587,
    secure,
    user,
    pass,
    from: getEmailFrom(),
  };
}

export function isServerEmailTransportConfigured(): boolean {
  if (testEmailTransport) return true;
  if (getResendConfig()) return true;
  const smtp = getSmtpConfig();
  return Boolean(smtp && smtp.host);
}

function getOrCreateSmtpTransporter() {
  const cfg = getSmtpConfig();
  if (!cfg) return null;
  const signature = `${cfg.host}:${cfg.port}:${cfg.secure}:${cfg.user}`;
  if (!cachedSmtpTransporter || cachedSmtpSignature !== signature) {
    cachedSmtpTransporter = nodemailer.createTransport({
      host: cfg.host,
      port: cfg.port,
      secure: cfg.secure,
      ...(cfg.user && cfg.pass ? { auth: { user: cfg.user, pass: cfg.pass } } : {}),
      connectionTimeout: 8000,
      greetingTimeout: 8000,
      socketTimeout: 10000,
    });
    cachedSmtpSignature = signature;
  }
  return { transporter: cachedSmtpTransporter, from: cfg.from };
}

function encodeRawGmailMessage(to: string, subject: string, textBody: string): string {
  const rawMessage = [
    `To: ${to}`,
    'Content-Type: text/plain; charset="UTF-8"',
    'MIME-Version: 1.0',
    `Subject: =?UTF-8?B?${Buffer.from(subject).toString('base64')}?=`,
    '',
    textBody,
  ].join('\r\n');

  return Buffer.from(rawMessage)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

export async function sendAuthEmail(
  message: AuthEmailMessage,
  options?: { googleAccessToken?: string }
): Promise<EmailSendResult> {
  if (testEmailTransport) {
    try {
      await testEmailTransport(message);
      return { sent: true, configured: true, provider: 'test' };
    } catch (err) {
      return {
        sent: false,
        configured: true,
        provider: 'test',
        reasonCode: 'EMAIL_DELIVERY_FAILED',
        error: sanitizeLogMessage(String(err)),
      };
    }
  }

  // 1. Transactional email via Resend HTTPS API
  const resend = getResendConfig();
  if (resend) {
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resend.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: resend.from,
          to: [message.to],
          subject: message.subject,
          text: message.text,
          ...(message.html ? { html: message.html } : {}),
        }),
        signal: AbortSignal.timeout(8000),
      });

      if (res.ok) {
        return { sent: true, configured: true, provider: 'resend' };
      }
      const errText = await res.text().catch(() => '');
      console.warn(
        '[EmailService] Resend API error:',
        res.status,
        sanitizeLogMessage(errText.slice(0, 200))
      );
      return {
        sent: false,
        configured: true,
        provider: 'resend',
        reasonCode: 'EMAIL_DELIVERY_FAILED',
        error: 'Почтовый сервис временно отклонил отправку письма. Повторите попытку позже.',
      };
    } catch (err: any) {
      const isTimeout = err?.name === 'AbortError' || err?.name === 'TimeoutError';
      console.warn('[EmailService] Resend transport exception:', sanitizeLogMessage(String(err)));
      return {
        sent: false,
        configured: true,
        provider: 'resend',
        reasonCode: isTimeout ? 'EMAIL_TIMEOUT' : 'EMAIL_DELIVERY_FAILED',
        error: isTimeout
          ? 'Превышено время ожидания почтового сервера.'
          : 'Не удалось связаться с почтовым сервисом.',
      };
    }
  }

  // 2. Transactional email via SMTP (nodemailer)
  const smtp = getOrCreateSmtpTransporter();
  if (smtp) {
    try {
      await smtp.transporter.sendMail({
        from: smtp.from,
        to: message.to,
        subject: message.subject,
        text: message.text,
        ...(message.html ? { html: message.html } : {}),
      });
      return { sent: true, configured: true, provider: 'smtp' };
    } catch (err: any) {
      const isTimeout = String(err?.code || '').toUpperCase().includes('TIME');
      console.warn('[EmailService] SMTP delivery error:', sanitizeLogMessage(String(err)));
      return {
        sent: false,
        configured: true,
        provider: 'smtp',
        reasonCode: isTimeout ? 'EMAIL_TIMEOUT' : 'EMAIL_DELIVERY_FAILED',
        error: isTimeout
          ? 'Превышено время ожидания SMTP-сервера.'
          : 'Не удалось отправить письмо через SMTP-сервер.',
      };
    }
  }

  // 3. Fallback: authenticated Gmail OAuth access token provided explicitly
  if (options?.googleAccessToken) {
    try {
      const encodedEmail = encodeRawGmailMessage(message.to, message.subject, message.text);
      const gmailRes = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${options.googleAccessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ raw: encodedEmail }),
        signal: AbortSignal.timeout(8000),
      });
      if (gmailRes.ok) {
        return { sent: true, configured: true, provider: 'gmail' };
      }
      return {
        sent: false,
        configured: true,
        provider: 'gmail',
        reasonCode: 'EMAIL_DELIVERY_FAILED',
        error: 'Не удалось отправить письмо через Gmail API. Проверьте разрешения и повторите попытку.',
      };
    } catch {
      return {
        sent: false,
        configured: true,
        provider: 'gmail',
        reasonCode: 'EMAIL_TIMEOUT',
        error: 'Превышено время ожидания ответа от Gmail API при отправке письма.',
      };
    }
  }

  return {
    sent: false,
    configured: false,
    reasonCode: 'EMAIL_TRANSPORT_NOT_CONFIGURED',
    error:
      'Почтовый транспорт сервера (SMTP или Resend) ещё не настроен. Используйте вход через Google или Email + Пароль.',
  };
}
