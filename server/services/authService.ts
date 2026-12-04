import fs from 'fs';
import path from 'path';
import {
  generateOtpCode,
  hashOtpCode,
  verifyOtpDigest,
} from '../utils/cryptoAuth.ts';
import { sanitizeLogMessage } from '../geminiResilience.ts';
import {
  findSessionByUserId,
  handleLogin,
  sanitizePublicUser,
  setPasswordForVerifiedUser,
} from '../quotaService.ts';

interface OtpChallengeRecord {
  digest: string;
  expiresAt: number;
  attempts: number;
  name?: string;
}

const OTP_TTL_MS = 10 * 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;
const otpChallenges = new Map<string, OtpChallengeRecord>();

let cachedFirebaseApiKey: string | null = null;
function getFirebaseApiKey(): string | null {
  if (cachedFirebaseApiKey !== null) return cachedFirebaseApiKey || null;
  try {
    const cfgPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    if (fs.existsSync(cfgPath)) {
      const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf-8'));
      cachedFirebaseApiKey = typeof cfg?.apiKey === 'string' ? cfg.apiKey : '';
      return cachedFirebaseApiKey || null;
    }
  } catch {
    // Ignore config read error
  }
  cachedFirebaseApiKey = '';
  return null;
}

export async function verifyGoogleProof(params: {
  expectedEmail: string;
  googleAccessToken?: string;
  firebaseIdToken?: string;
}): Promise<{ verified: boolean; email?: string; name?: string; reason?: string }> {
  const expected = params.expectedEmail.trim().toLowerCase();

  // 1. Prefer Firebase ID Token lookup via Firebase Identity Toolkit when available
  if (params.firebaseIdToken) {
    const apiKey = getFirebaseApiKey();
    if (apiKey) {
      try {
        const res = await fetch(
          `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ idToken: params.firebaseIdToken }),
          }
        );
        if (res.ok) {
          const data = (await res.json()) as any;
          const user = data?.users?.[0];
          const verifiedEmail = String(user?.email || '').trim().toLowerCase();
          if (user?.emailVerified && verifiedEmail === expected) {
            return {
              verified: true,
              email: verifiedEmail,
              name: typeof user?.displayName === 'string' ? user.displayName : undefined,
            };
          }
        }
      } catch (err) {
        console.warn('[AuthService] Firebase idToken verification error:', sanitizeLogMessage(String(err)));
      }
    }
  }

  // 2. Verify Google OAuth Access Token against Google UserInfo API
  if (params.googleAccessToken) {
    try {
      const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
        headers: { Authorization: `Bearer ${params.googleAccessToken}` },
      });
      if (res.ok) {
        const info = (await res.json()) as any;
        const verifiedEmail = String(info?.email || '').trim().toLowerCase();
        if (info?.email_verified && verifiedEmail === expected) {
          return {
            verified: true,
            email: verifiedEmail,
            name: typeof info?.name === 'string' ? info.name : undefined,
          };
        }
      }
    } catch (err) {
      console.warn('[AuthService] Google access token verification error:', sanitizeLogMessage(String(err)));
    }
  }

  return {
    verified: false,
    reason: 'Не удалось подтвердить учётную запись Google на сервере',
  };
}

export async function authenticateRequest(params: {
  email: string;
  password?: string;
  name?: string;
  mode?: 'login' | 'register';
  isGoogleAuth?: boolean;
  idToken?: string;
  googleAccessToken?: string;
}) {
  if (params.isGoogleAuth || params.idToken) {
    const proof = await verifyGoogleProof({
      expectedEmail: params.email,
      googleAccessToken: params.googleAccessToken,
      firebaseIdToken: params.idToken,
    });
    if (!proof.verified || !proof.email) {
      return {
        success: false,
        statusCode: 401,
        error: proof.reason || 'Требуется действительный токен Google для входа через Google OAuth',
      };
    }
    const result = handleLogin({
      email: proof.email,
      name: params.name || proof.name,
      verifiedExternally: true,
    });
    if (!result.success || !result.session) {
      return { success: false, statusCode: 401, error: result.error || 'Ошибка входа' };
    }
    return {
      success: true,
      token: result.token,
      user: sanitizePublicUser(result.session),
    };
  }

  const result = handleLogin({
    email: params.email,
    password: params.password,
    name: params.name,
    mode: params.mode,
    verifiedExternally: false,
  });

  if (!result.success || !result.session) {
    return {
      success: false,
      statusCode: result.statusCode || 401,
      error: result.error || 'Неверные учётные данные',
    };
  }

  return {
    success: true,
    token: result.token,
    user: sanitizePublicUser(result.session),
  };
}

export async function issueEmailOtp(params: {
  email: string;
  name?: string;
  googleAccessToken?: string;
}): Promise<{
  success: boolean;
  statusCode?: number;
  message?: string;
  error?: string;
}> {
  const email = params.email.trim().toLowerCase();
  if (!params.googleAccessToken) {
    return {
      success: false,
      statusCode: 503,
      error: 'Отправка 6-значного кода по email требует подключённой Google-почты. Используйте вход через Google или пароль.',
    };
  }

  // Verify that the Google OAuth token actually belongs to a verified Google account
  const proof = await verifyGoogleProof({
    expectedEmail: email,
    googleAccessToken: params.googleAccessToken,
  });

  if (!proof.verified) {
    return {
      success: false,
      statusCode: 401,
      error: 'Токен Google не подтверждает доступ к отправке кода для этого адреса.',
    };
  }

  const code = generateOtpCode();
  const digest = hashOtpCode(email, code);

  otpChallenges.set(email, {
    digest,
    expiresAt: Date.now() + OTP_TTL_MS,
    attempts: 0,
    name: params.name?.trim(),
  });

  const subject = 'Bilimora — Код подтверждения входа';
  const mailBody = `Здравствуйте!\n\nВаш одноразовый код подтверждения Bilimora: ${code}\nКод действителен 10 минут.\n\nЕсли вы не запрашивали вход, просто проигнорируйте это письмо.`;
  const rawMessage = [
    `To: ${email}`,
    'Content-Type: text/plain; charset="UTF-8"',
    'MIME-Version: 1.0',
    `Subject: =?UTF-8?B?${Buffer.from(subject).toString('base64')}?=`,
    '',
    mailBody,
  ].join('\r\n');

  const encodedEmail = Buffer.from(rawMessage)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

  const gmailRes = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${params.googleAccessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ raw: encodedEmail }),
  });

  if (!gmailRes.ok) {
    otpChallenges.delete(email);
    return {
      success: false,
      statusCode: 502,
      error: 'Не удалось отправить письмо через Gmail. Проверьте разрешения и повторите попытку.',
    };
  }

  // SECURITY: Never return the raw OTP code in HTTP response
  return {
    success: true,
    message: `Проверочный 6-значный код отправлен на ${email}. Проверьте почту.`,
  };
}

export function verifyEmailOtp(params: {
  email: string;
  code: string;
  name?: string;
}) {
  const email = params.email.trim().toLowerCase();
  const record = otpChallenges.get(email);
  if (!record) {
    return {
      success: false,
      statusCode: 400,
      error: 'Код не запрашивался или уже истёк. Запросите новый код.',
    };
  }

  if (Date.now() > record.expiresAt) {
    otpChallenges.delete(email);
    return {
      success: false,
      statusCode: 400,
      error: 'Срок действия кода истёк. Запросите новый код.',
    };
  }

  if (record.attempts >= MAX_OTP_ATTEMPTS) {
    otpChallenges.delete(email);
    return {
      success: false,
      statusCode: 429,
      error: 'Превышено количество неверных попыток ввода кода. Запросите новый код.',
    };
  }

  const matched = verifyOtpDigest(email, params.code, record.digest);
  if (!matched) {
    record.attempts += 1;
    if (record.attempts >= MAX_OTP_ATTEMPTS) {
      otpChallenges.delete(email);
    }
    return {
      success: false,
      statusCode: 401,
      error: 'Неверный код подтверждения.',
    };
  }

  otpChallenges.delete(email);
  const result = handleLogin({
    email,
    name: params.name || record.name,
    verifiedExternally: true,
  });

  if (!result.success || !result.session) {
    return { success: false, statusCode: 401, error: 'Не удалось создать сессию' };
  }

  return {
    success: true,
    token: result.token,
    user: sanitizePublicUser(result.session),
  };
}

export function updateAccountPassword(userId: string, newPassword: string): boolean {
  const session = findSessionByUserId(userId);
  if (!session) return false;
  return setPasswordForVerifiedUser(userId, newPassword);
}
