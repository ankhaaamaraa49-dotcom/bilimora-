import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  signInWithPopup,
  GoogleAuthProvider,
  onAuthStateChanged,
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

function mapFirebaseGoogleError(error: any): GoogleAuthError {
  const rawCode = String(error?.code || '');
  const rawMsg = String(error?.message || '');

  if (
    rawCode === 'auth/popup-closed-by-user' ||
    rawCode === 'auth/cancelled-popup-request' ||
    rawCode === 'auth/user-cancelled'
  ) {
    return new GoogleAuthError('CANCELLED', 'Вход через Google отменён пользователем.');
  }

  if (rawCode === 'auth/popup-blocked' || rawMsg.toLowerCase().includes('popup-blocked')) {
    return new GoogleAuthError(
      'POPUP_BLOCKED',
      'Браузер заблокировал всплывающее окно Google. Разрешите всплывающие окна или используйте вход по Email и паролю.'
    );
  }

  if (rawCode === 'auth/unauthorized-domain') {
    return new GoogleAuthError(
      'UNAUTHORIZED_DOMAIN',
      'Текущий домен ещё не добавлен в Firebase Authorized Domains. Используйте вход по Email или обратитесь к администратору.'
    );
  }

  if (rawCode === 'auth/network-request-failed') {
    return new GoogleAuthError(
      'NETWORK_ERROR',
      'Сетевая ошибка при подключении к Google OAuth. Проверьте соединение и повторите попытку.'
    );
  }

  return new GoogleAuthError('AUTH_ERROR', rawMsg || 'Не удалось выполнить вход через Google.');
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
        if (onAuthFailure) onAuthFailure();
      }
    } else {
      cachedAccessToken = null;
      cachedGmailAccessToken = null;
      if (onAuthFailure) onAuthFailure();
    }
  });
};

export const googleSignIn = async (): Promise<{
  user: User;
  accessToken: string;
  idToken: string;
}> => {
  if (isSigningIn) {
    throw new GoogleAuthError('CANCELLED', 'Окно входа Google уже открыто.');
  }
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, googleProvider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    const idToken = await result.user.getIdToken();
    const accessToken = credential?.accessToken || '';
    if (!accessToken && !idToken) {
      throw new GoogleAuthError('AUTH_ERROR', 'Не удалось получить токен подтверждения Google.');
    }
    cachedAccessToken = accessToken || null;
    return { user: result.user, accessToken, idToken };
  } catch (error: any) {
    if (error instanceof GoogleAuthError) {
      throw error;
    }
    throw mapFirebaseGoogleError(error);
  } finally {
    isSigningIn = false;
  }
};

/**
 * Incremental OAuth authorization for explicit Gmail Workspace integration inside the Account modal.
 * Kept separate from primary Google Sign-In so users aren't asked for mailbox permissions just to log in.
 */
export const connectGoogleGmailAccess = async (): Promise<{
  user: User;
  gmailAccessToken: string;
}> => {
  if (isSigningIn) {
    throw new GoogleAuthError('CANCELLED', 'Запрос доступа Google уже выполняется.');
  }
  try {
    isSigningIn = true;
    const gmailProvider = new GoogleAuthProvider();
    gmailProvider.addScope('https://www.googleapis.com/auth/gmail.readonly');
    gmailProvider.addScope('https://www.googleapis.com/auth/gmail.send');
    gmailProvider.setCustomParameters({ prompt: 'consent' });

    const result = await signInWithPopup(auth, gmailProvider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    const gmailAccessToken = credential?.accessToken || '';
    if (!gmailAccessToken) {
      throw new GoogleAuthError(
        'AUTH_ERROR',
        'Не удалось получить токен доступа к Gmail. Повторите попытку и подтвердите разрешения.'
      );
    }
    cachedGmailAccessToken = gmailAccessToken;
    cachedAccessToken = gmailAccessToken;
    return { user: result.user, gmailAccessToken };
  } catch (error: any) {
    if (error instanceof GoogleAuthError) {
      throw error;
    }
    throw mapFirebaseGoogleError(error);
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
