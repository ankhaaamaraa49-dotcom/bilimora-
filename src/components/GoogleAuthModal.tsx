import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  Sparkles,
  LogOut,
  Check,
  ArrowRight,
  ArrowLeft,
  Mail,
  Send,
  RefreshCw,
  KeyRound,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  ShieldCheck,
  Download,
  Trash2,
  School,
} from 'lucide-react';
import type { UserAccount, UserSafetyPolicyClient } from '../types.ts';
import {
  googleSignIn,
  connectGoogleGmailAccess,
  getGmailAccessToken,
  logoutGoogle,
  GoogleAuthError,
} from '../services/googleAuth.ts';
import {
  ApiClientError,
  AUTH_REQUEST_TIMEOUT_MS,
  apiFetch,
  purgeLegacyAuthStorage,
  setVolatileSessionToken,
} from '../services/apiClient.ts';

export type AuthModalInitialAction =
  | { type: 'verify'; token: string }
  | { type: 'reset'; token: string }
  | null;

interface GoogleAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: UserAccount | null;
  onLogin: (account: UserAccount, token?: string) => void;
  onLogout: () => void;
  emailDeliveryConfigured?: boolean;
  initialAction?: AuthModalInitialAction;
  onClearInitialAction?: () => void;
}

type AuthMode = 'login' | 'register' | 'email-code' | 'forgot' | 'verify-email';

function isValidEmailFormat(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

function validateStrongPassword(password: string): string | null {
  if (password.length < 8) {
    return 'Пароль должен содержать минимум 8 символов';
  }
  if (!/\p{L}/u.test(password) || !/[\d\W_]/u.test(password)) {
    return 'Пароль должен содержать хотя бы одну букву и одну цифру или спецсимвол';
  }
  return null;
}

export const GoogleAuthModal: React.FC<GoogleAuthModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  onLogin,
  onLogout,
  emailDeliveryConfigured,
  initialAction,
  onClearInitialAction,
}) => {
  const [authMode, setAuthMode] = useState<AuthMode>('login');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [nameInput, setNameInput] = useState('');
  const [codeInput, setCodeInput] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [codeSent, setCodeSent] = useState(false);
  const [codeMessage, setCodeMessage] = useState('');
  const [error, setError] = useState('');
  const [errorCode, setErrorCode] = useState('');
  const [successBanner, setSuccessBanner] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);
  const [retryHandler, setRetryHandler] = useState<(() => void) | null>(null);

  // Forgot password multi-step state
  const [forgotStep, setForgotStep] = useState<'request' | 'confirm'>('request');
  const [resetTokenFromLink, setResetTokenFromLink] = useState('');

  // Account profile & password setup state
  const [activeTab, setActiveTab] = useState<'profile' | 'gmail'>('profile');
  const [newProfilePassword, setNewProfilePassword] = useState('');
  const [confirmProfilePassword, setConfirmProfilePassword] = useState('');
  const [showProfilePassword, setShowProfilePassword] = useState(false);
  const [profilePassMessage, setProfilePassMessage] = useState('');
  const [profilePassError, setProfilePassError] = useState('');
  const [savingProfilePass, setSavingProfilePass] = useState(false);

  // Minor Safety, School Policy & Data Rights state
  const [safetyPolicy, setSafetyPolicy] = useState<UserSafetyPolicyClient | null>(
    currentUser?.safetyPolicy || null
  );
  const [ageBand, setAgeBand] = useState<'under_13' | 'teen_13_17' | 'adult'>(
    currentUser?.safetyPolicy?.ageCategory || 'adult'
  );
  const [accountTypeInput, setAccountTypeInput] = useState<'standard' | 'school'>(
    currentUser?.safetyPolicy?.accountType || 'standard'
  );
  const [schoolDomainInput, setSchoolDomainInput] = useState(
    currentUser?.safetyPolicy?.schoolDomain || ''
  );
  const [parentEmailInput, setParentEmailInput] = useState('');
  const [retentionDaysInput, setRetentionDaysInput] = useState<number>(
    currentUser?.safetyPolicy?.chatRetentionDays || 90
  );
  const [savingSafety, setSavingSafety] = useState(false);
  const [safetyMessage, setSafetyMessage] = useState('');
  const [safetyError, setSafetyError] = useState('');
  const [pruningData, setPruningData] = useState(false);
  const [exportingData, setExportingData] = useState(false);
  const [confirmDeleteStep, setConfirmDeleteStep] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);

  // Gmail Workspace integration state
  const [gmailMessages, setGmailMessages] = useState<any[]>([]);
  const [loadingGmail, setLoadingGmail] = useState(false);
  const [connectingGmail, setConnectingGmail] = useState(false);
  const [gmailError, setGmailError] = useState('');
  const [sendTo, setSendTo] = useState('');
  const [sendSubject, setSendSubject] = useState('');
  const [sendBody, setSendBody] = useState('');
  const [sendingEmail, setSendingEmail] = useState(false);
  const [sendSuccess, setSendSuccess] = useState('');
  const [hasGmailToken, setHasGmailToken] = useState(false);

  const submitLockRef = useRef(false);

  // Cooldown countdown timer for OTP / Verification / Password Reset resend
  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setCooldownSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldownSeconds]);

  // Reset transient flags when modal closes so it never gets stuck in loading state
  useEffect(() => {
    if (!isOpen) {
      submitLockRef.current = false;
      setIsLoading(false);
      setRetryHandler(null);
    }
  }, [isOpen]);

  // Sync safety policy and Gmail incremental token status when modal opens
  useEffect(() => {
    let active = true;
    if (!isOpen || !currentUser) {
      setHasGmailToken(false);
      return;
    }
    setConfirmDeleteStep(false);
    setSafetyMessage('');
    setSafetyError('');
    apiFetch<{ policy: UserSafetyPolicyClient }>('/api/safety/policy')
      .then((res) => {
        if (!active || !res?.policy) return;
        setSafetyPolicy(res.policy);
        setAgeBand(res.policy.ageCategory);
        setAccountTypeInput(res.policy.accountType);
        setSchoolDomainInput(res.policy.schoolDomain || '');
        setRetentionDaysInput(res.policy.chatRetentionDays || 90);
      })
      .catch(() => {});

    getGmailAccessToken()
      .then((tok) => {
        if (active) setHasGmailToken(Boolean(tok));
      })
      .catch(() => {
        if (active) setHasGmailToken(false);
      });
    return () => {
      active = false;
    };
  }, [isOpen, currentUser]);

  // Handle deep-link ?verifyToken=... or ?resetToken=... cleanly
  useEffect(() => {
    if (!isOpen || !initialAction) return;

    if (initialAction.type === 'reset') {
      setAuthMode('forgot');
      setForgotStep('confirm');
      setResetTokenFromLink(initialAction.token);
      setError('');
      setErrorCode('');
      setCodeMessage('Введите новый пароль для завершения восстановления аккаунта.');
      onClearInitialAction?.();
      return;
    }

    if (initialAction.type === 'verify') {
      setAuthMode('verify-email');
      setError('');
      setErrorCode('');
      setIsLoading(true);
      apiFetch<{ user: any; token?: string; message?: string }>('/api/auth/verify-email', {
        method: 'POST',
        timeoutMs: AUTH_REQUEST_TIMEOUT_MS,
        body: { token: initialAction.token },
      })
        .then((data) => {
          purgeLegacyAuthStorage();
          if (data.token) setVolatileSessionToken(data.token);
          const account: UserAccount = {
            email: data.user.email,
            name: data.user.name,
            role: data.user.role,
            plan: data.user.role === 'admin' ? 'admin' : data.user.plan,
            safetyPolicy: data.user.safetyPolicy,
          };
          onLogin(account, data.token);
          onClose();
        })
        .catch((err: any) => {
          setError(err?.message || 'Ссылка подтверждения недействительна или истекла.');
          setErrorCode(err?.code || '');
        })
        .finally(() => {
          setIsLoading(false);
          onClearInitialAction?.();
        });
    }
  }, [isOpen, initialAction, onClearInitialAction, onLogin, onClose]);

  if (!isOpen) return null;

  const switchMode = (nextMode: AuthMode) => {
    setAuthMode(nextMode);
    setError('');
    setErrorCode('');
    setSuccessBanner('');
    setRetryHandler(null);
    if (nextMode !== 'forgot') {
      setForgotStep('request');
      setResetTokenFromLink('');
    }
    if (nextMode === 'email-code' || nextMode === 'verify-email' || nextMode === 'forgot') {
      setCodeInput('');
    }
  };

  const handleRequestFailure = (err: unknown, retryFn?: () => void) => {
    if (err instanceof GoogleAuthError) {
      setError(err.message);
      setErrorCode(err.code);
      setRetryHandler(err.code === 'NETWORK_ERROR' && retryFn ? () => retryFn : null);
      return;
    }
    if (err instanceof ApiClientError) {
      setError(err.message);
      setErrorCode(err.code);
      const isRetryable =
        err.status === 0 || err.status === 408 || err.status === 502 || err.status === 504;
      setRetryHandler(isRetryable && retryFn ? () => retryFn : null);
      return;
    }
    setError((err as any)?.message || 'Произошла ошибка. Попробуйте ещё раз.');
    setErrorCode('UNKNOWN');
    setRetryHandler(retryFn ? () => retryFn : null);
  };

  const toUserAccount = (user: any): UserAccount => ({
    email: user.email,
    name: user.name,
    role: user.role,
    plan: user.role === 'admin' ? 'admin' : user.plan,
    safetyPolicy: user.safetyPolicy,
  });

  // 1. Google Sign-In (minimal OIDC scopes: openid, email, profile)
  const handleRealGoogleSignIn = async () => {
    if (submitLockRef.current || isLoading) return;
    submitLockRef.current = true;
    setIsLoading(true);
    setError('');
    setErrorCode('');
    setSuccessBanner('');
    setRetryHandler(null);

    try {
      const authResult = await googleSignIn();
      const email = authResult.user.email || '';
      const name = authResult.user.displayName || email.split('@')[0] || 'Пользователь Google';

      const data = await apiFetch<{ user: any; token?: string }>('/api/auth/login', {
        method: 'POST',
        timeoutMs: AUTH_REQUEST_TIMEOUT_MS,
        headers: authResult.accessToken ? { 'x-google-token': authResult.accessToken } : undefined,
        body: {
          email,
          name,
          isGoogleAuth: true,
          idToken: authResult.idToken,
        },
      });

      purgeLegacyAuthStorage();
      if (data.token) setVolatileSessionToken(data.token);
      onLogin(toUserAccount(data.user), data.token);
      onClose();
    } catch (err) {
      handleRequestFailure(err, handleRealGoogleSignIn);
    } finally {
      submitLockRef.current = false;
      setIsLoading(false);
    }
  };

  // 2. Request 6-digit Email OTP
  const handleSendEmailCode = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (submitLockRef.current || isLoading || cooldownSeconds > 0) return;

    const email = emailInput.trim().toLowerCase();
    if (!isValidEmailFormat(email)) {
      setError('Введите корректный email адрес');
      return;
    }

    submitLockRef.current = true;
    setIsLoading(true);
    setError('');
    setErrorCode('');
    setCodeMessage('');
    setRetryHandler(null);

    try {
      const gmailToken = (await getGmailAccessToken()) || '';
      const data = await apiFetch<{ message?: string; retryAfterSeconds?: number }>(
        '/api/auth/send-code',
        {
          method: 'POST',
          timeoutMs: AUTH_REQUEST_TIMEOUT_MS,
          headers: gmailToken ? { 'x-google-token': gmailToken } : undefined,
          body: {
            email,
            name: nameInput.trim() || undefined,
          },
        }
      );

      setCodeSent(true);
      setCooldownSeconds(data.retryAfterSeconds || 60);
      setCodeMessage(data.message || 'Проверочный 6-значный код отправлен на ваш email.');
      setAuthMode('email-code');
    } catch (err) {
      handleRequestFailure(err, () => handleSendEmailCode());
    } finally {
      submitLockRef.current = false;
      setIsLoading(false);
    }
  };

  // 3. Verify 6-digit Email OTP
  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitLockRef.current || isLoading) return;

    const email = emailInput.trim().toLowerCase();
    const code = codeInput.trim();

    if (!isValidEmailFormat(email)) {
      setError('Введите корректный email');
      return;
    }
    if (!/^\d{6}$/.test(code)) {
      setError('Введите 6-значный проверочный код из письма');
      return;
    }

    submitLockRef.current = true;
    setIsLoading(true);
    setError('');
    setErrorCode('');
    setRetryHandler(null);

    try {
      const data = await apiFetch<{ user: any; token?: string }>('/api/auth/verify-code', {
        method: 'POST',
        timeoutMs: AUTH_REQUEST_TIMEOUT_MS,
        body: {
          email,
          code,
          name: nameInput.trim() || undefined,
        },
      });

      purgeLegacyAuthStorage();
      if (data.token) setVolatileSessionToken(data.token);
      onLogin(toUserAccount(data.user), data.token);
      onClose();
    } catch (err) {
      handleRequestFailure(err);
    } finally {
      submitLockRef.current = false;
      setIsLoading(false);
    }
  };

  // 4. Password Login / Dedicated Registration
  const handleSubmitAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitLockRef.current || isLoading) return;

    const email = emailInput.trim().toLowerCase();
    const password = passwordInput;

    if (!isValidEmailFormat(email)) {
      setError('Введите корректный email');
      return;
    }

    if (authMode === 'register') {
      const strengthError = validateStrongPassword(password);
      if (strengthError) {
        setError(strengthError);
        return;
      }
      if (password !== confirmPasswordInput) {
        setError('Пароли не совпадают');
        return;
      }

      submitLockRef.current = true;
      setIsLoading(true);
      setError('');
      setErrorCode('');
      setRetryHandler(null);

      try {
        const data = await apiFetch<{
          requiresVerification?: boolean;
          user?: any;
          token?: string;
          message?: string;
          retryAfterSeconds?: number;
        }>('/api/auth/register', {
          method: 'POST',
          timeoutMs: AUTH_REQUEST_TIMEOUT_MS,
          body: {
            email,
            password,
            confirmPassword: confirmPasswordInput,
            name: nameInput.trim() || undefined,
          },
        });

        if (data.requiresVerification) {
          setCodeSent(true);
          setCodeMessage(
            data.message || `Мы отправили 6-значный код активации на ${email}.`
          );
          if (data.retryAfterSeconds) setCooldownSeconds(data.retryAfterSeconds);
          setAuthMode('verify-email');
          return;
        }

        if (data.user) {
          purgeLegacyAuthStorage();
          if (data.token) setVolatileSessionToken(data.token);
          onLogin(toUserAccount(data.user), data.token);
          onClose();
        }
      } catch (err) {
        handleRequestFailure(err);
      } finally {
        submitLockRef.current = false;
        setIsLoading(false);
      }
      return;
    }

    // Standard Password Login
    if (!password || password.length < 6) {
      setError('Пароль должен содержать минимум 6 символов');
      return;
    }

    submitLockRef.current = true;
    setIsLoading(true);
    setError('');
    setErrorCode('');
    setRetryHandler(null);

    try {
      const data = await apiFetch<{ user: any; token?: string }>('/api/auth/login', {
        method: 'POST',
        timeoutMs: AUTH_REQUEST_TIMEOUT_MS,
        body: {
          email,
          password,
          mode: 'login',
        },
      });

      purgeLegacyAuthStorage();
      if (data.token) setVolatileSessionToken(data.token);
      onLogin(toUserAccount(data.user), data.token);
      onClose();
    } catch (err) {
      handleRequestFailure(err);
    } finally {
      submitLockRef.current = false;
      setIsLoading(false);
    }
  };

  // 5. Email Verification Activation (code + resend)
  const handleVerifyRegistrationEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitLockRef.current || isLoading) return;

    const email = emailInput.trim().toLowerCase();
    const code = codeInput.trim();
    if (!isValidEmailFormat(email)) {
      setError('Введите корректный email');
      return;
    }
    if (!/^\d{6}$/.test(code)) {
      setError('Введите 6-значный код подтверждения из письма');
      return;
    }

    submitLockRef.current = true;
    setIsLoading(true);
    setError('');
    setErrorCode('');

    try {
      const data = await apiFetch<{ user: any; token?: string }>('/api/auth/verify-email', {
        method: 'POST',
        timeoutMs: AUTH_REQUEST_TIMEOUT_MS,
        body: { email, code },
      });

      purgeLegacyAuthStorage();
      if (data.token) setVolatileSessionToken(data.token);
      onLogin(toUserAccount(data.user), data.token);
      onClose();
    } catch (err) {
      handleRequestFailure(err);
    } finally {
      submitLockRef.current = false;
      setIsLoading(false);
    }
  };

  const handleResendVerification = async () => {
    if (submitLockRef.current || isLoading || cooldownSeconds > 0) return;
    const email = emailInput.trim().toLowerCase();
    if (!isValidEmailFormat(email)) {
      setError('Введите корректный email');
      return;
    }

    submitLockRef.current = true;
    setIsLoading(true);
    setError('');
    setErrorCode('');

    try {
      const data = await apiFetch<{ message?: string; retryAfterSeconds?: number }>(
        '/api/auth/resend-verification',
        {
          method: 'POST',
          timeoutMs: AUTH_REQUEST_TIMEOUT_MS,
          body: { email },
        }
      );
      setCooldownSeconds(data.retryAfterSeconds || 60);
      setCodeMessage(data.message || `Письмо подтверждения отправлено повторно на ${email}.`);
    } catch (err) {
      handleRequestFailure(err, handleResendVerification);
    } finally {
      submitLockRef.current = false;
      setIsLoading(false);
    }
  };

  // 6. Password Recovery ("Забыли?")
  const handleRequestPasswordReset = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (submitLockRef.current || isLoading || cooldownSeconds > 0) return;

    const email = emailInput.trim().toLowerCase();
    if (!isValidEmailFormat(email)) {
      setError('Введите корректный email аккаунта');
      return;
    }

    submitLockRef.current = true;
    setIsLoading(true);
    setError('');
    setErrorCode('');
    setCodeMessage('');
    setRetryHandler(null);

    try {
      const data = await apiFetch<{ message?: string; retryAfterSeconds?: number }>(
        '/api/auth/forgot-password',
        {
          method: 'POST',
          timeoutMs: AUTH_REQUEST_TIMEOUT_MS,
          body: { email },
        }
      );
      setCooldownSeconds(data.retryAfterSeconds || 60);
      setCodeMessage(
        data.message ||
          'Если аккаунт зарегистрирован, мы отправили 6-значный код сброса пароля на почту.'
      );
      setForgotStep('confirm');
    } catch (err) {
      handleRequestFailure(err, () => handleRequestPasswordReset());
    } finally {
      submitLockRef.current = false;
      setIsLoading(false);
    }
  };

  const handleConfirmPasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitLockRef.current || isLoading) return;

    const email = emailInput.trim().toLowerCase();
    const strengthErr = validateStrongPassword(passwordInput);
    if (strengthErr) {
      setError(strengthErr);
      return;
    }
    if (passwordInput !== confirmPasswordInput) {
      setError('Пароли не совпадают');
      return;
    }
    if (!resetTokenFromLink) {
      if (!isValidEmailFormat(email)) {
        setError('Введите email аккаунта');
        return;
      }
      if (!/^\d{6}$/.test(codeInput.trim())) {
        setError('Введите 6-значный код сброса из письма');
        return;
      }
    }

    submitLockRef.current = true;
    setIsLoading(true);
    setError('');
    setErrorCode('');

    try {
      const data = await apiFetch<{ message?: string }>('/api/auth/reset-password', {
        method: 'POST',
        timeoutMs: AUTH_REQUEST_TIMEOUT_MS,
        body: resetTokenFromLink
          ? {
              token: resetTokenFromLink,
              newPassword: passwordInput,
              confirmPassword: confirmPasswordInput,
            }
          : {
              email,
              code: codeInput.trim(),
              newPassword: passwordInput,
              confirmPassword: confirmPasswordInput,
            },
      });

      setPasswordInput('');
      setConfirmPasswordInput('');
      setCodeInput('');
      setResetTokenFromLink('');
      setForgotStep('request');
      setAuthMode('login');
      setSuccessBanner(
        data.message || 'Пароль обновлён. Войдите с новым паролем.'
      );
    } catch (err) {
      handleRequestFailure(err);
    } finally {
      submitLockRef.current = false;
      setIsLoading(false);
    }
  };

  // Profile password update
  const handleSetProfilePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingProfilePass) return;

    const strengthErr = validateStrongPassword(newProfilePassword);
    if (strengthErr) {
      setProfilePassError(strengthErr);
      return;
    }
    if (newProfilePassword !== confirmProfilePassword) {
      setProfilePassError('Пароли не совпадают');
      return;
    }

    setSavingProfilePass(true);
    setProfilePassError('');
    setProfilePassMessage('');

    try {
      const data = await apiFetch<{ message?: string; token?: string }>('/api/auth/set-password', {
        method: 'POST',
        timeoutMs: AUTH_REQUEST_TIMEOUT_MS,
        body: { newPassword: newProfilePassword },
      });
      if (data.token) setVolatileSessionToken(data.token);
      setNewProfilePassword('');
      setConfirmProfilePassword('');
      setProfilePassMessage(data.message || 'Пароль сохранён.');
    } catch (err: any) {
      setProfilePassError(err?.message || 'Не удалось обновить пароль.');
    } finally {
      setSavingProfilePass(false);
    }
  };

  // Incremental Gmail connection
  const handleConnectGmail = async () => {
    if (connectingGmail) return;
    setConnectingGmail(true);
    setGmailError('');
    try {
      await connectGoogleGmailAccess();
      setHasGmailToken(true);
      await fetchGmailMessages();
    } catch (err: any) {
      setGmailError(err?.message || 'Не удалось подключить доступ к Gmail.');
    } finally {
      setConnectingGmail(false);
    }
  };

  // Gmail Messages fetcher
  const fetchGmailMessages = async () => {
    setLoadingGmail(true);
    setGmailError('');
    try {
      const token = (await getGmailAccessToken()) || '';
      if (!token) {
        setHasGmailToken(false);
        return;
      }
      const data = await apiFetch<{ messages?: any[] }>('/api/gmail/messages', {
        headers: {
          'x-google-token': token,
        },
      });
      setGmailMessages(data.messages || []);
    } catch (err: any) {
      setGmailError(err.message || 'Ошибка подключения к Gmail');
    } finally {
      setLoadingGmail(false);
    }
  };

  // Send Email via Gmail API
  const handleSendEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sendTo || !sendSubject || sendingEmail) return;
    setSendingEmail(true);
    setSendSuccess('');
    setGmailError('');
    try {
      const token = (await getGmailAccessToken()) || '';
      if (!token) {
        throw new Error('Для отправки почты нажмите «Подключить доступ к Gmail».');
      }
      await apiFetch('/api/gmail/send', {
        method: 'POST',
        headers: {
          'x-google-token': token,
        },
        body: {
          to: sendTo,
          subject: sendSubject,
          body: sendBody,
        },
      });
      setSendSuccess('Письмо успешно отправлено через Gmail!');
      setSendTo('');
      setSendSubject('');
      setSendBody('');
    } catch (err: any) {
      setGmailError(err.message || 'Не удалось отправить письмо');
    } finally {
      setSendingEmail(false);
    }
  };

  const handleSaveSafetyPolicy = async (confirmConsent: boolean = false) => {
    if (savingSafety) return;
    setSavingSafety(true);
    setSafetyError('');
    setSafetyMessage('');
    try {
      const data = await apiFetch<{ policy: UserSafetyPolicyClient; user?: any }>('/api/safety/consent', {
        method: 'POST',
        body: {
          ageCategory: ageBand,
          accountType: accountTypeInput,
          schoolDomain: schoolDomainInput.trim() || undefined,
          parentEmail: parentEmailInput.trim() || undefined,
          confirmParentalConsent: confirmConsent || undefined,
          chatRetentionDays: retentionDaysInput,
        },
      });
      setSafetyPolicy(data.policy);
      if (data.user) {
        onLogin(toUserAccount(data.user));
      }
      setSafetyMessage(
        confirmConsent
          ? 'Согласие родителя подтверждено и сохранено.'
          : 'Настройки возраста, школы и срока хранения обновлены.'
      );
    } catch (err: any) {
      setSafetyError(err?.message || 'Не удалось сохранить политику безопасности.');
    } finally {
      setSavingSafety(false);
    }
  };

  const handlePruneHistory = async () => {
    if (pruningData) return;
    setPruningData(true);
    setSafetyError('');
    setSafetyMessage('');
    try {
      const data = await apiFetch<{ prunedCount: number; retentionDays: number }>('/api/safety/prune', {
        method: 'POST',
        body: { retentionDaysOverride: retentionDaysInput },
      });
      setSafetyMessage(
        `Очистка по TTL (${data.retentionDays} дн.) завершена: удалено устаревших записей — ${data.prunedCount}.`
      );
    } catch (err: any) {
      setSafetyError(err?.message || 'Не удалось выполнить очистку истории.');
    } finally {
      setPruningData(false);
    }
  };

  const handleExportPersonalData = async () => {
    if (exportingData) return;
    setExportingData(true);
    setSafetyError('');
    try {
      const payload = await apiFetch<Record<string, unknown>>('/api/user/export');
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `bilimora-data-export-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setSafetyMessage('Архив персональных данных (JSON) сохранён.');
    } catch (err: any) {
      setSafetyError(err?.message || 'Не удалось выгрузить персональные данные.');
    } finally {
      setExportingData(false);
    }
  };

  const handleDeleteAccountCompletely = async () => {
    if (deletingAccount) return;
    setDeletingAccount(true);
    setSafetyError('');
    try {
      await apiFetch('/api/user/account', { method: 'DELETE' });
      setVolatileSessionToken(null);
      purgeLegacyAuthStorage();
      onLogout();
      onClose();
    } catch (err: any) {
      setSafetyError(err?.message || 'Не удалось удалить аккаунт.');
    } finally {
      setDeletingAccount(false);
    }
  };

  const handleLogoutFull = async () => {
    try {
      await logoutGoogle();
    } catch {
      // Ignore logout cleanup error
    }
    setVolatileSessionToken(null);
    purgeLegacyAuthStorage();
    onLogout();
    onClose();
  };

  const passwordHasMinLen = passwordInput.length >= 8;
  const passwordHasMix =
    /\p{L}/u.test(passwordInput) && /[\d\W_]/u.test(passwordInput);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-sm animate-fadeIn">
      <div className="relative w-full max-w-lg rounded-3xl bg-white border border-slate-200 shadow-2xl p-6 sm:p-8 space-y-6 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-start justify-between pb-4 border-b border-slate-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-50 border border-blue-200 flex items-center justify-center shadow-xs">
              <Sparkles className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <h2 className="text-xl font-black text-slate-900">
                {currentUser ? 'Кабинет аккаунта' : 'Авторизация и доступ'}
              </h2>
              <p className="text-xs text-slate-500">
                Google OAuth, Email & Пароль и восстановление доступа
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть окно"
            className="p-2 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {currentUser ? (
          <div className="space-y-6">
            {/* Tabs for Profile vs Gmail */}
            <div className="flex p-1 bg-slate-100 rounded-xl border border-slate-200">
              <button
                type="button"
                onClick={() => setActiveTab('profile')}
                className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  activeTab === 'profile' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Профиль и безопасность
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('gmail');
                  if (hasGmailToken && gmailMessages.length === 0) {
                    fetchGmailMessages();
                  }
                }}
                className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  activeTab === 'gmail' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Mail className="w-3.5 h-3.5" />
                <span>Gmail Интеграция</span>
              </button>
            </div>

            {activeTab === 'profile' ? (
              <div className="space-y-5">
                <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-full bg-blue-600 text-white font-bold text-lg flex items-center justify-center shadow-xs">
                        {currentUser.name ? currentUser.name.charAt(0).toUpperCase() : 'U'}
                      </div>
                      <div>
                        <div className="font-bold text-slate-900 text-base flex items-center gap-2">
                          {currentUser.name}
                          {currentUser.role === 'admin' && (
                            <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-blue-50 text-blue-700 border border-blue-200">
                              Администратор
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-500">{currentUser.email}</div>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-200 flex items-center justify-between text-xs">
                    <span className="text-slate-600">Уровень доступа:</span>
                    <span
                      className={`font-bold px-2 py-0.5 rounded ${
                        currentUser.role === 'admin'
                          ? 'bg-blue-600 text-white'
                          : currentUser.plan === 'pro'
                          ? 'bg-blue-50 text-blue-700 border border-blue-200'
                          : 'bg-white text-slate-700 border border-slate-200'
                      }`}
                    >
                      {currentUser.role === 'admin'
                        ? 'Администратор'
                        : currentUser.plan === 'pro'
                        ? 'PRO'
                        : 'Базовый'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs pt-1">
                    <span className="text-slate-600">Google Gmail (доп. доступ):</span>
                    {hasGmailToken ? (
                      <span className="text-emerald-700 font-semibold flex items-center gap-1">
                        <Check className="w-3.5 h-3.5" /> Подключено
                      </span>
                    ) : (
                      <span className="text-slate-500 font-medium">
                        Не запрошен (вход без лишних прав)
                      </span>
                    )}
                  </div>
                </div>

                {/* Optional password set/update */}
                <form
                  onSubmit={handleSetProfilePassword}
                  className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3"
                >
                  <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-blue-600" />
                    <span>Установить или обновить пароль</span>
                  </div>
                  <div className="relative">
                    <input
                      type={showProfilePassword ? 'text' : 'password'}
                      value={newProfilePassword}
                      onChange={(e) => {
                        setNewProfilePassword(e.target.value);
                        setProfilePassError('');
                        setProfilePassMessage('');
                      }}
                      placeholder="Новый пароль (мин. 8 символов, буква + цифра)"
                      className="w-full px-3 py-2 pr-9 rounded-xl bg-white border border-slate-200 text-slate-900 placeholder-slate-400 text-xs focus:outline-none focus:border-blue-600"
                    />
                    <button
                      type="button"
                      onClick={() => setShowProfilePassword((v) => !v)}
                      aria-label="Показать или скрыть пароль"
                      className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      {showProfilePassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  <input
                    type={showProfilePassword ? 'text' : 'password'}
                    value={confirmProfilePassword}
                    onChange={(e) => {
                      setConfirmProfilePassword(e.target.value);
                      setProfilePassError('');
                    }}
                    placeholder="Подтвердите новый пароль"
                    className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-900 placeholder-slate-400 text-xs focus:outline-none focus:border-blue-600"
                  />
                  {profilePassError && (
                    <p className="text-[11px] text-rose-600 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{profilePassError}</span>
                    </p>
                  )}
                  {profilePassMessage && (
                    <p className="text-[11px] text-emerald-700 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      <span>{profilePassMessage}</span>
                    </p>
                  )}
                  <button
                    type="submit"
                    disabled={savingProfilePass || !newProfilePassword}
                    className="w-full py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {savingProfilePass ? 'Сохранение...' : 'Обновить пароль'}
                  </button>
                </form>

                {/* Minor Protection, School Policy, Retention & Data Rights */}
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                      <School className="w-4 h-4 text-blue-600" />
                      <span>Возраст, школьный режим и защита данных</span>
                    </div>
                    {safetyPolicy && (
                      <span className="text-[10px] font-mono text-slate-600">
                        {safetyPolicy.accountType === 'school' ? 'SCHOOL POLICY' : 'STANDARD'} · TTL {safetyPolicy.chatRetentionDays}д
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Возрастная категория
                      </label>
                      <select
                        value={ageBand}
                        onChange={(e) => setAgeBand(e.target.value as 'under_13' | 'teen_13_17' | 'adult')}
                        className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-blue-600"
                      >
                        <option value="adult">Взрослый / Студент (18+)</option>
                        <option value="teen_13_17">Подросток (13–17 лет)</option>
                        <option value="under_13">Школьник до 13 лет</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Профиль среды
                      </label>
                      <select
                        value={accountTypeInput}
                        onChange={(e) => setAccountTypeInput(e.target.value as 'standard' | 'school')}
                        className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-blue-600"
                      >
                        <option value="standard">Стандартный личный</option>
                        <option value="school">Школьный (безопасный фильтр, без веб-поиска)</option>
                      </select>
                    </div>
                  </div>

                  {accountTypeInput === 'school' && (
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Домен школы / учебного заведения
                      </label>
                      <input
                        type="text"
                        value={schoolDomainInput}
                        onChange={(e) => setSchoolDomainInput(e.target.value)}
                        placeholder="school42.edu"
                        className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-600"
                      />
                    </div>
                  )}

                  {ageBand === 'under_13' && (
                    <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-2">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-semibold text-slate-800">Согласие родителя (до 13 лет):</span>
                        <span
                          className={`font-bold ${
                            safetyPolicy?.parentalConsentStatus === 'verified'
                              ? 'text-emerald-700'
                              : 'text-amber-700'
                          }`}
                        >
                          {safetyPolicy?.parentalConsentStatus === 'verified'
                            ? `Подтверждено (${safetyPolicy.maskedParentEmail || 'OK'})`
                            : 'Требуется подтверждение'}
                        </span>
                      </div>
                      <input
                        type="email"
                        value={parentEmailInput}
                        onChange={(e) => setParentEmailInput(e.target.value)}
                        placeholder="Email родителя или опекуна"
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-600"
                      />
                      <button
                        type="button"
                        onClick={() => handleSaveSafetyPolicy(true)}
                        disabled={savingSafety}
                        className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                      >
                        {savingSafety ? 'Проверка...' : 'Подтвердить согласие родителя'}
                      </button>
                    </div>
                  )}

                  <div className="flex items-end gap-2">
                    <div className="flex-1">
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Срок хранения истории (TTL)
                      </label>
                      <select
                        value={retentionDaysInput}
                        onChange={(e) => setRetentionDaysInput(Number(e.target.value))}
                        className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-blue-600"
                      >
                        <option value={7}>7 дней</option>
                        <option value={30}>30 дней</option>
                        <option value={90}>90 дней</option>
                        <option value={365}>365 дней</option>
                      </select>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSaveSafetyPolicy(false)}
                      disabled={savingSafety}
                      className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                    >
                      Сохранить
                    </button>
                    <button
                      type="button"
                      onClick={handlePruneHistory}
                      disabled={pruningData}
                      className="px-3 py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {pruningData ? 'Очистка...' : 'Очистить по TTL'}
                    </button>
                  </div>

                  <p className="text-[11px] text-slate-500">
                    Все обращения к внешним моделям автоматически очищаются от email, телефонов и номеров документов (PII Scrubbing).
                  </p>

                  {safetyError && (
                    <p className="text-[11px] text-rose-600 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{safetyError}</span>
                    </p>
                  )}
                  {safetyMessage && (
                    <p className="text-[11px] text-emerald-700 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      <span>{safetyMessage}</span>
                    </p>
                  )}

                  <div className="pt-2 border-t border-slate-200 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={handleExportPersonalData}
                      disabled={exportingData}
                      className="flex-1 py-2 px-3 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-800 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <Download className="w-3.5 h-3.5 text-blue-600" />
                      <span>{exportingData ? 'Выгрузка...' : 'Скачать данные (JSON)'}</span>
                    </button>
                    {!confirmDeleteStep ? (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteStep(true)}
                        className="py-2 px-3 rounded-xl bg-white hover:bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Удалить аккаунт</span>
                      </button>
                    ) : (
                      <div className="w-full p-2.5 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-between gap-2">
                        <span className="text-[11px] text-rose-800 font-medium">
                          Удалить профиль, историю, SHIVA-мир и исследования навсегда?
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteStep(false)}
                            className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 text-[11px] font-semibold cursor-pointer"
                          >
                            Отмена
                          </button>
                          <button
                            type="button"
                            onClick={handleDeleteAccountCompletely}
                            disabled={deletingAccount}
                            className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold cursor-pointer disabled:opacity-50"
                          >
                            {deletingAccount ? 'Удаление...' : 'Подтвердить'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleLogoutFull}
                  className="w-full py-3 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-sm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Выйти из аккаунта</span>
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {!hasGmailToken ? (
                  <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3 text-center">
                    <Mail className="w-8 h-8 text-blue-600 mx-auto" />
                    <div className="text-sm font-bold text-slate-900">
                      Подключите Gmail при необходимости
                    </div>
                    <p className="text-xs text-slate-600">
                      Для обычного входа запрашиваются только базовые данные профиля. Вы можете отдельно разрешить чтение и отправку писем через Gmail.
                    </p>
                    {gmailError && (
                      <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
                        {gmailError}
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={handleConnectGmail}
                      disabled={connectingGmail}
                      className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs transition-all cursor-pointer disabled:opacity-50"
                    >
                      {connectingGmail ? 'Подключение...' : 'Подключить доступ к Gmail'}
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
                        Управление почтой Gmail
                      </span>
                      <button
                        type="button"
                        onClick={fetchGmailMessages}
                        disabled={loadingGmail}
                        className="px-3 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${loadingGmail ? 'animate-spin' : ''}`} />
                        <span>Обновить</span>
                      </button>
                    </div>

                    {gmailError && (
                      <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
                        {gmailError}
                      </div>
                    )}

                    {sendSuccess && (
                      <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>{sendSuccess}</span>
                      </div>
                    )}

                    <form onSubmit={handleSendEmail} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                      <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                        <Send className="w-3.5 h-3.5 text-blue-600" />
                        <span>Отправить письмо через Gmail</span>
                      </div>
                      <input
                        type="email"
                        value={sendTo}
                        onChange={(e) => setSendTo(e.target.value)}
                        placeholder="Кому: example@gmail.com"
                        className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-900 placeholder-slate-400 text-xs focus:outline-none focus:border-blue-600"
                        required
                      />
                      <input
                        type="text"
                        value={sendSubject}
                        onChange={(e) => setSendSubject(e.target.value)}
                        placeholder="Тема письма"
                        className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-900 placeholder-slate-400 text-xs focus:outline-none focus:border-blue-600"
                        required
                      />
                      <textarea
                        value={sendBody}
                        onChange={(e) => setSendBody(e.target.value)}
                        placeholder="Текст сообщения..."
                        rows={2}
                        className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-900 placeholder-slate-400 text-xs focus:outline-none focus:border-blue-600 resize-none"
                      />
                      <button
                        type="submit"
                        disabled={sendingEmail}
                        className="w-full py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50 shadow-sm"
                      >
                        <span>{sendingEmail ? 'Отправка...' : 'Отправить письмо'}</span>
                      </button>
                    </form>

                    <div className="space-y-2">
                      <span className="text-[11px] font-semibold text-slate-600">Сообщения во входящих Gmail:</span>
                      {loadingGmail ? (
                        <div className="py-6 text-center text-xs text-slate-500">Загрузка писем из Gmail...</div>
                      ) : gmailMessages.length === 0 ? (
                        <div className="py-6 text-center text-xs text-slate-500">Писем не найдено или обновите список.</div>
                      ) : (
                        <div className="max-h-48 overflow-y-auto space-y-2 pr-1">
                          {gmailMessages.map((msg: any) => (
                            <div key={msg.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                              <div className="text-blue-700 font-semibold truncate">Письмо ID: {msg.id}</div>
                              <div className="text-slate-500 text-[10px]">Thread ID: {msg.threadId}</div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-5">
            {/* 1. Google Sign-In Button (minimal scopes) */}
            <div>
              <button
                type="button"
                onClick={handleRealGoogleSignIn}
                disabled={isLoading}
                className="w-full py-3 px-4 rounded-2xl bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 font-bold text-sm flex items-center justify-center gap-3 transition-all shadow-sm hover:shadow-md cursor-pointer disabled:opacity-50"
              >
                <svg className="w-5 h-5 shrink-0" viewBox="0 0 48 48">
                  <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                  <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                  <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                  <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
                </svg>
                <span>Войти через Google</span>
              </button>
              <p className="text-[11px] text-slate-500 text-center mt-1.5">
                Быстрый вход по аккаунту Google (запрашивается только имя и email)
              </p>
            </div>

            <div className="relative flex items-center justify-center">
              <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-200"></div></div>
              <span className="relative px-3 bg-white text-[10px] uppercase font-bold tracking-wider text-slate-500">
                или по почте
              </span>
            </div>

            {/* Navigation Tabs */}
            <div className="flex p-1 bg-slate-100 rounded-xl border border-slate-200">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  authMode === 'login' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Пароль
              </button>
              <button
                type="button"
                onClick={() => switchMode('email-code')}
                className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  authMode === 'email-code' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Код на Email
              </button>
              <button
                type="button"
                onClick={() => switchMode('register')}
                className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  authMode === 'register' || authMode === 'verify-email'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Регистрация
              </button>
            </div>

            {successBanner && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>{successBanner}</span>
              </div>
            )}

            {/* Login & Register Forms */}
            {(authMode === 'login' || authMode === 'register') && (
              <form onSubmit={handleSubmitAuth} className="space-y-4">
                {authMode === 'register' && (
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Ваше имя или никнейм (необязательно)
                    </label>
                    <input
                      type="text"
                      value={nameInput}
                      onChange={(e) => setNameInput(e.target.value)}
                      placeholder="Например: Айжан"
                      className="w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 text-sm focus:outline-none focus:bg-white focus:border-blue-600"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    value={emailInput}
                    onChange={(e) => {
                      setEmailInput(e.target.value);
                      setError('');
                      setErrorCode('');
                    }}
                    placeholder="student@example.com"
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 text-sm focus:outline-none focus:bg-white focus:border-blue-600"
                    required
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-medium text-slate-700">
                      Пароль
                    </label>
                    {authMode === 'login' && (
                      <button
                        type="button"
                        onClick={() => switchMode('forgot')}
                        className="text-[11px] text-blue-600 hover:text-blue-700 font-semibold cursor-pointer"
                      >
                        Забыли?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={passwordInput}
                      onChange={(e) => {
                        setPasswordInput(e.target.value);
                        setError('');
                        setErrorCode('');
                      }}
                      placeholder="••••••••"
                      className="w-full px-4 py-2.5 pr-10 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 text-sm focus:outline-none focus:bg-white focus:border-blue-600"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Скрыть пароль' : 'Показать пароль'}
                      className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {authMode === 'register' && (
                  <>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Подтвердите пароль
                      </label>
                      <div className="relative">
                        <input
                          type={showConfirmPassword ? 'text' : 'password'}
                          value={confirmPasswordInput}
                          onChange={(e) => {
                            setConfirmPasswordInput(e.target.value);
                            setError('');
                          }}
                          placeholder="Повторите пароль"
                          className="w-full px-4 py-2.5 pr-10 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 text-sm focus:outline-none focus:bg-white focus:border-blue-600"
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmPassword((v) => !v)}
                          aria-label={showConfirmPassword ? 'Скрыть пароль' : 'Показать пароль'}
                          className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                        >
                          {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-3 text-[11px] text-slate-500">
                      <span className={passwordHasMinLen ? 'text-emerald-700 font-medium' : ''}>
                        {passwordHasMinLen ? '✓' : '•'} Минимум 8 символов
                      </span>
                      <span className={passwordHasMix ? 'text-emerald-700 font-medium' : ''}>
                        {passwordHasMix ? '✓' : '•'} Буква и цифра/символ
                      </span>
                      {confirmPasswordInput.length > 0 && (
                        <span
                          className={
                            passwordInput === confirmPasswordInput ? 'text-emerald-700 font-medium' : 'text-rose-600 font-medium'
                          }
                        >
                          {passwordInput === confirmPasswordInput ? '✓ Пароли совпадают' : '✕ Не совпадают'}
                        </span>
                      )}
                    </div>
                  </>
                )}

                {error && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 space-y-2">
                    <div className="flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                      <span>{error}</span>
                    </div>
                    {errorCode === 'EMAIL_NOT_VERIFIED' && (
                      <button
                        type="button"
                        onClick={() => switchMode('verify-email')}
                        className="text-blue-600 hover:text-blue-800 underline font-semibold cursor-pointer"
                      >
                        Перейти к подтверждению email
                      </button>
                    )}
                    {retryHandler && (
                      <button
                        type="button"
                        onClick={retryHandler}
                        className="text-rose-800 bg-rose-100 hover:bg-rose-200 px-2.5 py-1 rounded-lg font-semibold cursor-pointer"
                      >
                        Повторить попытку
                      </button>
                    )}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm flex items-center justify-center gap-2 transition-all shadow-sm cursor-pointer disabled:opacity-50"
                >
                  <span>
                    {isLoading
                      ? 'Проверка...'
                      : authMode === 'login'
                      ? 'Войти в аккаунт'
                      : 'Зарегистрироваться'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            )}

            {/* Email OTP Mode */}
            {authMode === 'email-code' && (
              <div className="space-y-4">
                {emailDeliveryConfigured === false && (
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                    Почтовый сервер (SMTP / Resend) не подключён в текущей конфигурации. Используйте вход через Google или Email + Пароль.
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Email для получения одноразового кода
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="email"
                      value={emailInput}
                      onChange={(e) => {
                        setEmailInput(e.target.value);
                        setError('');
                      }}
                      placeholder="student@example.com"
                      className="flex-1 px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 text-sm focus:outline-none focus:bg-white focus:border-blue-600"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => handleSendEmailCode()}
                      disabled={isLoading || !emailInput || cooldownSeconds > 0}
                      className="px-4 py-2.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold text-xs border border-blue-200 transition-all cursor-pointer disabled:opacity-50 shrink-0"
                    >
                      {isLoading
                        ? 'Отправка...'
                        : cooldownSeconds > 0
                        ? `Повтор (${cooldownSeconds}с)`
                        : codeSent
                        ? 'Отправить снова'
                        : 'Получить код'}
                    </button>
                  </div>
                </div>

                {codeMessage && (
                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{codeMessage}</span>
                  </div>
                )}

                <form onSubmit={handleVerifyCode} className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      6-значный проверочный код из письма
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        inputMode="numeric"
                        value={codeInput}
                        onChange={(e) => {
                          setCodeInput(e.target.value.replace(/\D/g, '').slice(0, 6));
                          setError('');
                        }}
                        placeholder="123456"
                        maxLength={6}
                        className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 text-center font-mono tracking-widest text-lg font-bold focus:outline-none focus:bg-white focus:border-blue-600"
                        required
                      />
                      <KeyRound className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-400" />
                    </div>
                  </div>

                  {error && (
                    <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 space-y-2">
                      <div className="flex items-start gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                        <span>{error}</span>
                      </div>
                      {retryHandler && (
                        <button
                          type="button"
                          onClick={retryHandler}
                          className="text-rose-800 bg-rose-100 hover:bg-rose-200 px-2.5 py-1 rounded-lg font-semibold cursor-pointer"
                        >
                          Повторить
                        </button>
                      )}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={isLoading || codeInput.length < 6}
                    className="w-full py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm flex items-center justify-center gap-2 transition-all shadow-sm cursor-pointer disabled:opacity-50"
                  >
                    <span>{isLoading ? 'Проверка кода...' : 'Подтвердить и войти'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              </div>
            )}

            {/* Email Verification Screen (Post-Registration) */}
            {authMode === 'verify-email' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => switchMode('register')}
                    className="text-xs text-slate-500 hover:text-slate-900 flex items-center gap-1 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Назад</span>
                  </button>
                  <span className="text-xs font-bold text-blue-600">Подтверждение Email</span>
                </div>

                {codeMessage && (
                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{codeMessage}</span>
                  </div>
                )}

                <form onSubmit={handleVerifyRegistrationEmail} className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Email
                    </label>
                    <input
                      type="email"
                      value={emailInput}
                      onChange={(e) => {
                        setEmailInput(e.target.value);
                        setError('');
                      }}
                      placeholder="student@example.com"
                      className="w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 text-sm focus:outline-none focus:bg-white focus:border-blue-600"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      6-значный код активации из письма
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={codeInput}
                      onChange={(e) => {
                        setCodeInput(e.target.value.replace(/\D/g, '').slice(0, 6));
                        setError('');
                      }}
                      placeholder="123456"
                      maxLength={6}
                      className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 text-center font-mono tracking-widest text-lg font-bold focus:outline-none focus:bg-white focus:border-blue-600"
                      required
                    />
                  </div>

                  {error && (
                    <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                      <span>{error}</span>
                    </div>
                  )}

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={handleResendVerification}
                      disabled={isLoading || cooldownSeconds > 0}
                      className="px-4 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs border border-slate-200 cursor-pointer disabled:opacity-50"
                    >
                      {cooldownSeconds > 0 ? `Повтор (${cooldownSeconds}с)` : 'Отправить снова'}
                    </button>
                    <button
                      type="submit"
                      disabled={isLoading || codeInput.length < 6}
                      className="flex-1 py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50"
                    >
                      <span>{isLoading ? 'Активация...' : 'Активировать аккаунт'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Password Recovery ("Забыли?") */}
            {authMode === 'forgot' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className="text-xs text-slate-500 hover:text-slate-900 flex items-center gap-1 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Назад ко входу</span>
                  </button>
                  <span className="text-xs font-bold text-blue-600">Восстановление пароля</span>
                </div>

                {forgotStep === 'request' ? (
                  <form onSubmit={handleRequestPasswordReset} className="space-y-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Введите email аккаунта
                      </label>
                      <input
                        type="email"
                        value={emailInput}
                        onChange={(e) => {
                          setEmailInput(e.target.value);
                          setError('');
                        }}
                        placeholder="student@example.com"
                        className="w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 text-sm focus:outline-none focus:bg-white focus:border-blue-600"
                        required
                      />
                    </div>

                    {error && (
                      <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 space-y-2">
                        <div className="flex items-start gap-2">
                          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                          <span>{error}</span>
                        </div>
                        {retryHandler && (
                          <button
                            type="button"
                            onClick={retryHandler}
                            className="text-rose-800 bg-rose-100 hover:bg-rose-200 px-2.5 py-1 rounded-lg font-semibold cursor-pointer"
                          >
                            Повторить
                          </button>
                        )}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={isLoading || cooldownSeconds > 0}
                      className="w-full py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50"
                    >
                      <span>
                        {isLoading
                          ? 'Отправка...'
                          : cooldownSeconds > 0
                          ? `Повторно через ${cooldownSeconds}с`
                          : 'Отправить код восстановления'}
                      </span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleConfirmPasswordReset} className="space-y-4">
                    {codeMessage && (
                      <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{codeMessage}</span>
                      </div>
                    )}

                    {!resetTokenFromLink && (
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          6-значный код из письма
                        </label>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={codeInput}
                          onChange={(e) => {
                            setCodeInput(e.target.value.replace(/\D/g, '').slice(0, 6));
                            setError('');
                          }}
                          placeholder="123456"
                          maxLength={6}
                          className="w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 text-center font-mono tracking-widest text-base font-bold focus:outline-none focus:bg-white focus:border-blue-600"
                          required
                        />
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Новый пароль
                      </label>
                      <div className="relative">
                        <input
                          type={showPassword ? 'text' : 'password'}
                          value={passwordInput}
                          onChange={(e) => {
                            setPasswordInput(e.target.value);
                            setError('');
                          }}
                          placeholder="Минимум 8 символов, буква и цифра"
                          className="w-full px-4 py-2.5 pr-10 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 text-sm focus:outline-none focus:bg-white focus:border-blue-600"
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((v) => !v)}
                          aria-label={showPassword ? 'Скрыть пароль' : 'Показать пароль'}
                          className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Подтвердите новый пароль
                      </label>
                      <div className="relative">
                        <input
                          type={showConfirmPassword ? 'text' : 'password'}
                          value={confirmPasswordInput}
                          onChange={(e) => {
                            setConfirmPasswordInput(e.target.value);
                            setError('');
                          }}
                          placeholder="Повторите новый пароль"
                          className="w-full px-4 py-2.5 pr-10 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 text-sm focus:outline-none focus:bg-white focus:border-blue-600"
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmPassword((v) => !v)}
                          aria-label={showConfirmPassword ? 'Скрыть пароль' : 'Показать пароль'}
                          className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                        >
                          {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    {error && (
                      <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                        <span>{error}</span>
                      </div>
                    )}

                    <div className="flex gap-2">
                      {!resetTokenFromLink && (
                        <button
                          type="button"
                          onClick={() => handleRequestPasswordReset()}
                          disabled={isLoading || cooldownSeconds > 0}
                          className="px-4 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs border border-slate-200 cursor-pointer disabled:opacity-50"
                        >
                          {cooldownSeconds > 0 ? `${cooldownSeconds}с` : 'Новый код'}
                        </button>
                      )}
                      <button
                        type="submit"
                        disabled={isLoading}
                        className="flex-1 py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50"
                      >
                        <span>{isLoading ? 'Сохранение...' : 'Сменить пароль'}</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
