import { doc, getDocFromServer, getFirestore, setDoc } from 'firebase/firestore';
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

      const userPath = `users/${uid}`;
      const profilePath = `users/${uid}/cognitive_profiles/summary`;
      const email = String(account?.email || firebaseUser.email || '').slice(0, 180);
      const name = String(account?.name || firebaseUser.displayName || 'Ученик Bilimora').slice(0, 120);
      const role = 'user';
      const plan =
        account?.plan === 'pro' || account?.plan === 'ultra' ? account.plan : 'free';

      try {
        if (email) {
          await setDoc(
            doc(db, 'users', uid),
            {
              userId: uid,
              email,
              name,
              role,
              plan,
              updatedAt: summaryPayload.updatedAt,
            },
            { merge: true }
          );
        }
      } catch (err) {
        try {
          handleFirestoreError(err, OperationType.WRITE, userPath);
        } catch {
          // Structured error logged inside handleFirestoreError; fail non-blockingly for offline/non-Firebase accounts
        }
      }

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
