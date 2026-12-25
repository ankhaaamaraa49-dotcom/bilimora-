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
  Users,
  AtSign,
  Globe,
  Search,
} from 'lucide-react';
import type { UserAccount, UserSafetyPolicyClient } from '../types.ts';
import {
  googleSignIn,
  connectGoogleGmailAccess,
  getGmailAccessToken,
  logoutGoogle,
  sendFirebasePasswordReset,
  GoogleAuthError,
} from '../services/googleAuth.ts';
import { syncUserAccountToFirestore } from '../services/firebaseDb.ts';
import {
  ApiClientError,
  AUTH_REQUEST_TIMEOUT_MS,
  apiFetch,
  purgeLegacyAuthStorage,
  setVolatileSessionToken,
} from '../services/apiClient.ts';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { AUTH_COPY } from '../i18n/authCopy.ts';
import type { Language } from '../i18n/translations.ts';
import {
  loadSavedDeviceAccounts,
  removeSavedDeviceAccount,
  type SavedDeviceAccountProfile,
} from '../utils/deviceAccountStore.ts';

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

function validateStrongPassword(
  password: string,
  tr: (ru: string, mn: string, en: string) => string
): string | null {
  if (password.length < 8) {
    return tr(
      'Пароль должен содержать минимум 8 символов',
      'Нууц үг хамгийн багадаа 8 тэмдэгттэй байх ёстой',
      'Password must be at least 8 characters long'
    );
  }
  if (!/\p{L}/u.test(password) || !/[\d\W_]/u.test(password)) {
    return tr(
      'Пароль должен содержать хотя бы одну букву и одну цифру или спецсимвол',
      'Нууц үг дор хаяж нэг үсэг болон нэг тоо эсвэл тусгай тэмдэгт агуулсан байх ёстой',
      'Password must contain at least one letter and one digit or symbol'
    );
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
  const { lang, setLang, tr } = useLanguage();
  const copy = AUTH_COPY[lang] || AUTH_COPY.ru;

  const [authMode, setAuthMode] = useState<AuthMode>('login');
  const [savedDeviceAccounts, setSavedDeviceAccounts] = useState<SavedDeviceAccountProfile[]>(() =>
    loadSavedDeviceAccounts()
  );
  useEffect(() => {
    if (isOpen) {
      setSavedDeviceAccounts(loadSavedDeviceAccounts());
    }
  }, [isOpen]);
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [nameInput, setNameInput] = useState('');
  const [nicknameInput, setNicknameInput] = useState('');
  const [nicknameStatus, setNicknameStatus] = useState<'idle' | 'checking' | 'available' | 'taken' | 'invalid'>('idle');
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
  const [activeTab, setActiveTab] = useState<'profile' | 'accounts' | 'gmail'>('profile');
  const [editName, setEditName] = useState(currentUser?.name || '');
  const [editNickname, setEditNickname] = useState(currentUser?.nickname || '');
  const [editLang, setEditLang] = useState<Language>(currentUser?.preferredLang || lang);
  const [editNickStatus, setEditNickStatus] = useState<'idle' | 'checking' | 'available' | 'taken' | 'invalid'>('idle');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState('');
  const [profileErr, setProfileErr] = useState('');

  // Admin accounts directory state
  const [accountsList, setAccountsList] = useState<
    Array<{
      userId: string;
      name: string;
      nickname: string;
      email: string;
      preferredLang: Language;
      role: 'admin' | 'user';
      plan: string;
      emailVerified: boolean;
      authProviders: string[];
      createdAt: number;
      lastActiveAt: number;
    }>
  >([]);
  const [accountsTotal, setAccountsTotal] = useState(0);
  const [accountsQuery, setAccountsQuery] = useState('');
  const [loadingAccounts, setLoadingAccounts] = useState(false);
  const [accountsErr, setAccountsErr] = useState('');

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
    setEditName(currentUser.name || '');
    setEditNickname(currentUser.nickname || '');
    setEditLang(currentUser.preferredLang || lang);
    setEditNickStatus('idle');
    setProfileMsg('');
    setProfileErr('');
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
  }, [isOpen, currentUser, lang]);

  // Debounced live nickname check during registration
  useEffect(() => {
    if (!isOpen || currentUser || authMode !== 'register') return;
    const raw = nicknameInput.trim().replace(/^@+/, '');
    if (!raw) {
      setNicknameStatus('idle');
      return;
    }
    if (raw.length < 2 || !/^[a-zA-Z0-9_.\-а-яА-ЯёЁөӨүҮ]+$/.test(raw)) {
      setNicknameStatus('invalid');
      return;
    }
    let cancelled = false;
    setNicknameStatus('checking');
    const timer = window.setTimeout(() => {
      apiFetch<{ valid: boolean; available: boolean }>(
        `/api/auth/check-nickname?nickname=${encodeURIComponent(raw)}`
      )
        .then((res) => {
          if (cancelled) return;
          if (!res.valid) setNicknameStatus('invalid');
          else setNicknameStatus(res.available ? 'available' : 'taken');
        })
        .catch(() => {
          if (!cancelled) setNicknameStatus('idle');
        });
    }, 320);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [isOpen, currentUser, authMode, nicknameInput]);

  // Debounced live nickname check in profile editor
  useEffect(() => {
    if (!isOpen || !currentUser || activeTab !== 'profile') return;
    const raw = editNickname.trim().replace(/^@+/, '');
    if (!raw || raw.toLowerCase() === (currentUser.nickname || '').toLowerCase()) {
      setEditNickStatus('idle');
      return;
    }
    if (raw.length < 2 || !/^[a-zA-Z0-9_.\-а-яА-ЯёЁөӨүҮ]+$/.test(raw)) {
      setEditNickStatus('invalid');
      return;
    }
    let cancelled = false;
    setEditNickStatus('checking');
    const timer = window.setTimeout(() => {
      apiFetch<{ valid: boolean; available: boolean }>(
        `/api/auth/check-nickname?nickname=${encodeURIComponent(raw)}`
      )
        .then((res) => {
          if (cancelled) return;
          if (!res.valid) setEditNickStatus('invalid');
          else setEditNickStatus(res.available ? 'available' : 'taken');
        })
        .catch(() => {
          if (!cancelled) setEditNickStatus('idle');
        });
    }, 320);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [isOpen, currentUser, activeTab, editNickname]);

  // Handle deep-link ?verifyToken=... or ?resetToken=... cleanly
  useEffect(() => {
    if (!isOpen || !initialAction) return;

    if (initialAction.type === 'reset') {
      setAuthMode('forgot');
      setForgotStep('confirm');
      setResetTokenFromLink(initialAction.token);
      setError('');
      setErrorCode('');
      setCodeMessage(
        tr(
          'Введите новый пароль для завершения восстановления аккаунта.',
          'Бүртгэл сэргээлтийг дуусгахын тулд шинэ нууц үг оруулна уу.',
          'Enter a new password to complete account recovery.'
        )
      );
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
          setError(
            err?.message ||
              tr(
                'Ссылка подтверждения недействительна или истекла.',
                'Баталгаажуулах холбоос хүчингүй эсвэл хугацаа нь дууссан байна.',
                'Verification link is invalid or expired.'
              )
          );
          setErrorCode(err?.code || '');
        })
        .finally(() => {
          setIsLoading(false);
          onClearInitialAction?.();
        });
    }
  }, [isOpen, initialAction, onClearInitialAction, onLogin, onClose, tr]);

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
    setError(
      (err as any)?.message ||
        tr('Произошла ошибка. Попробуйте ещё раз.', 'Алдаа гарлаа. Дахин оролдоно уу.', 'An error occurred. Please try again.')
    );
    setErrorCode('UNKNOWN');
    setRetryHandler(retryFn ? () => retryFn : null);
  };

  const toUserAccount = (user: any): UserAccount => ({
    userId: user.userId,
    email: user.email,
    name: user.name,
    nickname: user.nickname || '',
    preferredLang: user.preferredLang || lang,
    emailVerified: user.emailVerified !== false,
    authProviders: Array.isArray(user.authProviders) ? user.authProviders : [],
    role: user.role,
    plan: user.role === 'admin' ? 'admin' : user.plan,
    safetyPolicy: user.safetyPolicy,
  });

  // 1. Google Sign-Up / Sign-In (minimal OIDC scopes: openid, email, profile)
  const handleRealGoogleSignIn = async () => {
    if (submitLockRef.current || isLoading) return;
    submitLockRef.current = true;
    setIsLoading(true);
    setError('');
    setErrorCode('');
    setSuccessBanner('');
    setRetryHandler(null);

    try {
      const authResult = await googleSignIn(lang);
      const email = authResult.user.email || '';
      const name = authResult.user.displayName || email.split('@')[0] || 'Google User';

      const data = await apiFetch<{ user: any; token?: string }>('/api/auth/login', {
        method: 'POST',
        timeoutMs: AUTH_REQUEST_TIMEOUT_MS,
        headers: authResult.accessToken ? { 'x-google-token': authResult.accessToken } : undefined,
        body: {
          email,
          name,
          preferredLang: lang,
          isGoogleAuth: true,
          idToken: authResult.idToken,
        },
      });

      const account = toUserAccount(data.user);
      purgeLegacyAuthStorage();
      if (data.token) setVolatileSessionToken(data.token);
      void syncUserAccountToFirestore(account);
      onLogin(account, data.token);
      onClose();
    } catch (err) {
      handleRequestFailure(err, handleRealGoogleSignIn);
    } finally {
      submitLockRef.current = false;
      setIsLoading(false);
    }
  };

  // Send single-use temporary login password to email
  const handleSendTempPassword = async () => {
    if (submitLockRef.current || isLoading || cooldownSeconds > 0) return;
    const email = emailInput.trim().toLowerCase();
    if (!isValidEmailFormat(email)) {
      setError(tr('Введите корректный email адрес', 'Зөв имэйл хаяг оруулна уу', 'Enter a valid email address'));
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
        '/api/auth/send-password',
        {
          method: 'POST',
          timeoutMs: AUTH_REQUEST_TIMEOUT_MS,
          headers: gmailToken ? { 'x-google-token': gmailToken } : undefined,
          body: { email, lang },
        }
      );
      setCooldownSeconds(data.retryAfterSeconds || 60);
      setCodeMessage(data.message || copy.sendTempPassHint);
    } catch (err) {
      handleRequestFailure(err, handleSendTempPassword);
    } finally {
      submitLockRef.current = false;
      setIsLoading(false);
    }
  };

  // Firebase native password reset email fallback
  const handleFirebaseResetFallback = async () => {
    if (submitLockRef.current || isLoading) return;
    const email = emailInput.trim().toLowerCase();
    if (!isValidEmailFormat(email)) {
      setError(tr('Введите корректный email адрес', 'Зөв имэйл хаяг оруулна уу', 'Enter a valid email address'));
      return;
    }
    submitLockRef.current = true;
    setIsLoading(true);
    setError('');
    setErrorCode('');
    try {
      await sendFirebasePasswordReset(email, lang);
      setCodeMessage(copy.firebaseResetSent);
    } catch (err) {
      handleRequestFailure(err);
    } finally {
      submitLockRef.current = false;
      setIsLoading(false);
    }
  };

  // Update own profile (name, unique nickname, language)
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || savingProfile) return;
    if (editNickStatus === 'taken' || editNickStatus === 'invalid') {
      setProfileErr(editNickStatus === 'taken' ? copy.nickTaken : copy.nickInvalid);
      return;
    }
    setSavingProfile(true);
    setProfileErr('');
    setProfileMsg('');
    const prevNickname = currentUser.nickname;
    try {
      const data = await apiFetch<{ user: any }>('/api/auth/profile', {
        method: 'PATCH',
        timeoutMs: AUTH_REQUEST_TIMEOUT_MS,
        body: {
          name: editName.trim() || undefined,
          nickname: editNickname.trim().replace(/^@+/, '') || undefined,
          preferredLang: editLang,
        },
      });
      const updated = toUserAccount(data.user);
      setLang(editLang);
      void syncUserAccountToFirestore(updated, prevNickname);
      onLogin(updated);
      setProfileMsg(copy.profileSaved);
      setEditNickStatus('idle');
    } catch (err: any) {
      setProfileErr(err?.message || 'Error');
    } finally {
      setSavingProfile(false);
    }
  };

  // Admin accounts directory loader
  const fetchAdminAccounts = async (searchQuery: string = accountsQuery) => {
    if (!currentUser || currentUser.role !== 'admin') return;
    setLoadingAccounts(true);
    setAccountsErr('');
    try {
      const data = await apiFetch<{ total: number; accounts: any[] }>(
        `/api/admin/accounts?q=${encodeURIComponent(searchQuery.trim())}`
      );
      setAccountsTotal(data.total || 0);
      setAccountsList(Array.isArray(data.accounts) ? data.accounts : []);
    } catch (err: any) {
      setAccountsErr(err?.message || 'Failed to load accounts');
    } finally {
      setLoadingAccounts(false);
    }
  };

  // 2. Request 6-digit Email OTP
  const handleSendEmailCode = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (submitLockRef.current || isLoading || cooldownSeconds > 0) return;

    const email = emailInput.trim().toLowerCase();
    if (!isValidEmailFormat(email)) {
      setError(tr('Введите корректный email адрес', 'Зөв имэйл хаяг оруулна уу', 'Enter a valid email address'));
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
            nickname: nicknameInput.trim().replace(/^@+/, '') || undefined,
            lang,
          },
        }
      );

      setCodeSent(true);
      setCooldownSeconds(data.retryAfterSeconds || 60);
      setCodeMessage(
        data.message ||
          tr(
            'Проверочный 6-значный код отправлен на ваш email.',
            'Баталгаажуулах 6 оронтой код таны имэйл рүү илгээгдлээ.',
            'A 6-digit verification code has been sent to your email.'
          )
      );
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
      setError(tr('Введите корректный email', 'Зөв имэйл хаяг оруулна уу', 'Enter a valid email address'));
      return;
    }
    if (!/^\d{6}$/.test(code)) {
      setError(
        tr(
          'Введите 6-значный проверочный код из письма',
          'Имэйлээр ирсэн 6 оронтой кодыг оруулна уу',
          'Enter the 6-digit verification code from the email'
        )
      );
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
          nickname: nicknameInput.trim().replace(/^@+/, '') || undefined,
          preferredLang: lang,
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
      setError(tr('Введите корректный email', 'Зөв имэйл хаяг оруулна уу', 'Enter a valid email address'));
      return;
    }

    if (authMode === 'register') {
      const strengthError = validateStrongPassword(password, tr);
      if (strengthError) {
        setError(strengthError);
        return;
      }
      if (password !== confirmPasswordInput) {
        setError(tr('Пароли не совпадают', 'Нууц үгүүд таарахгүй байна', 'Passwords do not match'));
        return;
      }

      if (nicknameStatus === 'taken') {
        setError(copy.nickTaken);
        return;
      }
      if (nicknameStatus === 'invalid') {
        setError(copy.nickInvalid);
        return;
      }

      submitLockRef.current = true;
      setIsLoading(true);
      setError('');
      setErrorCode('');
      setRetryHandler(null);

      try {
        const cleanNick = nicknameInput.trim().replace(/^@+/, '');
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
            nickname: cleanNick || undefined,
            preferredLang: lang,
          },
        });

        if (data.requiresVerification) {
          setCodeSent(true);
          setCodeMessage(
            data.message ||
              tr(
                `Мы отправили 6-значный код активации на ${email}.`,
                `Бид ${email} хаяг руу 6 оронтой идэвхжүүлэх код илгээлээ.`,
                `We sent a 6-digit activation code to ${email}.`
              )
          );
          if (data.retryAfterSeconds) setCooldownSeconds(data.retryAfterSeconds);
          setAuthMode('verify-email');
          return;
        }

        if (data.user) {
          const account = toUserAccount(data.user);
          purgeLegacyAuthStorage();
          if (data.token) setVolatileSessionToken(data.token);
          void syncUserAccountToFirestore(account);
          onLogin(account, data.token);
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
      setError(
        tr(
          'Пароль должен содержать минимум 6 символов',
          'Нууц үг хамгийн багадаа 6 тэмдэгттэй байх ёстой',
          'Password must be at least 6 characters long'
        )
      );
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
      setError(tr('Введите корректный email', 'Зөв имэйл хаяг оруулна уу', 'Enter a valid email address'));
      return;
    }
    if (!/^\d{6}$/.test(code)) {
      setError(
        tr(
          'Введите 6-значный код подтверждения из письма',
          'Имэйлээр ирсэн 6 оронтой баталгаажуулах кодыг оруулна уу',
          'Enter the 6-digit confirmation code from the email'
        )
      );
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
      setError(tr('Введите корректный email', 'Зөв имэйл хаяг оруулна уу', 'Enter a valid email address'));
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
          body: { email, lang },
        }
      );
      setCooldownSeconds(data.retryAfterSeconds || 60);
      setCodeMessage(
        data.message ||
          tr(
            `Письмо подтверждения отправлено повторно на ${email}.`,
            `Баталгаажуулах захиаг ${email} хаяг руу дахин илгээлээ.`,
            `Verification email resent to ${email}.`
          )
      );
    } catch (err) {
      handleRequestFailure(err, handleResendVerification);
    } finally {
      submitLockRef.current = false;
      setIsLoading(false);
    }
  };

  // 6. Password Recovery
  const handleRequestPasswordReset = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (submitLockRef.current || isLoading || cooldownSeconds > 0) return;

    const email = emailInput.trim().toLowerCase();
    if (!isValidEmailFormat(email)) {
      setError(tr('Введите корректный email аккаунта', 'Бүртгэлийн зөв имэйл хаяг оруулна уу', 'Enter a valid account email'));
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
          body: { email, lang },
        }
      );
      setCooldownSeconds(data.retryAfterSeconds || 60);
      setCodeMessage(
        data.message ||
          tr(
            'Если аккаунт зарегистрирован, мы отправили 6-значный код сброса пароля на почту.',
            'Бүртгэлтэй бол бид таны имэйл рүү нууц үг сэргээх 6 оронтой код илгээсэн.',
            'If the account is registered, we sent a 6-digit password reset code to your email.'
          )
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
    const strengthErr = validateStrongPassword(passwordInput, tr);
    if (strengthErr) {
      setError(strengthErr);
      return;
    }
    if (passwordInput !== confirmPasswordInput) {
      setError(tr('Пароли не совпадают', 'Нууц үгүүд таарахгүй байна', 'Passwords do not match'));
      return;
    }
    if (!resetTokenFromLink) {
      if (!isValidEmailFormat(email)) {
        setError(tr('Введите email аккаунта', 'Бүртгэлийн имэйл оруулна уу', 'Enter account email'));
        return;
      }
      if (!/^\d{6}$/.test(codeInput.trim())) {
        setError(
          tr(
            'Введите 6-значный код сброса из письма',
            'Имэйлээр ирсэн 6 оронтой сэргээх кодыг оруулна уу',
            'Enter the 6-digit reset code from the email'
          )
        );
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
        data.message ||
          tr(
            'Пароль обновлён. Войдите с новым паролем.',
            'Нууц үг шинэчлэгдлээ. Шинэ нууц үгээрээ нэвтэрнэ үү.',
            'Password updated. Sign in with your new password.'
          )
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

    const strengthErr = validateStrongPassword(newProfilePassword, tr);
    if (strengthErr) {
      setProfilePassError(strengthErr);
      return;
    }
    if (newProfilePassword !== confirmProfilePassword) {
      setProfilePassError(tr('Пароли не совпадают', 'Нууц үгүүд таарахгүй байна', 'Passwords do not match'));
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
      setProfilePassMessage(
        data.message || tr('Пароль сохранён.', 'Нууц үг хадгалагдлаа.', 'Password saved.')
      );
    } catch (err: any) {
      setProfilePassError(
        err?.message ||
          tr(
            'Не удалось обновить пароль.',
            'Нууц үг шинэчилж чадсангүй.',
            'Failed to update password.'
          )
      );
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
      setGmailError(
        err?.message ||
          tr(
            'Не удалось подключить доступ к Gmail.',
            'Gmail хандалтыг холбож чадсангүй.',
            'Failed to connect Gmail access.'
          )
      );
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
      setGmailError(
        err.message ||
          tr('Ошибка подключения к Gmail', 'Gmail-тэй холбогдоход алдаа гарлаа', 'Gmail connection error')
      );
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
        throw new Error(
          tr(
            'Для отправки почты нажмите «Подключить доступ к Gmail».',
            'Захиа илгээхийн тулд «Gmail хандалтыг холбох» дээр дарна уу.',
            'Click "Connect Gmail access" to send emails.'
          )
        );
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
      setSendSuccess(
        tr(
          'Письмо успешно отправлено через Gmail!',
          'Захиа Gmail-ээр амжилттай илгээгдлээ!',
          'Email sent successfully via Gmail!'
        )
      );
      setSendTo('');
      setSendSubject('');
      setSendBody('');
    } catch (err: any) {
      setGmailError(
        err.message ||
          tr('Не удалось отправить письмо', 'Захиа илгээж чадсангүй', 'Failed to send email')
      );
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
          ? tr(
              'Согласие родителя подтверждено и сохранено.',
              'Эцэг эхийн зөвшөөрөл баталгаажиж хадгалагдлаа.',
              'Parental consent verified and saved.'
            )
          : tr(
              'Настройки возраста, школы и срока хранения обновлены.',
              'Нас, сургууль болон хадгалах хугацааны тохиргоо шинэчлэгдлээ.',
              'Age, school, and retention settings updated.'
            )
      );
    } catch (err: any) {
      setSafetyError(
        err?.message ||
          tr(
            'Не удалось сохранить политику безопасности.',
            'Аюулгүй байдлын бодлогыг хадгалж чадсангүй.',
            'Failed to save safety policy.'
          )
      );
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
        tr(
          `Очистка по TTL (${data.retentionDays} дн.) завершена: удалено устаревших записей — ${data.prunedCount}.`,
          `TTL (${data.retentionDays} хоног) цэвэрлэгээ дууслаа: хуучирсан ${data.prunedCount} бичлэг устгагдлаа.`,
          `TTL (${data.retentionDays}d) cleanup complete: removed ${data.prunedCount} expired records.`
        )
      );
    } catch (err: any) {
      setSafetyError(
        err?.message ||
          tr(
            'Не удалось выполнить очистку истории.',
            'Түүхийг цэвэрлэж чадсангүй.',
            'Failed to prune history.'
          )
      );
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
      setSafetyMessage(
        tr(
          'Архив персональных данных (JSON) сохранён.',
          'Хувийн өгөгдлийн архив (JSON) хадгалагдлаа.',
          'Personal data archive (JSON) downloaded.'
        )
      );
    } catch (err: any) {
      setSafetyError(
        err?.message ||
          tr(
            'Не удалось выгрузить персональные данные.',
            'Хувийн өгөгдлийг татаж чадсангүй.',
            'Failed to export personal data.'
          )
      );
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
      setSafetyError(
        err?.message ||
          tr('Не удалось удалить аккаунт.', 'Бүртгэлийг устгаж чадсангүй.', 'Failed to delete account.')
      );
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
        <div className="flex items-start justify-between gap-2 pb-4 border-b border-slate-200">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-blue-50 border border-blue-200 flex items-center justify-center shadow-xs shrink-0">
              <Sparkles className="w-5 h-5 text-blue-600" />
            </div>
            <div className="min-w-0">
              <h2 className="text-xl font-black text-slate-900 truncate">
                {currentUser ? copy.titleAccount : copy.titleAuth}
              </h2>
              <p className="text-xs text-slate-500">
                {copy.subtitleAuth}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div
              className="flex items-center p-0.5 rounded-xl bg-slate-100 border border-slate-200"
              role="group"
              aria-label={copy.languageLabel}
            >
              {(['ru', 'mn', 'en'] as const).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLang(code)}
                  className={`px-2 py-1 rounded-lg text-[10px] font-mono font-bold uppercase transition-colors cursor-pointer ${
                    lang === code
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {code}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={copy.closeLabel}
              className="p-2 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {currentUser ? (
          <div className="space-y-6">
            {/* Tabs for Profile vs Accounts DB (admin) vs Gmail */}
            <div className="flex p-1 bg-slate-100 rounded-xl border border-slate-200 gap-1">
              <button
                type="button"
                onClick={() => setActiveTab('profile')}
                className={`flex-1 py-2 px-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  activeTab === 'profile' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {copy.tabProfile}
              </button>
              {currentUser.role === 'admin' && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('accounts');
                    fetchAdminAccounts(accountsQuery);
                  }}
                  className={`flex-1 py-2 px-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                    activeTab === 'accounts' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>{copy.tabAccountsDb}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setActiveTab('gmail');
                  if (hasGmailToken && gmailMessages.length === 0) {
                    fetchGmailMessages();
                  }
                }}
                className={`flex-1 py-2 px-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  activeTab === 'gmail' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Mail className="w-3.5 h-3.5" />
                <span>{copy.tabGmail}</span>
              </button>
            </div>

            {activeTab === 'profile' ? (
              <div className="space-y-5">
                <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-12 h-12 rounded-full bg-blue-600 text-white font-bold text-lg flex items-center justify-center shadow-xs shrink-0">
                        {currentUser.name ? currentUser.name.charAt(0).toUpperCase() : 'U'}
                      </div>
                      <div className="min-w-0">
                        <div className="font-bold text-slate-900 text-base flex items-center flex-wrap gap-2">
                          <span className="truncate">{currentUser.name}</span>
                          {currentUser.nickname && (
                            <span className="px-2 py-0.5 rounded-md text-[11px] font-mono font-semibold bg-slate-200/70 text-slate-700">
                              @{currentUser.nickname}
                            </span>
                          )}
                          {currentUser.role === 'admin' && (
                            <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-blue-50 text-blue-700 border border-blue-200">
                              {copy.roleAdmin}
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-500 truncate">{currentUser.email}</div>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-200 flex items-center justify-between text-xs">
                    <span className="text-slate-600">{copy.accessLevelLabel}</span>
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
                        ? copy.roleAdmin
                        : currentUser.plan === 'pro'
                        ? 'PRO'
                        : copy.planBasic}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs pt-1">
                    <span className="text-slate-600">{copy.gmailStatusLabel}</span>
                    {hasGmailToken ? (
                      <span className="text-emerald-700 font-semibold flex items-center gap-1">
                        <Check className="w-3.5 h-3.5" /> {copy.gmailConnected}
                      </span>
                    ) : (
                      <span className="text-slate-500 font-medium">
                        {copy.gmailNotRequested}
                      </span>
                    )}
                  </div>
                </div>

                {/* Edit Name, Unique Nickname & Preferred Language */}
                <form
                  onSubmit={handleSaveProfile}
                  className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3"
                >
                  <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                    <Globe className="w-4 h-4 text-blue-600" />
                    <span>{copy.editProfileTitle}</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        {copy.nameLabel}
                      </label>
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => {
                          setEditName(e.target.value);
                          setProfileErr('');
                          setProfileMsg('');
                        }}
                        placeholder={copy.namePlaceholder}
                        className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-900 text-xs focus:outline-none focus:border-blue-600"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        {copy.nicknameLabel}
                      </label>
                      <div className="relative">
                        <AtSign className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                        <input
                          type="text"
                          value={editNickname}
                          onChange={(e) => {
                            setEditNickname(e.target.value);
                            setProfileErr('');
                            setProfileMsg('');
                          }}
                          placeholder={copy.nicknamePlaceholder}
                          className="w-full pl-7 pr-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-900 text-xs focus:outline-none focus:border-blue-600"
                        />
                      </div>
                      {editNickStatus !== 'idle' && (
                        <p
                          className={`text-[10px] mt-1 font-medium ${
                            editNickStatus === 'available'
                              ? 'text-emerald-700'
                              : editNickStatus === 'checking'
                              ? 'text-slate-500'
                              : 'text-rose-600'
                          }`}
                        >
                          {editNickStatus === 'checking'
                            ? copy.nickChecking
                            : editNickStatus === 'available'
                            ? copy.nickAvailable
                            : editNickStatus === 'taken'
                            ? copy.nickTaken
                            : copy.nickInvalid}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-medium text-slate-600">
                      {copy.languageLabel}:
                    </span>
                    <div className="flex items-center gap-1">
                      {(['ru', 'mn', 'en'] as const).map((code) => (
                        <button
                          key={code}
                          type="button"
                          onClick={() => setEditLang(code)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold uppercase cursor-pointer ${
                            editLang === code
                              ? 'bg-blue-600 text-white'
                              : 'bg-white border border-slate-200 text-slate-600'
                          }`}
                        >
                          {code}
                        </button>
                      ))}
                    </div>
                  </div>
                  {profileErr && (
                    <p className="text-[11px] text-rose-600 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{profileErr}</span>
                    </p>
                  )}
                  {profileMsg && (
                    <p className="text-[11px] text-emerald-700 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      <span>{profileMsg}</span>
                    </p>
                  )}
                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="w-full py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {savingProfile ? copy.savingProfileBtn : copy.saveProfileBtn}
                  </button>
                </form>

                {/* Optional password set/update */}
                <form
                  onSubmit={handleSetProfilePassword}
                  className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3"
                >
                  <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-blue-600" />
                    <span>{tr('Установить или обновить пароль', 'Нууц үг тохируулах эсвэл шинэчлэх', 'Set or update password')}</span>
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
                      placeholder={tr(
                        'Новый пароль (мин. 8 символов, буква + цифра)',
                        'Шинэ нууц үг (доод тал нь 8 тэмдэгт, үсэг + тоо)',
                        'New password (min. 8 chars, letter + digit/symbol)'
                      )}
                      className="w-full px-3 py-2 pr-9 rounded-xl bg-white border border-slate-200 text-slate-900 placeholder-slate-400 text-xs focus:outline-none focus:border-blue-600"
                    />
                    <button
                      type="button"
                      onClick={() => setShowProfilePassword((v) => !v)}
                      aria-label={tr('Показать или скрыть пароль', 'Нууц үг харуулах эсвэл нуух', 'Show or hide password')}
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
                    placeholder={copy.confirmPasswordLabel}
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
                    {savingProfilePass
                      ? copy.savingProfileBtn
                      : tr('Обновить пароль', 'Нууц үг шинэчлэх', 'Update password')}
                  </button>
                </form>

                {/* Minor Protection, School Policy, Retention & Data Rights */}
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                      <School className="w-4 h-4 text-blue-600" />
                      <span>{tr('Возраст, школьный режим и защита данных', 'Нас, сургуулийн горим ба өгөгдлийн хамгаалалт', 'Age, school mode & data protection')}</span>
                    </div>
                    {safetyPolicy && (
                      <span className="text-[10px] font-mono text-slate-600">
                        {safetyPolicy.accountType === 'school' ? 'SCHOOL POLICY' : 'STANDARD'} · TTL {safetyPolicy.chatRetentionDays}{tr('д', 'ө', 'd')}
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        {tr('Возрастная категория', 'Насны ангилал', 'Age category')}
                      </label>
                      <select
                        value={ageBand}
                        onChange={(e) => setAgeBand(e.target.value as 'under_13' | 'teen_13_17' | 'adult')}
                        className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-blue-600"
                      >
                        <option value="adult">{tr('Взрослый / Студент (18+)', 'Насанд хүрэгч / Оюутан (18+)', 'Adult / University (18+)')}</option>
                        <option value="teen_13_17">{tr('Подросток (13–17 лет)', 'Өсвөр нас (13–17 нас)', 'Teen (13–17)')}</option>
                        <option value="under_13">{tr('Школьник до 13 лет', '13 хүртэлх насны сурагч', 'Child under 13')}</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        {tr('Профиль среды', 'Орчны горим', 'Environment profile')}
                      </label>
                      <select
                        value={accountTypeInput}
                        onChange={(e) => setAccountTypeInput(e.target.value as 'standard' | 'school')}
                        className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-blue-600"
                      >
                        <option value="standard">{tr('Стандартный личный', 'Энгийн хувийн', 'Standard personal')}</option>
                        <option value="school">{tr('Школьный (безопасный фильтр, без веб-поиска)', 'Сургуулийн (аюулгүй шүүлтүүр, вэб хайлтгүй)', 'School (safe filter, no web search)')}</option>
                      </select>
                    </div>
                  </div>

                  {accountTypeInput === 'school' && (
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        {tr('Домен школы / учебного заведения', 'Сургуулийн / байгууллагын домэйн', 'School / institution domain')}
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
                        <span className="font-semibold text-slate-800">
                          {tr('Согласие родителя (до 13 лет):', 'Эцэг эхийн зөвшөөрөл (13 хүртэл нас):', 'Parental consent (under 13):')}
                        </span>
                        <span
                          className={`font-bold ${
                            safetyPolicy?.parentalConsentStatus === 'verified'
                              ? 'text-emerald-700'
                              : 'text-amber-700'
                          }`}
                        >
                          {safetyPolicy?.parentalConsentStatus === 'verified'
                            ? `${tr('Подтверждено', 'Баталгаажсан', 'Verified')} (${safetyPolicy.maskedParentEmail || 'OK'})`
                            : tr('Требуется подтверждение', 'Баталгаажуулалт шаардлагатай', 'Verification required')}
                        </span>
                      </div>
                      <input
                        type="email"
                        value={parentEmailInput}
                        onChange={(e) => setParentEmailInput(e.target.value)}
                        placeholder={tr('Email родителя или опекуна', 'Эцэг эх эсвэл асран хамгаалагчийн имэйл', 'Parent or guardian email')}
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-600"
                      />
                      <button
                        type="button"
                        onClick={() => handleSaveSafetyPolicy(true)}
                        disabled={savingSafety}
                        className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                      >
                        {savingSafety
                          ? copy.checkingBtn
                          : tr('Подтвердить согласие родителя', 'Эцэг эхийн зөвшөөрлийг баталгаажуулах', 'Verify parental consent')}
                      </button>
                    </div>
                  )}

                  <div className="flex items-end gap-2">
                    <div className="flex-1">
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        {tr('Срок хранения истории (TTL)', 'Түүх хадгалах хугацаа (TTL)', 'History retention period (TTL)')}
                      </label>
                      <select
                        value={retentionDaysInput}
                        onChange={(e) => setRetentionDaysInput(Number(e.target.value))}
                        className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-blue-600"
                      >
                        <option value={7}>{tr('7 дней', '7 хоног', '7 days')}</option>
                        <option value={30}>{tr('30 дней', '30 хоног', '30 days')}</option>
                        <option value={90}>{tr('90 дней', '90 хоног', '90 days')}</option>
                        <option value={365}>{tr('365 дней', '365 хоног', '365 days')}</option>
                      </select>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSaveSafetyPolicy(false)}
                      disabled={savingSafety}
                      className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {tr('Сохранить', 'Хадгалах', 'Save')}
                    </button>
                    <button
                      type="button"
                      onClick={handlePruneHistory}
                      disabled={pruningData}
                      className="px-3 py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {pruningData
                        ? tr('Очистка...', 'Цэвэрлэж байна...', 'Cleaning...')
                        : tr('Очистить по TTL', 'TTL-ээр цэвэрлэх', 'Clean by TTL')}
                    </button>
                  </div>

                  <p className="text-[11px] text-slate-500">
                    {tr(
                      'Все обращения к внешним моделям автоматически очищаются от email, телефонов и номеров документов (PII Scrubbing).',
                      'Гадаад загварууд руу илгээх бүх хүсэлтээс имэйл, утас, баримт бичгийн дугаар автоматаар цэвэрлэгддэг (PII Scrubbing).',
                      'All requests sent to external models are automatically scrubbed of emails, phone numbers, and IDs (PII Scrubbing).'
                    )}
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
                      <span>
                        {exportingData
                          ? tr('Выгрузка...', 'Татаж байна...', 'Exporting...')
                          : tr('Скачать данные (JSON)', 'Өгөгдөл татах (JSON)', 'Download data (JSON)')}
                      </span>
                    </button>
                    {!confirmDeleteStep ? (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteStep(true)}
                        className="py-2 px-3 rounded-xl bg-white hover:bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{tr('Удалить аккаунт', 'Бүртгэл устгах', 'Delete account')}</span>
                      </button>
                    ) : (
                      <div className="w-full p-2.5 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-between gap-2">
                        <span className="text-[11px] text-rose-800 font-medium">
                          {tr(
                            'Удалить профиль, историю, SHIVA-мир и исследования навсегда?',
                            'Профайл, түүх, SHIVA ертөнц болон судалгааг бүрмөсөн устгах уу?',
                            'Permanently delete your profile, history, SHIVA world, and research?'
                          )}
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteStep(false)}
                            className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 text-[11px] font-semibold cursor-pointer"
                          >
                            {tr('Отмена', 'Болих', 'Cancel')}
                          </button>
                          <button
                            type="button"
                            onClick={handleDeleteAccountCompletely}
                            disabled={deletingAccount}
                            className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold cursor-pointer disabled:opacity-50"
                          >
                            {deletingAccount
                              ? tr('Удаление...', 'Устгаж байна...', 'Deleting...')
                              : tr('Подтвердить', 'Баталгаажуулах', 'Confirm')}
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
                  <span>{copy.logoutBtn}</span>
                </button>
              </div>
            ) : activeTab === 'accounts' && currentUser.role === 'admin' ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">{copy.accountsDbTitle}</h3>
                    <p className="text-[11px] text-slate-500">{copy.accountsDbSubtitle}</p>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 text-[11px] font-mono font-bold text-slate-700 shrink-0">
                    {copy.accountsTotal}: {accountsTotal}
                  </span>
                </div>

                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      value={accountsQuery}
                      onChange={(e) => setAccountsQuery(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          fetchAdminAccounts(accountsQuery);
                        }
                      }}
                      placeholder={copy.accountsSearchPlaceholder}
                      className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-blue-600"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => fetchAdminAccounts(accountsQuery)}
                    disabled={loadingAccounts}
                    className="px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${loadingAccounts ? 'animate-spin' : ''}`} />
                    <span>{copy.accountsRefresh}</span>
                  </button>
                </div>

                {accountsErr && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
                    {accountsErr}
                  </div>
                )}

                <div className="max-h-80 overflow-y-auto space-y-2 pr-1">
                  {loadingAccounts && accountsList.length === 0 ? (
                    <div className="py-8 text-center text-xs text-slate-500">{copy.nickChecking}</div>
                  ) : accountsList.length === 0 ? (
                    <div className="py-8 text-center text-xs text-slate-500">{copy.accountsEmpty}</div>
                  ) : (
                    accountsList.map((acc) => (
                      <div
                        key={acc.userId}
                        className="p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="font-bold text-xs text-slate-900 truncate">{acc.name}</span>
                            {acc.nickname && (
                              <span className="px-1.5 py-0.5 rounded bg-white border border-slate-200 text-[10px] font-mono text-slate-700">
                                @{acc.nickname}
                              </span>
                            )}
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                              acc.role === 'admin'
                                ? 'bg-blue-600 text-white'
                                : 'bg-white border border-slate-200 text-slate-600'
                            }`}
                          >
                            {acc.role === 'admin' ? copy.roleAdmin : copy.roleUser}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-600 truncate">{acc.email}</div>
                        <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-slate-500">
                          <span className="px-1.5 py-0.5 rounded bg-white border border-slate-200 font-mono uppercase">
                            {acc.preferredLang || 'ru'}
                          </span>
                          <span className="px-1.5 py-0.5 rounded bg-white border border-slate-200 uppercase">
                            {acc.plan}
                          </span>
                          <span
                            className={`px-1.5 py-0.5 rounded border ${
                              acc.emailVerified
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                                : 'bg-amber-50 border-amber-200 text-amber-700'
                            }`}
                          >
                            {acc.emailVerified ? copy.verifiedLabel : copy.unverifiedLabel}
                          </span>
                          {acc.authProviders?.map((prov) => (
                            <span
                              key={prov}
                              className="px-1.5 py-0.5 rounded bg-slate-200/70 text-slate-700 uppercase font-mono"
                            >
                              {prov}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {!hasGmailToken ? (
                  <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3 text-center">
                    <Mail className="w-8 h-8 text-blue-600 mx-auto" />
                    <div className="text-sm font-bold text-slate-900">
                      {tr('Подключите Gmail при необходимости', 'Шаардлагатай бол Gmail холбоно уу', 'Connect Gmail if needed')}
                    </div>
                    <p className="text-xs text-slate-600">
                      {tr(
                        'Для обычного входа запрашиваются только базовые данные профиля. Вы можете отдельно разрешить чтение и отправку писем через Gmail.',
                        'Энгийн нэвтрэлтэд зөвхөн үндсэн профайлын мэдээлэл шаардана. Та тусад нь Gmail унших, илгээх эрх өгч болно.',
                        'Standard sign-in only requests basic profile details. You can separately grant Gmail read and send permissions.'
                      )}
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
                      {connectingGmail
                        ? tr('Подключение...', 'Холбогдож байна...', 'Connecting...')
                        : tr('Подключить доступ к Gmail', 'Gmail хандалтыг холбох', 'Connect Gmail access')}
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
                        {tr('Управление почтой Gmail', 'Gmail шуудангийн удирдлага', 'Gmail Mail Manager')}
                      </span>
                      <button
                        type="button"
                        onClick={fetchGmailMessages}
                        disabled={loadingGmail}
                        className="px-3 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${loadingGmail ? 'animate-spin' : ''}`} />
                        <span>{copy.accountsRefresh}</span>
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
                        <span>{tr('Отправить письмо через Gmail', 'Gmail-ээр захиа илгээх', 'Send email via Gmail')}</span>
                      </div>
                      <input
                        type="email"
                        value={sendTo}
                        onChange={(e) => setSendTo(e.target.value)}
                        placeholder={tr('Кому: example@gmail.com', 'Хэнд: example@gmail.com', 'To: example@gmail.com')}
                        className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-900 placeholder-slate-400 text-xs focus:outline-none focus:border-blue-600"
                        required
                      />
                      <input
                        type="text"
                        value={sendSubject}
                        onChange={(e) => setSendSubject(e.target.value)}
                        placeholder={tr('Тема письма', 'Захианы сэдэв', 'Email subject')}
                        className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-900 placeholder-slate-400 text-xs focus:outline-none focus:border-blue-600"
                        required
                      />
                      <textarea
                        value={sendBody}
                        onChange={(e) => setSendBody(e.target.value)}
                        placeholder={tr('Текст сообщения...', 'Захианы текст...', 'Message body...')}
                        rows={2}
                        className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-900 placeholder-slate-400 text-xs focus:outline-none focus:border-blue-600 resize-none"
                      />
                      <button
                        type="submit"
                        disabled={sendingEmail}
                        className="w-full py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50 shadow-sm"
                      >
                        <span>
                          {sendingEmail
                            ? tr('Отправка...', 'Илгээж байна...', 'Sending...')
                            : tr('Отправить письмо', 'Захиа илгээх', 'Send email')}
                        </span>
                      </button>
                    </form>

                    <div className="space-y-2">
                      <span className="text-[11px] font-semibold text-slate-600">
                        {tr('Сообщения во входящих Gmail:', 'Gmail ирсэн захианууд:', 'Gmail inbox messages:')}
                      </span>
                      {loadingGmail ? (
                        <div className="py-6 text-center text-xs text-slate-500">
                          {tr('Загрузка писем из Gmail...', 'Gmail-ээс захиа ачаалж байна...', 'Loading Gmail messages...')}
                        </div>
                      ) : gmailMessages.length === 0 ? (
                        <div className="py-6 text-center text-xs text-slate-500">
                          {tr('Писем не найдено или обновите список.', 'Захиа олдсонгүй эсвэл жагсаалтыг шинэчилнэ үү.', 'No messages found or refresh the list.')}
                        </div>
                      ) : (
                        <div className="max-h-48 overflow-y-auto space-y-2 pr-1">
                          {gmailMessages.map((msg: any) => (
                            <div key={msg.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                              <div className="text-blue-700 font-semibold truncate">
                                {tr('Письмо ID:', 'Захиа ID:', 'Message ID:')} {msg.id}
                              </div>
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
            {/* 1. Google Sign-Up / Sign-In Button (minimal scopes) */}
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
                <span>{copy.googleBtn}</span>
              </button>
              <p className="text-[11px] text-slate-500 text-center mt-1.5">
                {copy.googleHint}
              </p>
            </div>

            <div className="relative flex items-center justify-center">
              <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-200"></div></div>
              <span className="relative px-3 bg-white text-[10px] uppercase font-bold tracking-wider text-slate-500">
                {copy.orEmail}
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
                {copy.tabLogin}
              </button>
              <button
                type="button"
                onClick={() => switchMode('email-code')}
                className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  authMode === 'email-code' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {copy.tabEmailCode}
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
                {copy.tabRegister}
              </button>
            </div>

            {successBanner && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>{successBanner}</span>
              </div>
            )}

            {/* Remembered non-secret accounts on this device */}
            {authMode === 'login' && savedDeviceAccounts.length > 0 && (
              <div className="p-3 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
                <div className="text-[11px] font-medium text-slate-600">
                  {tr(
                    'Сохранённые аккаунты на этом устройстве:',
                    'Энэ төхөөрөмж дээр хадгалагдсан бүртгэлүүд:',
                    'Saved accounts on this device:'
                  )}
                </div>
                <div className="space-y-1.5">
                  {savedDeviceAccounts.map((acc) => (
                    <div
                      key={acc.email}
                      className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200"
                    >
                      <button
                        type="button"
                        onClick={() => setEmailInput(acc.email)}
                        className="text-left min-w-0 flex-1 cursor-pointer"
                      >
                        <div className="text-xs font-semibold text-slate-900 truncate">{acc.name}</div>
                        <div className="text-[11px] font-mono text-slate-500 truncate">{acc.email}</div>
                      </button>
                      <button
                        type="button"
                        onClick={() => setSavedDeviceAccounts(removeSavedDeviceAccount(acc.email))}
                        className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                        aria-label={tr('Убрать с устройства', 'Төхөөрөмжөөс хасах', 'Remove from device')}
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Login & Register Forms */}
            {(authMode === 'login' || authMode === 'register') && (
              <form onSubmit={handleSubmitAuth} className="space-y-4">
                {authMode === 'register' && (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        {copy.nameLabel}
                      </label>
                      <input
                        type="text"
                        value={nameInput}
                        onChange={(e) => setNameInput(e.target.value)}
                        placeholder={copy.namePlaceholder}
                        className="w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 text-sm focus:outline-none focus:bg-white focus:border-blue-600"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        {copy.nicknameLabel}
                      </label>
                      <div className="relative">
                        <AtSign className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                        <input
                          type="text"
                          value={nicknameInput}
                          onChange={(e) => {
                            setNicknameInput(e.target.value);
                            setError('');
                          }}
                          placeholder={copy.nicknamePlaceholder}
                          className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 text-sm focus:outline-none focus:bg-white focus:border-blue-600"
                        />
                      </div>
                      <p className="text-[10px] text-slate-500 mt-1">{copy.nicknameHint}</p>
                      {nicknameStatus !== 'idle' && (
                        <p
                          className={`text-[11px] mt-1 font-semibold ${
                            nicknameStatus === 'available'
                              ? 'text-emerald-700'
                              : nicknameStatus === 'checking'
                              ? 'text-slate-500'
                              : 'text-rose-600'
                          }`}
                        >
                          {nicknameStatus === 'checking'
                            ? copy.nickChecking
                            : nicknameStatus === 'available'
                            ? `✓ ${copy.nickAvailable}`
                            : nicknameStatus === 'taken'
                            ? `✕ ${copy.nickTaken}`
                            : `✕ ${copy.nickInvalid}`}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 border border-slate-200">
                      <span className="text-xs font-medium text-slate-700 flex items-center gap-1.5">
                        <Globe className="w-3.5 h-3.5 text-blue-600" />
                        <span>{copy.languageLabel}</span>
                      </span>
                      <div className="flex items-center gap-1">
                        {(['ru', 'mn', 'en'] as const).map((code) => (
                          <button
                            key={code}
                            type="button"
                            onClick={() => setLang(code)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold uppercase cursor-pointer ${
                              lang === code
                                ? 'bg-blue-600 text-white'
                                : 'bg-white border border-slate-200 text-slate-600'
                            }`}
                          >
                            {code}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {copy.emailLabel}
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
                      {copy.passwordLabel}
                    </label>
                    {authMode === 'login' && (
                      <button
                        type="button"
                        onClick={() => switchMode('forgot')}
                        className="text-[11px] text-blue-600 hover:text-blue-700 font-semibold cursor-pointer"
                      >
                        {copy.forgotLink}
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
                      aria-label={
                        showPassword
                          ? tr('Скрыть пароль', 'Нууц үг нуух', 'Hide password')
                          : tr('Показать пароль', 'Нууц үг харуулах', 'Show password')
                      }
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
                        {copy.confirmPasswordLabel}
                      </label>
                      <div className="relative">
                        <input
                          type={showConfirmPassword ? 'text' : 'password'}
                          value={confirmPasswordInput}
                          onChange={(e) => {
                            setConfirmPasswordInput(e.target.value);
                            setError('');
                          }}
                          placeholder="••••••••"
                          className="w-full px-4 py-2.5 pr-10 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 text-sm focus:outline-none focus:bg-white focus:border-blue-600"
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmPassword((v) => !v)}
                          aria-label={
                            showConfirmPassword
                              ? tr('Скрыть пароль', 'Нууц үг нуух', 'Hide password')
                              : tr('Показать пароль', 'Нууц үг харуулах', 'Show password')
                          }
                          className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                        >
                          {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-3 text-[11px] text-slate-500">
                      <span className={passwordHasMinLen ? 'text-emerald-700 font-medium' : ''}>
                        {passwordHasMinLen ? '✓' : '•'} {copy.minLenRule}
                      </span>
                      <span className={passwordHasMix ? 'text-emerald-700 font-medium' : ''}>
                        {passwordHasMix ? '✓' : '•'} {copy.mixRule}
                      </span>
                      {confirmPasswordInput.length > 0 && (
                        <span
                          className={
                            passwordInput === confirmPasswordInput ? 'text-emerald-700 font-medium' : 'text-rose-600 font-medium'
                          }
                        >
                          {passwordInput === confirmPasswordInput ? `✓ ${copy.passMatch}` : `✕ ${copy.passMismatch}`}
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
                        {copy.verifyEmailTitle}
                      </button>
                    )}
                    {retryHandler && (
                      <button
                        type="button"
                        onClick={retryHandler}
                        className="text-rose-800 bg-rose-100 hover:bg-rose-200 px-2.5 py-1 rounded-lg font-semibold cursor-pointer"
                      >
                        {copy.retryBtn}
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
                      ? copy.checkingBtn
                      : authMode === 'login'
                      ? copy.loginBtn
                      : copy.registerBtn}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            )}

            {/* Email OTP & One-Time Password Delivery Mode */}
            {authMode === 'email-code' && (
              <div className="space-y-4">
                {emailDeliveryConfigured === false && (
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                    {copy.smtpMissingNotice}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {copy.otpEmailLabel}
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
                        ? copy.checkingBtn
                        : cooldownSeconds > 0
                        ? `(${cooldownSeconds}s)`
                        : codeSent
                        ? copy.otpResendBtn
                        : copy.otpGetCodeBtn}
                    </button>
                  </div>
                </div>

                {/* Send one-time password to email + Firebase fallback */}
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={handleSendTempPassword}
                      disabled={isLoading || !emailInput || cooldownSeconds > 0}
                      className="flex-1 py-2 px-3 rounded-xl bg-white hover:bg-blue-50 border border-slate-200 hover:border-blue-300 text-slate-800 text-xs font-bold transition-all cursor-pointer disabled:opacity-50"
                    >
                      {copy.sendTempPassBtn}
                    </button>
                    <button
                      type="button"
                      onClick={handleFirebaseResetFallback}
                      disabled={isLoading || !emailInput}
                      className="py-2 px-3 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold transition-all cursor-pointer disabled:opacity-50"
                    >
                      {copy.sendFirebaseResetBtn}
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-500">{copy.sendTempPassHint}</p>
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
                      {copy.otpCodeLabel}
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
                          {copy.retryBtn}
                        </button>
                      )}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={isLoading || codeInput.length < 6}
                    className="w-full py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm flex items-center justify-center gap-2 transition-all shadow-sm cursor-pointer disabled:opacity-50"
                  >
                    <span>{isLoading ? copy.checkingBtn : copy.otpSubmitBtn}</span>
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
                    <span>{copy.back}</span>
                  </button>
                  <span className="text-xs font-bold text-blue-600">{copy.verifyEmailTitle}</span>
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
                      {copy.emailLabel}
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
                      {copy.otpCodeLabel}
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
                      {cooldownSeconds > 0 ? `(${cooldownSeconds}s)` : copy.resendBtn}
                    </button>
                    <button
                      type="submit"
                      disabled={isLoading || codeInput.length < 6}
                      className="flex-1 py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50"
                    >
                      <span>{isLoading ? copy.checkingBtn : copy.activateAccountBtn}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Password Recovery ("Забыли?") & Send Temp Password to Email */}
            {authMode === 'forgot' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className="text-xs text-slate-500 hover:text-slate-900 flex items-center gap-1 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>{copy.backToLogin}</span>
                  </button>
                  <span className="text-xs font-bold text-blue-600">{copy.forgotTitle}</span>
                </div>

                {forgotStep === 'request' ? (
                  <form onSubmit={handleRequestPasswordReset} className="space-y-4">
                    {emailDeliveryConfigured === false && (
                      <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                        {copy.smtpMissingNotice}
                      </div>
                    )}
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        {copy.emailLabel}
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

                    {codeMessage && (
                      <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{codeMessage}</span>
                      </div>
                    )}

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
                            {copy.retryBtn}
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
                          ? copy.checkingBtn
                          : cooldownSeconds > 0
                          ? `(${cooldownSeconds}s)`
                          : copy.sendResetCodeBtn}
                      </span>
                      <ArrowRight className="w-4 h-4" />
                    </button>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={handleSendTempPassword}
                        disabled={isLoading || !emailInput || cooldownSeconds > 0}
                        className="py-2.5 px-3 rounded-xl bg-slate-50 hover:bg-blue-50 border border-slate-200 hover:border-blue-300 text-slate-800 text-xs font-bold transition-all cursor-pointer disabled:opacity-50"
                      >
                        {copy.sendTempPassBtn}
                      </button>
                      <button
                        type="button"
                        onClick={handleFirebaseResetFallback}
                        disabled={isLoading || !emailInput}
                        className="py-2.5 px-3 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold transition-all cursor-pointer disabled:opacity-50"
                      >
                        {copy.sendFirebaseResetBtn}
                      </button>
                    </div>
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
                          {copy.otpCodeLabel}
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
                        {copy.newPasswordLabel}
                      </label>
                      <div className="relative">
                        <input
                          type={showPassword ? 'text' : 'password'}
                          value={passwordInput}
                          onChange={(e) => {
                            setPasswordInput(e.target.value);
                            setError('');
                          }}
                          placeholder="••••••••"
                          className="w-full px-4 py-2.5 pr-10 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 text-sm focus:outline-none focus:bg-white focus:border-blue-600"
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((v) => !v)}
                          aria-label={
                            showPassword
                              ? tr('Скрыть пароль', 'Нууц үг нуух', 'Hide password')
                              : tr('Показать пароль', 'Нууц үг харуулах', 'Show password')
                          }
                          className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        {copy.confirmPasswordLabel}
                      </label>
                      <div className="relative">
                        <input
                          type={showConfirmPassword ? 'text' : 'password'}
                          value={confirmPasswordInput}
                          onChange={(e) => {
                            setConfirmPasswordInput(e.target.value);
                            setError('');
                          }}
                          placeholder="••••••••"
                          className="w-full px-4 py-2.5 pr-10 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 text-sm focus:outline-none focus:bg-white focus:border-blue-600"
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmPassword((v) => !v)}
                          aria-label={
                            showConfirmPassword
                              ? tr('Скрыть пароль', 'Нууц үг нуух', 'Hide password')
                              : tr('Показать пароль', 'Нууц үг харуулах', 'Show password')
                          }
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
                          {cooldownSeconds > 0 ? `${cooldownSeconds}s` : copy.resendBtn}
                        </button>
                      )}
                      <button
                        type="submit"
                        disabled={isLoading}
                        className="flex-1 py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50"
                      >
                        <span>{isLoading ? copy.savingProfileBtn : copy.resetPasswordBtn}</span>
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
