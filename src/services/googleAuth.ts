import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  signInWithPopup,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendPasswordResetEmail,
  type User,
  signOut,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

export const firebaseApp = getApps()[0] ?? initializeApp(firebaseConfig);
export const auth = getAuth(firebaseApp);

// Minimal OpenID Connect / Identity scopes for basic authentication (principle of least privilege)
export const googleProvider = new GoogleAuthProvider();
googleProvider.addScope('openid');
googleProvider.addScope('email');
googleProvider.addScope('profile');
googleProvider.setCustomParameters({ prompt: 'select_account' });

export type GoogleAuthErrorCode =
  | 'CANCELLED'
  | 'POPUP_BLOCKED'
  | 'UNAUTHORIZED_DOMAIN'
  | 'OPERATION_NOT_ALLOWED'
  | 'NETWORK_ERROR'
  | 'AUTH_ERROR';

export class GoogleAuthError extends Error {
  public readonly code: GoogleAuthErrorCode;

  constructor(code: GoogleAuthErrorCode, message: string) {
    super(message);
    this.name = 'GoogleAuthError';
    this.code = code;
  }
}

let isSigningIn = false;
let cachedAccessToken: string | null = null;
let cachedGmailAccessToken: string | null = null;

function mapFirebaseGoogleError(error: any, lang: 'ru' | 'mn' | 'en' = 'ru'): GoogleAuthError {
  const rawCode = String(error?.code || '');
  const rawMsg = String(error?.message || '');
  const pick = (ru: string, mn: string, en: string) =>
    lang === 'mn' ? mn : lang === 'en' ? en : ru;

  if (
    rawCode === 'auth/popup-closed-by-user' ||
    rawCode === 'auth/cancelled-popup-request' ||
    rawCode === 'auth/user-cancelled'
  ) {
    return new GoogleAuthError(
      'CANCELLED',
      pick(
        'Вход через Google отменён пользователем.',
        'Google-ээр нэвтрэх үйлдлийг хэрэглэгч цуцаллаа.',
        'Google sign-in was cancelled.'
      )
    );
  }

  if (rawCode === 'auth/popup-blocked' || rawMsg.toLowerCase().includes('popup-blocked')) {
    return new GoogleAuthError(
      'POPUP_BLOCKED',
      pick(
        'Браузер заблокировал всплывающее окно Google. Разрешите всплывающие окна или войдите по Email и паролю.',
        'Хөтөч Google-ийн цонхыг хаалаа. Pop-up зөвшөөрөх эсвэл имэйл, нууц үгээр нэвтэрнэ үү.',
        'Your browser blocked the Google popup. Allow popups or sign in with email and password.'
      )
    );
  }

  if (rawCode === 'auth/unauthorized-domain') {
    return new GoogleAuthError(
      'UNAUTHORIZED_DOMAIN',
      pick(
        'Текущий домен ещё не добавлен в Firebase Authorized Domains. Добавьте его в Firebase Console или войдите по Email.',
        'Энэ домэйн Firebase Authorized Domains-д нэмэгдээгүй байна. Firebase Console-д нэмэх эсвэл имэйлээр нэвтэрнэ үү.',
        'This domain is not yet allowlisted in Firebase Authorized Domains. Add it in Firebase Console or sign in by email.'
      )
    );
  }

  if (rawCode === 'auth/operation-not-allowed') {
    return new GoogleAuthError(
      'OPERATION_NOT_ALLOWED',
      pick(
        'Этот способ входа ещё не включён в Firebase Console (Authentication → Sign-in method).',
        'Энэ нэвтрэх арга Firebase Console дээр идэвхжээгүй байна (Authentication → Sign-in method).',
        'This sign-in provider is not yet enabled in Firebase Console (Authentication → Sign-in method).'
      )
    );
  }

  if (rawCode === 'auth/network-request-failed') {
    return new GoogleAuthError(
      'NETWORK_ERROR',
      pick(
        'Сетевая ошибка при подключении к Google OAuth. Проверьте соединение и повторите попытку.',
        'Google OAuth-тай холбогдох үед сүлжээний алдаа гарлаа. Интернэтээ шалгаад дахин оролдоно уу.',
        'Network error while connecting to Google OAuth. Check your connection and try again.'
      )
    );
  }

  return new GoogleAuthError(
    'AUTH_ERROR',
    rawMsg ||
      pick(
        'Не удалось выполнить вход через Google.',
        'Google-ээр нэвтэрч чадсангүй.',
        'Failed to sign in with Google.'
      )
  );
}

export const initAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
) => {
  return onAuthStateChanged(auth, async (user: User | null) => {
    if (user) {
      if (cachedAccessToken) {
        if (onAuthSuccess) onAuthSuccess(user, cachedAccessToken);
      } else if (!isSigningIn) {
        try {
          const freshIdToken = await user.getIdToken();
          if (freshIdToken && onAuthSuccess) {
            onAuthSuccess(user, freshIdToken);
            return;
          }
        } catch {
          // Fall through to failure handler
        }
        if (onAuthFailure) onAuthFailure();
      }
    } else {
      cachedAccessToken = null;
      cachedGmailAccessToken = null;
      if (onAuthFailure) onAuthFailure();
    }
  });
};

export const googleSignIn = async (
  lang: 'ru' | 'mn' | 'en' = 'ru'
): Promise<{
  user: User;
  accessToken: string;
  idToken: string;
}> => {
  if (isSigningIn) {
    throw new GoogleAuthError(
      'CANCELLED',
      lang === 'mn'
        ? 'Google нэвтрэх цонх нээлттэй байна.'
        : lang === 'en'
        ? 'Google sign-in popup is already open.'
        : 'Окно входа Google уже открыто.'
    );
  }
  try {
    isSigningIn = true;
    auth.languageCode = lang;
    googleProvider.setCustomParameters({ prompt: 'select_account', hl: lang });
    const result = await signInWithPopup(auth, googleProvider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    const idToken = await result.user.getIdToken();
    const accessToken = credential?.accessToken || '';
    if (!accessToken && !idToken) {
      throw new GoogleAuthError(
        'AUTH_ERROR',
        lang === 'mn'
          ? 'Google баталгаажуулалтын токен авч чадсангүй.'
          : lang === 'en'
          ? 'Could not retrieve Google verification token.'
          : 'Не удалось получить токен подтверждения Google.'
      );
    }
    cachedAccessToken = accessToken || null;
    return { user: result.user, accessToken, idToken };
  } catch (error: any) {
    if (error instanceof GoogleAuthError) {
      throw error;
    }
    throw mapFirebaseGoogleError(error, lang);
  } finally {
    isSigningIn = false;
  }
};

/**
 * Triggers Firebase Authentication's native password reset email (when Email/Password is enabled in Firebase Console).
 */
export const sendFirebasePasswordReset = async (
  email: string,
  lang: 'ru' | 'mn' | 'en' = 'ru'
): Promise<void> => {
  try {
    auth.languageCode = lang;
    await sendPasswordResetEmail(auth, email.trim().toLowerCase());
  } catch (error: any) {
    throw mapFirebaseGoogleError(error, lang);
  }
};

/**
 * Incremental OAuth authorization for explicit Gmail Workspace integration inside the Account modal.
 * Kept separate from primary Google Sign-In so users aren't asked for mailbox permissions just to log in.
 */
export const connectGoogleGmailAccess = async (
  lang: 'ru' | 'mn' | 'en' = 'ru'
): Promise<{
  user: User;
  gmailAccessToken: string;
}> => {
  if (isSigningIn) {
    throw new GoogleAuthError(
      'CANCELLED',
      lang === 'mn'
        ? 'Google зөвшөөрлийн хүсэлт явагдаж байна.'
        : lang === 'en'
        ? 'Google authorization request is already in progress.'
        : 'Запрос доступа Google уже выполняется.'
    );
  }
  try {
    isSigningIn = true;
    const gmailProvider = new GoogleAuthProvider();
    gmailProvider.addScope('https://www.googleapis.com/auth/gmail.readonly');
    gmailProvider.addScope('https://www.googleapis.com/auth/gmail.send');
    gmailProvider.setCustomParameters({ prompt: 'consent', hl: lang });

    const result = await signInWithPopup(auth, gmailProvider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    const gmailAccessToken = credential?.accessToken || '';
    if (!gmailAccessToken) {
      throw new GoogleAuthError(
        'AUTH_ERROR',
        lang === 'mn'
          ? 'Gmail хандалтын токен авч чадсангүй. Дахин оролдоно уу.'
          : lang === 'en'
          ? 'Could not retrieve Gmail access token. Please try again and approve permissions.'
          : 'Не удалось получить токен доступа к Gmail. Повторите попытку и подтвердите разрешения.'
      );
    }
    cachedGmailAccessToken = gmailAccessToken;
    cachedAccessToken = gmailAccessToken;
    return { user: result.user, gmailAccessToken };
  } catch (error: any) {
    if (error instanceof GoogleAuthError) {
      throw error;
    }
    throw mapFirebaseGoogleError(error, lang);
  } finally {
    isSigningIn = false;
  }
};

export const getAccessToken = async (): Promise<string | null> => {
  return cachedGmailAccessToken || cachedAccessToken;
};

export const getGmailAccessToken = async (): Promise<string | null> => {
  return cachedGmailAccessToken;
};

export const setAccessToken = (token: string | null) => {
  cachedAccessToken = token;
};

export const logoutGoogle = async () => {
  try {
    await signOut(auth);
  } finally {
    cachedAccessToken = null;
    cachedGmailAccessToken = null;
  }
};
