import {
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  setDoc,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { auth, firebaseApp } from './googleAuth.ts';
import type { UserAccount, UserCognitiveProfile } from '../types.ts';

export const db = getFirestore(firebaseApp, firebaseConfig.firestoreDatabaseId);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

let connectionTested = false;

export async function testFirestoreConnection(): Promise<void> {
  if (connectionTested) return;
  connectionTested = true;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

const NICKNAME_PATTERN = /^[a-z0-9_.\-а-яёөү]+$/;

function sanitizeNicknameForFirestore(raw?: string): { nickname: string; nicknameLower: string } | null {
  if (!raw) return null;
  const cleaned = raw.trim().replace(/^@+/, '').slice(0, 32);
  const lower = cleaned.toLowerCase();
  if (lower.length < 2 || !NICKNAME_PATTERN.test(lower)) return null;
  return { nickname: cleaned, nicknameLower: lower };
}

/**
 * Checks if a nickname is available inside Firestore's /nicknames registry.
 */
export async function checkFirestoreNicknameAvailable(rawNickname: string): Promise<boolean | null> {
  if (!auth.currentUser) return null;
  const parsed = sanitizeNicknameForFirestore(rawNickname);
  if (!parsed) return false;
  const path = `nicknames/${parsed.nicknameLower}`;
  try {
    const snap = await getDoc(doc(db, 'nicknames', parsed.nicknameLower));
    if (!snap.exists()) return true;
    return snap.data()?.userId === auth.currentUser.uid;
  } catch (err) {
    try {
      handleFirestoreError(err, OperationType.GET, path);
    } catch {
      return null;
    }
  }
}

/**
 * Persists account profile into Firestore split collections immediately after Google sign-in or profile edit:
 * - /users/{uid} (private PII, owner-only)
 * - /public_profiles/{uid} (non-PII display card: name, nickname, language)
 * - /nicknames/{nicknameLower} (unique nickname reservation)
 */
export async function syncUserAccountToFirestore(
  account: UserAccount | null,
  previousNickname?: string
): Promise<void> {
  const firebaseUser = auth.currentUser;
  if (!firebaseUser || !firebaseUser.uid || !account) return;

  const uid = firebaseUser.uid;
  const nowIso = new Date().toISOString();
  const email = String(account.email || firebaseUser.email || '').trim().slice(0, 180);
  const name = String(account.name || firebaseUser.displayName || 'Learner').trim().slice(0, 120) || 'Learner';
  const preferredLang: 'ru' | 'mn' | 'en' =
    account.preferredLang === 'mn' || account.preferredLang === 'en' ? account.preferredLang : 'ru';
  const plan: 'free' | 'pro' | 'ultra' =
    account.plan === 'pro' || account.plan === 'ultra' ? account.plan : 'free';
  const parsedNick = sanitizeNicknameForFirestore(account.nickname);
  const providers = Array.isArray(account.authProviders)
    ? account.authProviders.filter((p) => typeof p === 'string').slice(0, 5)
    : ['google'];

  if (email) {
    const userPayload: Record<string, unknown> = {
      userId: uid,
      email,
      name,
      preferredLang,
      role: 'user',
      plan,
      emailVerified: account.emailVerified !== false,
      authProviders: providers,
      updatedAt: nowIso,
    };
    if (parsedNick) {
      userPayload.nickname = parsedNick.nickname;
      userPayload.nicknameLower = parsedNick.nicknameLower;
    }
    try {
      await setDoc(doc(db, 'users', uid), userPayload, { merge: true });
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
      } catch {
        // Non-blocking fallback when server DB already persisted the account
      }
    }
  }

  const publicPayload: Record<string, unknown> = {
    userId: uid,
    name,
    preferredLang,
    avatarInitial: name.charAt(0).toUpperCase().slice(0, 2) || 'U',
    updatedAt: nowIso,
  };
  if (parsedNick) {
    publicPayload.nickname = parsedNick.nickname;
    publicPayload.nicknameLower = parsedNick.nicknameLower;
  }

  try {
    await setDoc(doc(db, 'public_profiles', uid), publicPayload, { merge: true });
  } catch (err) {
    try {
      handleFirestoreError(err, OperationType.WRITE, `public_profiles/${uid}`);
    } catch {
      // Non-blocking
    }
  }

  if (parsedNick) {
    const nickPath = `nicknames/${parsedNick.nicknameLower}`;
    try {
      const existingSnap = await getDoc(doc(db, 'nicknames', parsedNick.nicknameLower));
      if (!existingSnap.exists() || existingSnap.data()?.userId === uid) {
        await setDoc(doc(db, 'nicknames', parsedNick.nicknameLower), {
          userId: uid,
          nickname: parsedNick.nickname,
          updatedAt: nowIso,
        });
      }
      const prevParsed = sanitizeNicknameForFirestore(previousNickname);
      if (prevParsed && prevParsed.nicknameLower !== parsedNick.nicknameLower) {
        const oldSnap = await getDoc(doc(db, 'nicknames', prevParsed.nicknameLower));
        if (oldSnap.exists() && oldSnap.data()?.userId === uid) {
          await deleteDoc(doc(db, 'nicknames', prevParsed.nicknameLower));
        }
      }
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, nickPath);
      } catch {
        // Non-blocking
      }
    }
  }
}

let syncTimer: ReturnType<typeof setTimeout> | null = null;
let lastSyncedHash = '';

export function syncUserAndCognitiveSnapshot(
  account: UserAccount | null,
  profile: UserCognitiveProfile | null
): Promise<void> {
  const firebaseUser = auth.currentUser;
  if (!firebaseUser || !firebaseUser.uid || !profile) {
    return Promise.resolve();
  }

  const uid = firebaseUser.uid;
  const boundedInterests = (profile.personalProfile.interests || [])
    .map((item) => String(item).trim().slice(0, 40))
    .filter(Boolean)
    .slice(0, 10);

  const summaryPayload = {
    userId: uid,
    independenceRatio: Math.max(0, Math.min(100, Math.round(profile.humanFirst.independenceRatio || 0))),
    selfSolvedCount: Math.max(0, Math.round(profile.humanFirst.selfSolvedCount || 0)),
    interests: boundedInterests,
    calibrationSamples: Math.max(0, Math.round(profile.confidenceCalibration?.samples || 0)),
    calibrationAvgConfidence: Math.max(
      0,
      Math.min(
        100,
        Math.round(
          profile.confidenceCalibration?.avgConfidence ??
            profile.confidenceCalibration?.lastSelfConfidence ??
            0
        )
      )
    ),
    calibrationAvgAccuracy: Math.max(
      0,
      Math.min(
        100,
        Math.round(
          profile.confidenceCalibration?.avgAccuracy ??
            profile.confidenceCalibration?.lastActualScore ??
            0
        )
      )
    ),
    updatedAt: new Date().toISOString(),
  };

  const hash = JSON.stringify({
    uid,
    independenceRatio: summaryPayload.independenceRatio,
    selfSolvedCount: summaryPayload.selfSolvedCount,
    interests: summaryPayload.interests,
    calibrationSamples: summaryPayload.calibrationSamples,
  });

  if (hash === lastSyncedHash) {
    return Promise.resolve();
  }

  if (syncTimer) {
    clearTimeout(syncTimer);
  }

  return new Promise((resolve) => {
    syncTimer = setTimeout(async () => {
      syncTimer = null;
      const activeUid = auth.currentUser?.uid;
      if (!activeUid || activeUid !== uid) {
        resolve();
        return;
      }

      if (account) {
        await syncUserAccountToFirestore(account);
      }

      const profilePath = `users/${uid}/cognitive_profiles/summary`;
      try {
        await setDoc(doc(db, 'users', uid, 'cognitive_profiles', 'summary'), summaryPayload, {
          merge: true,
        });
        lastSyncedHash = hash;
      } catch (err) {
        try {
          handleFirestoreError(err, OperationType.WRITE, profilePath);
        } catch {
          // Non-blocking fallback to server JSON persistence
        }
      }

      resolve();
    }, 1500);
  });
}
