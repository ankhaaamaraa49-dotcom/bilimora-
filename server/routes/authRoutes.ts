import { Router, type Request, type Response } from 'express';
import { getAllowedGoogleDomains, getAppBaseUrl } from '../config/env.ts';
import {
  clearSessionCookie,
  createRateLimiter,
  isOriginAllowed,
  setSessionCookie,
} from '../middleware/security.ts';
import {
  exportSignedStorageBundle,
  flushAllPendingStores,
  verifyAndRestoreStorageBundle,
} from '../utils/atomicStore.ts';
import {
  getPublicSessionResponse,
  requireAdminUser,
  requireAuthenticatedUser,
} from '../middleware/auth.ts';
import {
  authAdminClaimSchema,
  authForgotPasswordSchema,
  authLoginSchema,
  authProfileUpdateSchema,
  authRegisterSchema,
  authResendVerificationSchema,
  authResetPasswordSchema,
  authSendCodeSchema,
  authSendTempPasswordSchema,
  authSetPasswordSchema,
  authVerifyCodeSchema,
  authVerifyEmailSchema,
  safetyConsentSchema,
  safetyPruneSchema,
  storageRestoreSchema,
  userUpgradeSchema,
  validateInput,
} from '../validators/schemas.ts';
import {
  authenticateRequest,
  issueEmailOtp,
  issueTempLoginPassword,
  registerWithPassword,
  requestPasswordReset,
  resendVerificationEmail,
  resetPasswordWithProof,
  updateAccountPassword,
  verifyEmailOtp,
  verifyRegisteredEmail,
} from '../services/authService.ts';
import { isServerEmailTransportConfigured } from '../services/emailService.ts';
import {
  claimInitialAdminAccount,
  deleteUserAccount,
  exportUserAccountData,
  findSessionByUserId,
  getSessionQuotaInfo,
  getUserSafetyPolicy,
  handleUpgradeSubscription,
  isAdminBootstrapAvailable,
  isNicknameAvailable,
  listPublicAccountsForAdmin,
  markUserPrunedNow,
  sanitizePublicUser,
  updateUserProfile,
  updateUserSafetyPolicy,
} from '../quotaService.ts';
import {
  eraseUserProfileCompletely,
  exportUserCognitiveProfile,
  pruneCognitiveHistoryRetention,
} from '../cognitiveService.ts';
import {
  deleteThinkingAndCapabilitiesData,
  getUserCapabilityMetrics,
  getUserThinkingModalityScores,
} from '../services/universalThinkingEngine.ts';
import {
  deleteProgramStatesForUser,
  getOrInitProgramState,
} from '../services/developmentProgramsService.ts';
import {
  deleteResearchSessionsForUser,
  getResearchSessionsForUser,
} from '../researchStore.ts';
import {
  deleteShivaWorkspacesForUser,
  getShivaWorkspaceState,
  pruneShivaWorkspacesRetention,
} from '../services/shivaEngine.ts';

function resolveRequestAppBaseUrl(req: Request): string {
  const configured = getAppBaseUrl();
  if (configured) return configured;
  const host = req.get('host');
  if (host) {
    const rawProto = req.headers['x-forwarded-proto']
      ? String(req.headers['x-forwarded-proto']).split(',')[0].trim().toLowerCase()
      : (req.protocol || 'https').toLowerCase();
    const proto = rawProto === 'http' || rawProto === 'https' ? rawProto : 'https';
    const candidate = `${proto}://${host}`;
    try {
      const parsed = new URL(candidate);
      if (isOriginAllowed(parsed.origin)) {
        return parsed.origin;
      }
    } catch {
      return '';
    }
  }
  return '';
}

const authLimiter = createRateLimiter({
  windowMs: 5 * 60 * 1000,
  max: 25,
  message: 'Слишком много попыток входа. Повторите через 5 минут.',
  keyGenerator: (req) => {
    const email = String((req.body as any)?.email || '').trim().toLowerCase();
    return `${req.ip || 'ip'}:${email || 'anon'}`;
  },
});

const otpLimiter = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  max: 8,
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
      capabilities: {
        emailDeliveryConfigured: isServerEmailTransportConfigured(),
        googleAllowedDomainsConfigured: getAllowedGoogleDomains().length > 0,
        adminBootstrapAvailable: isAdminBootstrapAvailable(),
      },
    });
  });

  router.post('/api/auth/admin-claim', authLimiter, (req: Request, res: Response, next) => {
    try {
      const payload = validateInput(authAdminClaimSchema, req.body);
      const result = claimInitialAdminAccount({
        email: payload.email,
        password: payload.password,
        name: payload.name,
      });

      if (!result.success || !result.token || !result.session) {
        res.status(result.statusCode || 403).json({
          error: result.error || 'Первичная настройка администратора недоступна',
          code: result.errorCode || 'ADMIN_CLAIM_UNAVAILABLE',
        });
        return;
      }

      setSessionCookie(req, res, result.token);
      res.status(201).json({
        success: true,
        token: result.token,
        user: sanitizePublicUser(result.session),
        adminBootstrapAvailable: false,
      });
    } catch (err) {
      next(err);
    }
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
        nickname: payload.nickname,
        preferredLang: payload.preferredLang,
        mode: payload.mode,
        isGoogleAuth: payload.isGoogleAuth,
        idToken: payload.idToken,
        googleAccessToken,
      });

      if (!result.success || !result.token || !result.user) {
        res.status(result.statusCode || 401).json({
          error: result.error || 'Ошибка аутентификации',
          code: result.errorCode || 'AUTH_FAILED',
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

  router.post('/api/auth/register', authLimiter, async (req: Request, res: Response, next) => {
    try {
      const payload = validateInput(authRegisterSchema, req.body);
      const result = await registerWithPassword({
        email: payload.email,
        password: payload.password,
        name: payload.name,
        nickname: payload.nickname,
        preferredLang: payload.preferredLang,
        appBaseUrl: resolveRequestAppBaseUrl(req),
      });

      if (!result.success) {
        res.status(result.statusCode || 400).json({
          error: result.error || 'Ошибка регистрации',
          code: result.errorCode || 'REGISTER_FAILED',
        });
        return;
      }

      if (result.requiresVerification) {
        res.status(201).json({
          success: true,
          requiresVerification: true,
          email: payload.email,
          retryAfterSeconds: result.retryAfterSeconds,
          code: result.errorCode,
          message: result.message,
        });
        return;
      }

      if (result.token && result.user) {
        setSessionCookie(req, res, result.token);
      }

      res.status(201).json({
        success: true,
        requiresVerification: false,
        verificationSkippedReason: result.verificationSkippedReason,
        token: result.token,
        user: result.user,
        message: result.message,
      });
    } catch (err) {
      next(err);
    }
  });

  router.post('/api/auth/verify-email', authLimiter, (req: Request, res: Response, next) => {
    try {
      const payload = validateInput(authVerifyEmailSchema, req.body);
      const result = verifyRegisteredEmail({
        email: payload.email,
        code: payload.code,
        token: payload.token,
      });

      if (!result.success || !result.token || !result.user) {
        res.status(result.statusCode || 400).json({
          error: result.error || 'Не удалось подтвердить email',
          code: result.errorCode || 'EMAIL_VERIFICATION_FAILED',
        });
        return;
      }

      setSessionCookie(req, res, result.token);
      res.json({
        success: true,
        token: result.token,
        user: result.user,
        message: 'Email подтверждён, аккаунт активирован.',
      });
    } catch (err) {
      next(err);
    }
  });

  router.post(
    '/api/auth/resend-verification',
    otpLimiter,
    async (req: Request, res: Response, next) => {
      try {
        const payload = validateInput(authResendVerificationSchema, req.body);
        const result = await resendVerificationEmail({
          email: payload.email,
          appBaseUrl: resolveRequestAppBaseUrl(req),
        });

        if (!result.success) {
          res.status(result.statusCode || 400).json({
            error: result.error,
            code: result.errorCode || 'RESEND_FAILED',
            retryAfterSeconds: result.retryAfterSeconds,
          });
          return;
        }

        res.json({
          success: true,
          retryAfterSeconds: result.retryAfterSeconds,
          message: result.message,
        });
      } catch (err) {
        next(err);
      }
    }
  );

  router.post('/api/auth/forgot-password', otpLimiter, async (req: Request, res: Response, next) => {
    try {
      const payload = validateInput(authForgotPasswordSchema, req.body);
      const result = await requestPasswordReset({
        email: payload.email,
        appBaseUrl: resolveRequestAppBaseUrl(req),
      });

      if (!result.success) {
        res.status(result.statusCode || 400).json({
          error: result.error,
          code: result.errorCode || 'FORGOT_PASSWORD_FAILED',
          retryAfterSeconds: result.retryAfterSeconds,
        });
        return;
      }

      res.json({
        success: true,
        retryAfterSeconds: result.retryAfterSeconds,
        message: result.message,
      });
    } catch (err) {
      next(err);
    }
  });

  router.post('/api/auth/reset-password', authLimiter, (req: Request, res: Response, next) => {
    try {
      const payload = validateInput(authResetPasswordSchema, req.body);
      const result = resetPasswordWithProof({
        email: payload.email,
        code: payload.code,
        token: payload.token,
        newPassword: payload.newPassword,
      });

      if (!result.success) {
        res.status(result.statusCode || 400).json({
          error: result.error || 'Не удалось сбросить пароль',
          code: result.errorCode || 'RESET_PASSWORD_FAILED',
        });
        return;
      }

      clearSessionCookie(req, res);
      res.json({
        success: true,
        message: result.message,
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
        const result = updateAccountPassword(req.auth!.userId, newPassword);
        if (!result.success || !result.token) {
          res.status(404).json({ error: 'Пользователь не найден' });
          return;
        }
        setSessionCookie(req, res, result.token);
        res.json({
          success: true,
          token: result.token,
          message: 'Пароль успешно обновлён. Прежние сессии завершены.',
        });
      } catch (err) {
        next(err);
      }
    }
  );

  router.get('/api/auth/check-nickname', authLimiter, (req: Request, res: Response) => {
    const raw = typeof req.query.nickname === 'string' ? req.query.nickname : '';
    const excludeUserId = req.auth?.authenticated ? req.auth.userId : undefined;
    const check = isNicknameAvailable(raw, excludeUserId);
    res.json({
      valid: Boolean(check.normalized),
      available: check.available,
      nickname: check.normalized,
    });
  });

  router.patch(
    '/api/auth/profile',
    requireAuthenticatedUser,
    (req: Request, res: Response, next) => {
      try {
        const payload = validateInput(authProfileUpdateSchema, req.body);
        const result = updateUserProfile(req.auth!.userId, {
          name: payload.name,
          nickname: payload.nickname,
          preferredLang: payload.preferredLang,
        });
        if (!result.success || !result.session) {
          res.status(result.statusCode || 400).json({
            error: result.error || 'Не удалось обновить профиль',
            code: result.errorCode || 'PROFILE_UPDATE_FAILED',
          });
          return;
        }
        res.json({
          success: true,
          user: sanitizePublicUser(result.session),
        });
      } catch (err) {
        next(err);
      }
    }
  );

  router.post('/api/auth/send-password', otpLimiter, async (req: Request, res: Response, next) => {
    try {
      const payload = validateInput(authSendTempPasswordSchema, req.body);
      const googleAccessToken =
        typeof req.headers['x-google-token'] === 'string'
          ? req.headers['x-google-token'].trim()
          : undefined;

      const result = await issueTempLoginPassword({
        email: payload.email,
        lang: payload.lang,
        googleAccessToken,
      });

      if (!result.success) {
        res.status(result.statusCode || 400).json({
          error: result.error,
          code: result.errorCode || 'TEMP_PASSWORD_SEND_FAILED',
          retryAfterSeconds: result.retryAfterSeconds,
        });
        return;
      }

      res.json({
        success: true,
        retryAfterSeconds: result.retryAfterSeconds,
        message: result.message,
      });
    } catch (err) {
      next(err);
    }
  });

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
        nickname: payload.nickname,
        lang: payload.lang,
        googleAccessToken,
      });

      if (!result.success) {
        res.status(result.statusCode || 400).json({
          error: result.error,
          code: result.errorCode || 'OTP_SEND_FAILED',
          retryAfterSeconds: result.retryAfterSeconds,
        });
        return;
      }

      res.json({
        success: true,
        retryAfterSeconds: result.retryAfterSeconds,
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
        nickname: payload.nickname,
        preferredLang: payload.preferredLang,
      });

      if (!result.success || !result.token || !result.user) {
        res.status(result.statusCode || 401).json({
          error: result.error,
          code: result.errorCode || 'OTP_VERIFY_FAILED',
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

  router.get('/api/safety/policy', requireAuthenticatedUser, (req: Request, res: Response) => {
    const policy = getUserSafetyPolicy(req.auth!.userId);
    if (!policy) {
      res.status(404).json({ error: 'Пользователь не найден', code: 'USER_NOT_FOUND' });
      return;
    }
    res.json({ policy });
  });

  router.post('/api/safety/consent', requireAuthenticatedUser, (req: Request, res: Response, next) => {
    try {
      const payload = validateInput(safetyConsentSchema, req.body);
      if (payload.confirmParentalConsent && !payload.parentEmail) {
        const existing = getUserSafetyPolicy(req.auth!.userId);
        if (!existing?.maskedParentEmail) {
          res.status(400).json({
            error: 'Укажите email родителя или законного представителя для подтверждения согласия.',
            code: 'PARENT_EMAIL_REQUIRED',
          });
          return;
        }
      }
      const policy = updateUserSafetyPolicy(req.auth!.userId, {
        ageCategory: payload.ageCategory,
        accountType: payload.accountType,
        schoolDomain: payload.schoolDomain,
        parentEmail: payload.parentEmail || undefined,
        confirmParentalConsent: payload.confirmParentalConsent,
        chatRetentionDays: payload.chatRetentionDays,
      });
      if (!policy) {
        res.status(404).json({ error: 'Пользователь не найден', code: 'USER_NOT_FOUND' });
        return;
      }
      const stored = findSessionByUserId(req.auth!.userId);
      res.json({
        success: true,
        policy,
        user: stored ? sanitizePublicUser(stored) : null,
      });
    } catch (err) {
      next(err);
    }
  });

  router.post('/api/safety/prune', requireAuthenticatedUser, (req: Request, res: Response, next) => {
    try {
      const payload = validateInput(safetyPruneSchema, req.body || {});
      const policy = getUserSafetyPolicy(req.auth!.userId);
      if (!policy) {
        res.status(404).json({ error: 'Пользователь не найден', code: 'USER_NOT_FOUND' });
        return;
      }
      const retentionDays = payload.retentionDaysOverride ?? policy.chatRetentionDays;
      const userKeys = Array.from(
        new Set([req.auth!.email, req.auth!.userId].filter(Boolean) as string[])
      );
      const cognitivePruned = pruneCognitiveHistoryRetention(userKeys, retentionDays);
      const shivaPruned = pruneShivaWorkspacesRetention(userKeys, retentionDays);
      const lastPrunedAt = markUserPrunedNow(req.auth!.userId);
      flushAllPendingStores();
      res.json({
        success: true,
        retentionDays,
        prunedCount: cognitivePruned + shivaPruned,
        breakdown: {
          cognitiveEntries: cognitivePruned,
          shivaEntries: shivaPruned,
        },
        lastPrunedAt,
      });
    } catch (err) {
      next(err);
    }
  });

  router.get('/api/user/export', requireAuthenticatedUser, (req: Request, res: Response) => {
    flushAllPendingStores();
    const account = exportUserAccountData(req.auth!.userId);
    const safetyPolicy = getUserSafetyPolicy(req.auth!.userId);
    const cognitiveKey = req.auth!.email || req.auth!.userId;
    const userKeys = Array.from(
      new Set([req.auth!.email, req.auth!.userId].filter(Boolean) as string[])
    );
    const cognitiveProfile = exportUserCognitiveProfile(cognitiveKey);
    const thinkingModalities = getUserThinkingModalityScores(cognitiveKey);
    const cognitiveCapabilities = getUserCapabilityMetrics(cognitiveKey);
    const programs = {
      days30: getOrInitProgramState(cognitiveKey, '30_days'),
      days90: getOrInitProgramState(cognitiveKey, '90_days'),
    };
    const researchSessions = getResearchSessionsForUser(userKeys);
    const shivaState = getShivaWorkspaceState(cognitiveKey);

    res.json({
      exportedAt: new Date().toISOString(),
      account,
      safetyPolicy,
      cognitiveProfile,
      thinkingModalities,
      cognitiveCapabilities,
      programs,
      researchSessions,
      shivaState,
    });
  });

  router.delete('/api/user/account', requireAuthenticatedUser, (req: Request, res: Response) => {
    const userKeys = Array.from(
      new Set([req.auth!.email, req.auth!.userId].filter(Boolean) as string[])
    );
    eraseUserProfileCompletely(userKeys);
    for (const key of userKeys) {
      deleteThinkingAndCapabilitiesData(key);
      deleteProgramStatesForUser(key);
    }
    deleteResearchSessionsForUser(userKeys);
    deleteShivaWorkspacesForUser(userKeys);
    const deleted = deleteUserAccount(req.auth!.userId);
    flushAllPendingStores();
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

  // Admin inspection & signed backup/restore endpoints
  router.get('/api/admin/status', requireAdminUser, (req: Request, res: Response) => {
    res.json({
      ok: true,
      admin: req.auth?.email,
      timestamp: new Date().toISOString(),
    });
  });

  router.get('/api/admin/accounts', requireAdminUser, (req: Request, res: Response) => {
    const q = typeof req.query.q === 'string' ? req.query.q.slice(0, 120) : '';
    const directory = listPublicAccountsForAdmin(q);
    res.json(directory);
  });

  router.get('/api/admin/storage/backup-bundle', requireAdminUser, (_req: Request, res: Response) => {
    const bundle = exportSignedStorageBundle();
    res.json(bundle);
  });

  router.post(
    '/api/admin/storage/verify-restore',
    requireAdminUser,
    (req: Request, res: Response, next) => {
      try {
        const payload = validateInput(storageRestoreSchema, req.body);
        const result = verifyAndRestoreStorageBundle(payload.bundle as any, {
          dryRun: payload.dryRun,
        });
        if (!result.validSignature || result.error) {
          res.status(400).json({
            ...result,
            code: 'BACKUP_VERIFICATION_FAILED',
          });
          return;
        }
        res.json(result);
      } catch (err) {
        next(err);
      }
    }
  );

  return router;
}
