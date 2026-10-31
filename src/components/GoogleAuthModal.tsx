import React, { useState } from 'react';
import { 
  X, Sparkles, Shield, User, LogOut, Check, ArrowRight, Lock, 
  Mail, Send, RefreshCw, KeyRound, CheckCircle2, AlertCircle 
} from 'lucide-react';
import type { UserAccount, UserPlan } from '../types.ts';
import { googleSignIn, getAccessToken, logoutGoogle } from '../services/googleAuth.ts';

interface GoogleAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: UserAccount | null;
  onLogin: (account: UserAccount, token?: string) => void;
  onLogout: () => void;
}

export const GoogleAuthModal: React.FC<GoogleAuthModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  onLogin,
  onLogout,
}) => {
  const [authMode, setAuthMode] = useState<'login' | 'register' | 'email-code'>('login');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [nameInput, setNameInput] = useState('');
  const [codeInput, setCodeInput] = useState('');
  const [codeSent, setCodeSent] = useState(false);
  const [codeMessage, setCodeMessage] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Gmail Workspace integration state
  const [activeTab, setActiveTab] = useState<'profile' | 'gmail'>('profile');
  const [gmailMessages, setGmailMessages] = useState<any[]>([]);
  const [loadingGmail, setLoadingGmail] = useState(false);
  const [gmailError, setGmailError] = useState('');
  const [sendTo, setSendTo] = useState('');
  const [sendSubject, setSendSubject] = useState('');
  const [sendBody, setSendBody] = useState('');
  const [sendingEmail, setSendingEmail] = useState(false);
  const [sendSuccess, setSendSuccess] = useState('');

  if (!isOpen) return null;

  // 1. Real Google Sign-In via Firebase Auth & Google Workspace OAuth
  const handleRealGoogleSignIn = async () => {
    setIsLoading(true);
    setError('');
    try {
      const authResult = await googleSignIn();
      if (!authResult || !authResult.user) {
        throw new Error('Вход через Google был отменен или не завершен');
      }

      const googleUser = authResult.user;
      const accessToken = authResult.accessToken;
      const email = googleUser.email || '';
      const name = googleUser.displayName || email.split('@')[0] || 'Пользователь Google';

      // Send to server to establish session & grant admin if user matches
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'x-google-token': accessToken,
        },
        body: JSON.stringify({
          email,
          name,
          isGoogleAuth: true,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Ошибка подтверждения аккаунта на сервере');
      }

      if (data.token) {
        try {
          localStorage.setItem('ai_session_token', data.token);
          localStorage.setItem('ai_user_email', data.user.email);
          localStorage.setItem('ai_google_token', accessToken);
        } catch {}
      }

      const account: UserAccount = {
        email: data.user.email,
        name: data.user.name,
        role: data.user.role,
        plan: data.user.role === 'admin' ? 'admin' : data.user.plan,
      };

      onLogin(account, data.token);
      onClose();
    } catch (err: any) {
      console.error('Google Sign-in failed:', err);
      setError(err.message || 'Ошибка входа через Google. Попробуйте еще раз или используйте Email.');
    } finally {
      setIsLoading(false);
    }
  };

  // 2. Request 6-digit confirmation code via Email
  const handleSendEmailCode = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const email = emailInput.trim().toLowerCase();
    if (!email || !email.includes('@')) {
      setError('Введите корректный email адрес');
      return;
    }

    setIsLoading(true);
    setError('');
    setCodeMessage('');

    try {
      const googleToken = (await getAccessToken()) || localStorage.getItem('ai_google_token') || '';
      const res = await fetch('/api/auth/send-code', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-google-token': googleToken,
        },
        body: JSON.stringify({
          email,
          name: nameInput.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Ошибка отправки кода');
      }

      setCodeSent(true);
      setCodeMessage(data.message || 'Проверочный 6-значный код отправлен вам на email!');
      setAuthMode('email-code');
    } catch (err: any) {
      setError(err.message || 'Не удалось отправить проверочный код на email');
    } finally {
      setIsLoading(false);
    }
  };

  // 3. Verify 6-digit confirmation code
  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = emailInput.trim().toLowerCase();
    const code = codeInput.trim();

    if (!code || code.length < 4) {
      setError('Введите полученный проверочный код из письма');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      const googleToken = (await getAccessToken()) || localStorage.getItem('ai_google_token') || '';
      const res = await fetch('/api/auth/verify-code', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-google-token': googleToken,
        },
        body: JSON.stringify({
          email,
          code,
          name: nameInput.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Неверный код подтверждения');
      }

      if (data.token) {
        try {
          localStorage.setItem('ai_session_token', data.token);
          localStorage.setItem('ai_user_email', data.user.email);
        } catch {}
      }

      const account: UserAccount = {
        email: data.user.email,
        name: data.user.name,
        role: data.user.role,
        plan: data.user.role === 'admin' ? 'admin' : data.user.plan,
      };

      onLogin(account, data.token);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Ошибка проверки кода');
    } finally {
      setIsLoading(false);
    }
  };

  // 4. Password Login / Register
  const handleSubmitAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = emailInput.trim().toLowerCase();
    const password = passwordInput.trim();

    if (!email || !email.includes('@')) {
      setError('Введите корректный email');
      return;
    }
    if (!password) {
      setError('Введите пароль');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      const googleToken = (await getAccessToken()) || localStorage.getItem('ai_google_token') || '';
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'x-google-token': googleToken,
        },
        body: JSON.stringify({
          email,
          password,
          name: nameInput.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Ошибка входа в аккаунт');
      }

      if (data.token) {
        try {
          localStorage.setItem('ai_session_token', data.token);
          localStorage.setItem('ai_user_email', data.user.email);
        } catch {}
      }

      const account: UserAccount = {
        email: data.user.email,
        name: data.user.name,
        role: data.user.role,
        plan: data.user.role === 'admin' ? 'admin' : data.user.plan,
      };

      onLogin(account, data.token);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Ошибка подключения к серверу');
    } finally {
      setIsLoading(false);
    }
  };

  // Gmail Messages fetcher
  const fetchGmailMessages = async () => {
    setLoadingGmail(true);
    setGmailError('');
    try {
      const token = (await getAccessToken()) || localStorage.getItem('ai_google_token') || '';
      if (!token) {
        throw new Error('Для чтения Gmail войдите через Google аккаунт');
      }
      const res = await fetch('/api/gmail/messages', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Не удалось загрузить сообщения Gmail');
      }
      setGmailMessages(data.messages || []);
    } catch (err: any) {
      setGmailError(err.message || 'Ошибка подключения к Gmail API');
    } finally {
      setLoadingGmail(false);
    }
  };

  // Send Email via Gmail API
  const handleSendEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sendTo || !sendSubject) return;
    setSendingEmail(true);
    setSendSuccess('');
    setGmailError('');
    try {
      const token = (await getAccessToken()) || localStorage.getItem('ai_google_token') || '';
      if (!token) {
        throw new Error('Для отправки почты подключите аккаунт Google');
      }
      const res = await fetch('/api/gmail/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          to: sendTo,
          subject: sendSubject,
          body: sendBody,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Ошибка отправки email');
      }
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

  const handleLogoutFull = async () => {
    try {
      await logoutGoogle();
    } catch {}
    localStorage.removeItem('ai_session_token');
    localStorage.removeItem('ai_google_token');
    localStorage.removeItem('ai_user_email');
    onLogout();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-lg rounded-3xl bg-slate-900 border border-slate-800 shadow-2xl p-6 sm:p-8 space-y-6 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-start justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-indigo-600 via-violet-600 to-cyan-400 p-0.5 shadow-lg shadow-indigo-600/30">
              <div className="w-full h-full bg-slate-950 rounded-[14px] flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-indigo-400" />
              </div>
            </div>
            <div>
              <h2 className="text-xl font-black text-white">
                {currentUser ? 'Кабинет аккаунта' : 'Авторизация и доступ'}
              </h2>
              <p className="text-xs text-slate-400">
                Google Workspace, Gmail & Email авторизация
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {currentUser ? (
          <div className="space-y-6">
            {/* Tabs for Profile vs Gmail */}
            <div className="flex p-1 bg-slate-950 rounded-xl border border-slate-800">
              <button
                type="button"
                onClick={() => setActiveTab('profile')}
                className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  activeTab === 'profile' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:text-white'
                }`}
              >
                Профиль и статус
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('gmail');
                  if (gmailMessages.length === 0) fetchGmailMessages();
                }}
                className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  activeTab === 'gmail' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Mail className="w-3.5 h-3.5" />
                <span>Gmail Интеграция</span>
              </button>
            </div>

            {activeTab === 'profile' ? (
              <div className="space-y-5">
                <div className="p-5 rounded-2xl bg-slate-950 border border-slate-800 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-full bg-indigo-600/20 border border-indigo-500/40 text-indigo-300 font-bold text-lg flex items-center justify-center shadow-inner">
                        {currentUser.name ? currentUser.name.charAt(0).toUpperCase() : 'U'}
                      </div>
                      <div>
                        <div className="font-bold text-white text-base flex items-center gap-2">
                          {currentUser.name}
                          {currentUser.role === 'admin' && (
                            <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-amber-500/20 text-amber-300 border border-amber-500/40">
                              👑 Администратор
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-400">{currentUser.email}</div>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs">
                    <span className="text-slate-400">Уровень доступа:</span>
                    <span className={`font-bold px-2 py-0.5 rounded ${
                      currentUser.role === 'admin' 
                        ? 'bg-amber-500/20 text-amber-300' 
                        : currentUser.plan === 'pro' 
                        ? 'bg-indigo-500/20 text-indigo-300' 
                        : 'bg-emerald-500/20 text-emerald-300'
                    }`}>
                      {currentUser.role === 'admin' ? 'Администратор (∞ запросов)' : currentUser.plan === 'pro' ? 'PRO (100 запросов/день)' : 'Нормальный (15 запросов/день)'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs pt-1">
                    <span className="text-slate-400">Google Workspace (Gmail):</span>
                    <span className="text-emerald-400 font-semibold flex items-center gap-1">
                      <Check className="w-3.5 h-3.5" /> Авторизовано
                    </span>
                  </div>
                </div>

                <button
                  onClick={handleLogoutFull}
                  className="w-full py-3 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-300 border border-red-500/30 text-sm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Выйти из аккаунта</span>
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-indigo-400">
                    Управление почтой Gmail
                  </span>
                  <button
                    onClick={fetchGmailMessages}
                    disabled={loadingGmail}
                    className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${loadingGmail ? 'animate-spin' : ''}`} />
                    <span>Обновить</span>
                  </button>
                </div>

                {gmailError && (
                  <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-300">
                    {gmailError}
                  </div>
                )}

                {sendSuccess && (
                  <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>{sendSuccess}</span>
                  </div>
                )}

                {/* Send Email Form */}
                <form onSubmit={handleSendEmail} className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
                  <div className="text-xs font-bold text-white flex items-center gap-1.5">
                    <Send className="w-3.5 h-3.5 text-indigo-400" />
                    <span>Отправить email через Gmail API</span>
                  </div>
                  <input
                    type="email"
                    value={sendTo}
                    onChange={(e) => setSendTo(e.target.value)}
                    placeholder="Кому: example@gmail.com"
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white text-xs focus:outline-none focus:border-indigo-500"
                    required
                  />
                  <input
                    type="text"
                    value={sendSubject}
                    onChange={(e) => setSendSubject(e.target.value)}
                    placeholder="Тема письма"
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white text-xs focus:outline-none focus:border-indigo-500"
                    required
                  />
                  <textarea
                    value={sendBody}
                    onChange={(e) => setSendBody(e.target.value)}
                    placeholder="Текст сообщения..."
                    rows={2}
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white text-xs focus:outline-none focus:border-indigo-500 resize-none"
                  />
                  <button
                    type="submit"
                    disabled={sendingEmail}
                    className="w-full py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50 shadow-md shadow-indigo-600/30"
                  >
                    <span>{sendingEmail ? 'Отправка...' : 'Отправить письмо'}</span>
                  </button>
                </form>

                {/* Messages list */}
                <div className="space-y-2">
                  <span className="text-[11px] font-semibold text-slate-400">Сообщения во входящих Gmail:</span>
                  {loadingGmail ? (
                    <div className="py-6 text-center text-xs text-slate-400">Загрузка писем из Gmail...</div>
                  ) : gmailMessages.length === 0 ? (
                    <div className="py-6 text-center text-xs text-slate-400">Писем не найдено или обновите список.</div>
                  ) : (
                    <div className="max-h-48 overflow-y-auto space-y-2 pr-1">
                      {gmailMessages.map((msg: any) => (
                        <div key={msg.id} className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs space-y-1">
                          <div className="text-indigo-300 font-semibold truncate">Письмо ID: {msg.id}</div>
                          <div className="text-slate-400 text-[10px]">Thread ID: {msg.threadId}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-5">
            {/* 1. Official Google Sign-In Button */}
            <div>
              <button
                type="button"
                onClick={handleRealGoogleSignIn}
                disabled={isLoading}
                className="w-full py-3 px-4 rounded-2xl bg-white hover:bg-slate-100 text-slate-800 font-bold text-sm flex items-center justify-center gap-3 transition-all shadow-lg hover:shadow-xl cursor-pointer disabled:opacity-50"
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
                Мгновенный вход через ваш официальный Google аккаунт и Gmail
              </p>
            </div>

            <div className="relative flex items-center justify-center">
              <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-800"></div></div>
              <span className="relative px-3 bg-slate-900 text-[10px] uppercase font-bold tracking-wider text-slate-500">или по почте</span>
            </div>

            {/* Navigation Tabs */}
            <div className="flex p-1 bg-slate-950 rounded-xl border border-slate-800">
              <button
                type="button"
                onClick={() => { setAuthMode('login'); setError(''); }}
                className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  authMode === 'login' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:text-white'
                }`}
              >
                Пароль
              </button>
              <button
                type="button"
                onClick={() => { setAuthMode('email-code'); setError(''); }}
                className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  authMode === 'email-code' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:text-white'
                }`}
              >
                Код на Email
              </button>
              <button
                type="button"
                onClick={() => { setAuthMode('register'); setError(''); }}
                className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  authMode === 'register' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:text-white'
                }`}
              >
                Регистрация
              </button>
            </div>

            {/* Form Mode: Password Login & Register */}
            {authMode !== 'email-code' && (
              <form onSubmit={handleSubmitAuth} className="space-y-4">
                {authMode === 'register' && (
                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-1">
                      Ваше имя или никнейм
                    </label>
                    <input
                      type="text"
                      value={nameInput}
                      onChange={(e) => setNameInput(e.target.value)}
                      placeholder="Например: Студент"
                      className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-sm focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    value={emailInput}
                    onChange={(e) => { setEmailInput(e.target.value); setError(''); }}
                    placeholder="student@example.com"
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-sm focus:outline-none focus:border-indigo-500"
                    required
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-medium text-slate-400">
                      Пароль
                    </label>
                    <button
                      type="button"
                      onClick={() => setAuthMode('email-code')}
                      className="text-[11px] text-indigo-400 hover:text-indigo-300 font-semibold cursor-pointer"
                    >
                      Забыли? Вход по коду
                    </button>
                  </div>
                  <input
                    type="password"
                    value={passwordInput}
                    onChange={(e) => { setPasswordInput(e.target.value); setError(''); }}
                    placeholder="••••••••"
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-sm focus:outline-none focus:border-indigo-500"
                    required
                  />
                </div>

                {error && (
                  <p className="text-xs text-red-400 font-medium flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{error}</span>
                  </p>
                )}

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm flex items-center justify-center gap-2 transition-all shadow-lg shadow-indigo-600/30 cursor-pointer disabled:opacity-50"
                >
                  <span>{isLoading ? 'Проверка...' : authMode === 'login' ? 'Войти в аккаунт' : 'Зарегистрироваться'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            )}

            {/* Form Mode: 6-Digit Email Code Login */}
            {authMode === 'email-code' && (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">
                    Введите ваш Email для получения письма с кодом
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="email"
                      value={emailInput}
                      onChange={(e) => { setEmailInput(e.target.value); setError(''); }}
                      placeholder="student@example.com"
                      className="flex-1 px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-sm focus:outline-none focus:border-indigo-500"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => handleSendEmailCode()}
                      disabled={isLoading || !emailInput}
                      className="px-4 py-2.5 rounded-xl bg-indigo-600/30 hover:bg-indigo-600/50 text-indigo-300 font-bold text-xs border border-indigo-500/40 transition-all cursor-pointer disabled:opacity-50 shrink-0"
                    >
                      {isLoading ? 'Отправка...' : codeSent ? 'Отправить повторно' : 'Выслать код'}
                    </button>
                  </div>
                </div>

                {codeMessage && (
                  <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{codeMessage}</span>
                  </div>
                )}

                <form onSubmit={handleVerifyCode} className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-1">
                      6-значный проверочный код из письма
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        value={codeInput}
                        onChange={(e) => { setCodeInput(e.target.value.replace(/\D/g, '').slice(0, 6)); setError(''); }}
                        placeholder="123456"
                        maxLength={6}
                        className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-800 text-white text-center font-mono tracking-widest text-lg font-bold focus:outline-none focus:border-indigo-500"
                        required
                      />
                      <KeyRound className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-500" />
                    </div>
                  </div>

                  {error && (
                    <p className="text-xs text-red-400 font-medium flex items-center gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{error}</span>
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={isLoading || codeInput.length < 4}
                    className="w-full py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm flex items-center justify-center gap-2 transition-all shadow-lg shadow-indigo-600/30 cursor-pointer disabled:opacity-50"
                  >
                    <span>{isLoading ? 'Проверка кода...' : 'Подтвердить и войти'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
