/**
 * Server persistence & grading service for Priority One — Transfer Intelligence Engine.
 *
 * Stores parametric tasks issued to each scoped user so answers are verified
 * deterministically on the server without trusting client-side expected values.
 */

import { readJsonStore, writeJsonStore } from '../utils/atomicStore.ts';
import {
  normalizeUserKey,
  recordIndependenceSession,
  type IndependenceMode,
} from './independenceEngine.ts';
import {
  buildTransferAnalytics,
  calibrateNextDifficulty,
  evaluateTransferChallengeAnswer,
  generateParametricTransferTask,
  type PrincipleId,
  type TransferAnalyticsReport,
  type TransferAttemptRecord,
  type TransferChallengeItem,
  type TransferVariantKind,
} from '../../src/math/transferIntelligence.ts';

const STORE_FILENAME = '.server_transfer_store.json';

interface UserTransferStoreBucket {
  userId: string;
  updatedAt: string;
  records: TransferAttemptRecord[];
  activeTasks: Record<string, TransferChallengeItem>;
}

function createEmptyBucket(userId: string): UserTransferStoreBucket {
  return {
    userId,
    updatedAt: new Date().toISOString(),
    records: [],
    activeTasks: {},
  };
}

function loadStore(): Record<string, UserTransferStoreBucket> {
  return readJsonStore<Record<string, UserTransferStoreBucket>>(STORE_FILENAME, {}, (raw) =>
    raw && typeof raw === 'object' && !Array.isArray(raw)
      ? (raw as Record<string, UserTransferStoreBucket>)
      : null
  );
}

function saveStore(store: Record<string, UserTransferStoreBucket>): void {
  writeJsonStore(STORE_FILENAME, store, { throttleBackupMs: 10_000, compact: true });
}

export function getUserTransferAnalytics(rawUserId?: string): {
  analytics: TransferAnalyticsReport;
  records: TransferAttemptRecord[];
} {
  const userId = normalizeUserKey(rawUserId);
  const store = loadStore();
  const bucket = store[userId] || createEmptyBucket(userId);
  return {
    analytics: buildTransferAnalytics(bucket.records),
    records: bucket.records,
  };
}

export function generateAndStoreTransferTask(
  rawUserId: string | undefined,
  params: {
    principleId: PrincipleId;
    variantKind: TransferVariantKind;
    difficulty?: 1 | 2 | 3;
    seed?: number;
  }
): {
  task: TransferChallengeItem;
  calibratedDifficulty: 1 | 2 | 3;
} {
  const userId = normalizeUserKey(rawUserId);
  const store = loadStore();
  const bucket = store[userId] || createEmptyBucket(userId);

  const calibratedDifficulty =
    params.difficulty ?? calibrateNextDifficulty(bucket.records, params.principleId);

  const task = generateParametricTransferTask({
    principleId: params.principleId,
    variantKind: params.variantKind,
    difficulty: calibratedDifficulty,
    seed: params.seed ?? Date.now() + Math.floor(Math.random() * 10_000),
  });

  // Cap stored active tasks per user to keep store compact
  const taskEntries = Object.entries(bucket.activeTasks);
  if (taskEntries.length >= 25) {
    const trimmed = Object.fromEntries(taskEntries.slice(-24));
    bucket.activeTasks = trimmed;
  }
  bucket.activeTasks[task.taskId] = task;
  bucket.updatedAt = new Date().toISOString();
  store[userId] = bucket;
  saveStore(store);

  return { task, calibratedDifficulty };
}

export function submitTransferTaskAttempt(
  rawUserId: string | undefined,
  input: {
    taskId: string;
    answerText: string;
    explanationText?: string;
    usedHint?: boolean;
    independenceMode?: IndependenceMode;
  }
): {
  evaluation: { correct: boolean; feedback: string };
  record: TransferAttemptRecord;
  analytics: TransferAnalyticsReport;
} {
  const userId = normalizeUserKey(rawUserId);
  const store = loadStore();
  const bucket = store[userId] || createEmptyBucket(userId);

  const task = bucket.activeTasks[input.taskId];
  if (!task) {
    throw new Error('TRANSFER_TASK_NOT_FOUND');
  }

  const evaluation = evaluateTransferChallengeAnswer(
    task,
    input.answerText,
    input.explanationText || ''
  );

  const record: TransferAttemptRecord = {
    id: `tr_rec_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toISOString(),
    taskId: task.taskId,
    principleId: task.principleId,
    domain: task.domain,
    variantKind: task.variantKind,
    isTrueTransfer: task.isTrueTransfer,
    difficulty: task.difficulty,
    correct: evaluation.correct,
    identifiedIncompleteData:
      task.expectedKind === 'unidentifiable' ? evaluation.correct : undefined,
    usedHint: Boolean(input.usedHint),
    explanationText: input.explanationText?.trim().slice(0, 1200) || undefined,
  };

  bucket.records = [record, ...bucket.records].slice(0, 100);
  bucket.updatedAt = record.timestamp;
  store[userId] = bucket;
  saveStore(store);

  // Also record into Human Independence Engine telemetry (without punishing hints)
  const mode: IndependenceMode =
    input.independenceMode || (input.usedHint ? 'guided' : 'independent');
  const explanationQuality =
    input.explanationText && input.explanationText.trim().length >= 24
      ? evaluation.correct
        ? 85
        : 55
      : null;

  recordIndependenceSession(userId, {
    topic: `${task.principleTitle} · ${task.domain}`,
    mode,
    startedIndependently: !input.usedHint,
    hintsCount: input.usedHint ? 1 : 0,
    hintTypesUsed: input.usedHint ? ['conceptual'] : [],
    continuedWithoutFurtherHelp: evaluation.correct,
    selfDetectedErrors: 0,
    selfCorrected: false,
    explanationQualityScore: explanationQuality,
    solvedUnfamiliarTask: task.isTrueTransfer && evaluation.correct,
    transferredAcrossDomain: task.isTrueTransfer,
    solvedSuccessfully: evaluation.correct,
  });

  return {
    evaluation,
    record,
    analytics: buildTransferAnalytics(bucket.records),
  };
}

export function deleteUserTransferData(rawUserId?: string): void {
  const userId = normalizeUserKey(rawUserId);
  const store = loadStore();
  if (userId in store) {
    delete store[userId];
    saveStore(store);
  }
}
