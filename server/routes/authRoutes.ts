import { Router, type Request, type Response } from 'express';
import {
  clearSessionCookie,
  createRateLimiter,
  setSessionCookie,
} from '../middleware/security.ts';
import {
  getPublicSessionResponse,
  requireAdminUser,
  requireAuthenticatedUser,
} from '../middleware/auth.ts';
import {
  authLoginSchema,
  authSendCodeSchema,
  authSetPasswordSchema,
  authVerifyCodeSchema,
  userUpgradeSchema,
  validateInput,
} from '../validators/schemas.ts';
import {
  authenticateRequest,
  issueEmailOtp,
  updateAccountPassword,
  verifyEmailOtp,
} from '../services/authService.ts';
import {
  deleteUserAccount,
  exportUserAccountData,
  findSessionByUserId,
  getSessionQuotaInfo,
  handleUpgradeSubscription,
  sanitizePublicUser,
} from '../quotaService.ts';
import { deleteUserProfile, exportUserCognitiveProfile } from '../cognitiveService.ts';

const authLimiter = createRateLimiter({
  windowMs: 5 * 60 * 1000,
  max: 20,
  message: 'Слишком много попыток входа. Повторите через 5 минут.',
});

const otpLimiter = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  max: 5,
  message: 'Превышен лимит запросов кода подтверждения. Попробуйте позже.',
  keyGenerator: (req) => `${req.ip || 'ip'}:${String((req.body as any)?.email || '').toLowerCase()}`,
});

export function createAuthRouter(): Router {
  const router = Router();

  router.get('/api/auth/session', (req: Request, res: Response) => {
    const state = getPublicSessionResponse(req);
    const quota = getSessionQuotaInfo(req.auth?.rawToken);
    res.json({
      ...state,
      quota,
    });
  });

  router.post('/api/auth/login', authLimiter, async (req: Request, res: Response, next) => {
    try {
      const payload = validateInput(authLoginSchema, req.body);
      const googleAccessToken =
        typeof req.headers['x-google-token'] === 'string'
          ? req.headers['x-google-token'].trim()
          : undefined;

      const result = await authenticateRequest({
        email: payload.email,
        password: payload.password,
        name: payload.name,
        mode: payload.mode,
        isGoogleAuth: payload.isGoogleAuth,
        idToken: payload.idToken,
        googleAccessToken,
      });

      if (!result.success || !result.token || !result.user) {
        res.status(result.statusCode || 401).json({
          error: result.error || 'Ошибка аутентификации',
          code: 'AUTH_FAILED',
        });
        return;
      }

      setSessionCookie(req, res, result.token);
      res.json({
        success: true,
        token: result.token,
        user: result.user,
      });
    } catch (err) {
      next(err);
    }
  });

  router.post('/api/auth/logout', (req: Request, res: Response) => {
    clearSessionCookie(req, res);
    res.json({ success: true });
  });

  router.post(
    '/api/auth/set-password',
    requireAuthenticatedUser,
    (req: Request, res: Response, next) => {
      try {
        const { newPassword } = validateInput(authSetPasswordSchema, req.body);
        const ok = updateAccountPassword(req.auth!.userId, newPassword);
        if (!ok) {
          res.status(404).json({ error: 'Пользователь не найден' });
          return;
        }
        res.json({ success: true, message: 'Пароль успешно обновлён.' });
      } catch (err) {
        next(err);
      }
    }
  );

  router.post('/api/auth/send-code', otpLimiter, async (req: Request, res: Response, next) => {
    try {
      const payload = validateInput(authSendCodeSchema, req.body);
      const googleAccessToken =
        typeof req.headers['x-google-token'] === 'string'
          ? req.headers['x-google-token'].trim()
          : undefined;

      const result = await issueEmailOtp({
        email: payload.email,
        name: payload.name,
        googleAccessToken,
      });

      if (!result.success) {
        res.status(result.statusCode || 400).json({ error: result.error });
        return;
      }

      res.json({
        success: true,
        message: result.message,
      });
    } catch (err) {
      next(err);
    }
  });

  router.post('/api/auth/verify-code', authLimiter, (req: Request, res: Response, next) => {
    try {
      const payload = validateInput(authVerifyCodeSchema, req.body);
      const result = verifyEmailOtp({
        email: payload.email,
        code: payload.code,
        name: payload.name,
      });

      if (!result.success || !result.token || !result.user) {
        res.status(result.statusCode || 401).json({ error: result.error });
        return;
      }

      setSessionCookie(req, res, result.token);
      res.json({
        success: true,
        token: result.token,
        user: result.user,
      });
    } catch (err) {
      next(err);
    }
  });

  const handleUserSync = (req: Request, res: Response) => {
    const quota = getSessionQuotaInfo(req.auth?.rawToken);
    const stored = req.auth?.authenticated ? findSessionByUserId(req.auth.userId) : undefined;
    res.json({
      quota,
      user: stored ? sanitizePublicUser(stored) : null,
    });
  };

  router.get('/api/user/sync', handleUserSync);
  router.post('/api/user/sync', handleUserSync);

  router.get('/api/user/export', requireAuthenticatedUser, (req: Request, res: Response) => {
    const account = exportUserAccountData(req.auth!.userId);
    const cognitiveKey = req.auth!.email || req.auth!.userId;
    const cognitiveProfile = exportUserCognitiveProfile(cognitiveKey);
    res.json({
      exportedAt: new Date().toISOString(),
      account,
      cognitiveProfile,
    });
  });

  router.delete('/api/user/account', requireAuthenticatedUser, (req: Request, res: Response) => {
    const cognitiveKey = req.auth!.email || req.auth!.userId;
    deleteUserProfile(cognitiveKey);
    const deleted = deleteUserAccount(req.auth!.userId);
    clearSessionCookie(req, res);
    res.json({ success: true, deleted });
  });

  router.post(
    '/api/user/upgrade',
    requireAuthenticatedUser,
    (req: Request, res: Response, next) => {
      try {
        const { plan, targetUserId } = validateInput(userUpgradeSchema, req.body);
        const isAdmin = req.auth!.role === 'admin';

        if (!isAdmin) {
          res.status(403).json({
            error: 'Изменение тарифного плана и повышение привилегий доступны только администратору.',
            code: 'FORBIDDEN',
          });
          return;
        }

        const effectiveTarget = targetUserId || req.auth!.userId;
        const result = handleUpgradeSubscription(effectiveTarget, plan);
        if (!result.success || !result.session) {
          res.status(404).json({ error: 'Целевой пользователь не найден' });
          return;
        }

        res.json({
          success: true,
          user: sanitizePublicUser(result.session),
          quota: getSessionQuotaInfo(req.auth?.rawToken),
        });
      } catch (err) {
        next(err);
      }
    }
  );

  // Admin inspection endpoint
  router.get('/api/admin/status', requireAdminUser, (req: Request, res: Response) => {
    res.json({
      ok: true,
      admin: req.auth?.email,
      timestamp: new Date().toISOString(),
    });
  });

  return router;
}
