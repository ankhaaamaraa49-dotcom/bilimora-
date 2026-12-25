import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import { auth } from './googleAuth.ts';
import { db, handleFirestoreError, OperationType } from './firebaseDb.ts';
import type { ChatMessage, SavedConversationMeta, TeacherMode } from '../types.ts';

const LOCAL_LIST_KEY = 'bilimora_saved_conversations_v1';
const LOCAL_MSG_PREFIX = 'bilimora_saved_conv_msgs_v1_';
const MAX_LOCAL_CONVERSATIONS = 30;
const MAX_MESSAGES_PER_CONV = 120;
const MAX_MESSAGE_TEXT_CHARS = 180_000;

const VALID_MODES = new Set<TeacherMode>([
  'teacher',
  'socrates',
  'examiner',
  'checker',
  'trainer',
  'researcher',
  'architect',
  'debater',
  'inventor',
  'proof',
  'reverse',
  'challenge',
]);

function safeMode(mode?: string): TeacherMode {
  return mode && VALID_MODES.has(mode as TeacherMode) ? (mode as TeacherMode) : 'teacher';
}

export function generateConversationId(): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `conv_${Date.now()}_${rand}`;
}

function makeTitleAndPreview(messages: ChatMessage[], fallbackTitle?: string): { title: string; preview: string } {
  const firstUser = messages.find((m) => m.role === 'user' && m.text.trim().length > 0);
  const lastModel = [...messages].reverse().find((m) => m.role === 'model' && m.text.trim().length > 0);
  const rawTitle = (firstUser?.text || fallbackTitle || 'Новый диалог')
    .replace(/\[[A-Z_]+:[^\]]*\]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  const title = rawTitle.length > 78 ? `${rawTitle.slice(0, 75)}...` : rawTitle || 'Новый диалог';
  const rawPreview = (lastModel?.text || firstUser?.text || '')
    .replace(/```[\s\S]*?```/g, '[code]')
    .replace(/\s+/g, ' ')
    .trim();
  const preview = rawPreview.length > 160 ? `${rawPreview.slice(0, 157)}...` : rawPreview;
  return { title, preview };
}

function sanitizeMessageId(raw: string, fallbackSeq: number): string {
  const cleaned = String(raw || '').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 96);
  return cleaned.length > 0 ? cleaned : `msg_${fallbackSeq}`;
}

function readLocalMetaList(): SavedConversationMeta[] {
  try {
    const raw = localStorage.getItem(LOCAL_LIST_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is SavedConversationMeta => Boolean(item?.id && item?.title))
      .map((item) => ({ ...item, source: 'local' as const }));
  } catch {
    return [];
  }
}

function writeLocalMetaList(items: SavedConversationMeta[]): void {
  try {
    localStorage.setItem(LOCAL_LIST_KEY, JSON.stringify(items.slice(0, MAX_LOCAL_CONVERSATIONS)));
  } catch {
    // Ignore restricted/quota storage errors
  }
}

function saveLocalMessages(conversationId: string, messages: ChatMessage[]): void {
  const compact = messages.slice(-MAX_MESSAGES_PER_CONV).map((m) => ({
    id: m.id,
    role: m.role,
    text: m.text.slice(0, MAX_MESSAGE_TEXT_CHARS),
    timestamp: m.timestamp,
    mode: safeMode(m.mode),
    ...(m.studentAttempt ? { studentAttempt: m.studentAttempt.slice(0, 16_000) } : {}),
    ...(m.finishReason ? { finishReason: m.finishReason.slice(0, 64) } : {}),
    ...(m.truncated ? { truncated: true } : {}),
  }));
  try {
    localStorage.setItem(`${LOCAL_MSG_PREFIX}${conversationId}`, JSON.stringify(compact));
  } catch {
    // Trim older messages if storage quota is tight
    try {
      localStorage.setItem(`${LOCAL_MSG_PREFIX}${conversationId}`, JSON.stringify(compact.slice(-24)));
    } catch {
      // Ignore
    }
  }
}

function loadLocalMessages(conversationId: string): ChatMessage[] {
  try {
    const raw = localStorage.getItem(`${LOCAL_MSG_PREFIX}${conversationId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (m): m is ChatMessage => Boolean(m?.id && (m.role === 'user' || m.role === 'model') && typeof m.text === 'string')
    );
  } catch {
    return [];
  }
}

function deleteLocalMessages(conversationId: string): void {
  try {
    localStorage.removeItem(`${LOCAL_MSG_PREFIX}${conversationId}`);
  } catch {
    // Ignore
  }
}

export function isCloudConversationsActive(): boolean {
  return Boolean(auth.currentUser?.uid);
}

export async function listSavedConversations(): Promise<SavedConversationMeta[]> {
  const uid = auth.currentUser?.uid;
  const localItems = readLocalMetaList();
  if (!uid) {
    return localItems.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  const colPath = `users/${uid}/conversations`;
  try {
    const q = query(
      collection(db, 'users', uid, 'conversations'),
      orderBy('updatedAt', 'desc'),
      limit(40)
    );
    const snap = await getDocs(q);
    const cloudItems: SavedConversationMeta[] = snap.docs.map((d) => {
      const data = d.data() as Record<string, any>;
      return {
        id: d.id,
        title: String(data.title || 'Без названия'),
        preview: String(data.preview || ''),
        mode: safeMode(data.mode),
        messageCount: Number(data.messageCount || 0),
        isResearch: Boolean(data.isResearch),
        researchSessionId: typeof data.researchSessionId === 'string' ? data.researchSessionId : undefined,
        createdAt: String(data.createdAt || new Date().toISOString()),
        updatedAt: String(data.updatedAt || new Date().toISOString()),
        source: 'cloud',
      };
    });
    const seen = new Set(cloudItems.map((c) => c.id));
    const merged = [...cloudItems, ...localItems.filter((l) => !seen.has(l.id))];
    return merged.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  } catch (err) {
    try {
      handleFirestoreError(err, OperationType.LIST, colPath);
    } catch {
      return localItems.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    }
  }
}

export async function saveConversation(params: {
  id: string;
  messages: ChatMessage[];
  mode: TeacherMode;
  titleOverride?: string;
  createdAt?: string;
  isResearch?: boolean;
  researchSessionId?: string;
}): Promise<SavedConversationMeta | null> {
  const usable = params.messages.filter((m) => !m.isStreaming && m.text.trim().length > 0).slice(-MAX_MESSAGES_PER_CONV);
  if (usable.length === 0) return null;

  const nowIso = new Date().toISOString();
  const createdAt = params.createdAt || nowIso;
  const generated = makeTitleAndPreview(usable, params.titleOverride);
  const title = (params.titleOverride?.trim() || generated.title).slice(0, 160);
  const preview = generated.preview.slice(0, 320);

  const uid = auth.currentUser?.uid;
  const localFallbackMeta: SavedConversationMeta = {
    id: params.id,
    title,
    preview,
    mode: safeMode(params.mode),
    messageCount: usable.length,
    isResearch: Boolean(params.isResearch),
    researchSessionId: params.researchSessionId,
    createdAt,
    updatedAt: nowIso,
    source: uid ? 'cloud' : 'local',
  };

  if (!uid) {
    const existing = readLocalMetaList().filter((c) => c.id !== params.id);
    writeLocalMetaList([localFallbackMeta, ...existing]);
    saveLocalMessages(params.id, usable);
    return localFallbackMeta;
  }

  const convPath = `users/${uid}/conversations/${params.id}`;
  const docPayload: Record<string, unknown> = {
    userId: uid,
    title,
    preview,
    mode: safeMode(params.mode),
    messageCount: usable.length,
    isResearch: Boolean(params.isResearch),
    createdAt,
    updatedAt: nowIso,
  };
  if (params.researchSessionId && /^[a-zA-Z0-9_-]{1,128}$/.test(params.researchSessionId)) {
    docPayload.researchSessionId = params.researchSessionId;
  }

  try {
    await setDoc(doc(db, 'users', uid, 'conversations', params.id), docPayload, { merge: false });
    const batch = writeBatch(db);
    usable.forEach((m, idx) => {
      const msgId = sanitizeMessageId(m.id, idx);
      const msgPayload: Record<string, unknown> = {
        userId: uid,
        conversationId: params.id,
        role: m.role === 'user' ? 'user' : 'model',
        text: m.text.slice(0, MAX_MESSAGE_TEXT_CHARS),
        timestamp: String(m.timestamp || '').slice(0, 64),
        mode: safeMode(m.mode || params.mode),
        seq: idx,
        createdAt: nowIso,
      };
      if (m.studentAttempt) {
        msgPayload.studentAttempt = m.studentAttempt.slice(0, 16_000);
      }
      if (m.finishReason) {
        msgPayload.finishReason = String(m.finishReason).slice(0, 64);
      }
      if (m.truncated) {
        msgPayload.truncated = true;
      }
      batch.set(doc(db, 'users', uid, 'conversations', params.id, 'messages', msgId), msgPayload, {
        merge: false,
      });
    });
    await batch.commit();
    return localFallbackMeta;
  } catch (err) {
    try {
      handleFirestoreError(err, OperationType.WRITE, convPath);
    } catch {
      // Fall back to device storage so user never loses their conversation
      const localOnly = { ...localFallbackMeta, source: 'local' as const };
      const existing = readLocalMetaList().filter((c) => c.id !== params.id);
      writeLocalMetaList([localOnly, ...existing]);
      saveLocalMessages(params.id, usable);
      return localOnly;
    }
  }
}

export async function loadConversationMessages(meta: SavedConversationMeta): Promise<ChatMessage[]> {
  const uid = auth.currentUser?.uid;
  if (!uid || meta.source === 'local') {
    return loadLocalMessages(meta.id);
  }
  const msgPath = `users/${uid}/conversations/${meta.id}/messages`;
  try {
    const q = query(
      collection(db, 'users', uid, 'conversations', meta.id, 'messages'),
      orderBy('seq', 'asc'),
      limit(MAX_MESSAGES_PER_CONV)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as Record<string, any>;
      return {
        id: d.id,
        role: data.role === 'user' ? 'user' : 'model',
        text: String(data.text || ''),
        timestamp: String(data.timestamp || ''),
        mode: safeMode(data.mode),
        ...(typeof data.studentAttempt === 'string' ? { studentAttempt: data.studentAttempt } : {}),
        ...(typeof data.finishReason === 'string' ? { finishReason: data.finishReason } : {}),
        ...(data.truncated ? { truncated: true } : {}),
      };
    });
  } catch (err) {
    try {
      handleFirestoreError(err, OperationType.LIST, msgPath);
    } catch {
      return loadLocalMessages(meta.id);
    }
  }
}

export async function renameSavedConversation(
  meta: SavedConversationMeta,
  newTitle: string
): Promise<boolean> {
  const cleaned = newTitle.trim().slice(0, 160);
  if (!cleaned) return false;
  const nowIso = new Date().toISOString();

  const uid = auth.currentUser?.uid;
  if (!uid || meta.source === 'local') {
    const next = readLocalMetaList().map((c) =>
      c.id === meta.id ? { ...c, title: cleaned, updatedAt: nowIso } : c
    );
    writeLocalMetaList(next);
    return true;
  }

  const convPath = `users/${uid}/conversations/${meta.id}`;
  try {
    await setDoc(
      doc(db, 'users', uid, 'conversations', meta.id),
      { title: cleaned, updatedAt: nowIso },
      { merge: true }
    );
    return true;
  } catch (err) {
    try {
      handleFirestoreError(err, OperationType.UPDATE, convPath);
    } catch {
      return false;
    }
  }
}

export async function deleteSavedConversation(meta: SavedConversationMeta): Promise<boolean> {
  const uid = auth.currentUser?.uid;
  const existingLocal = readLocalMetaList();
  if (existingLocal.some((c) => c.id === meta.id)) {
    writeLocalMetaList(existingLocal.filter((c) => c.id !== meta.id));
    deleteLocalMessages(meta.id);
  }
  if (!uid || meta.source === 'local') return true;

  const convPath = `users/${uid}/conversations/${meta.id}`;
  try {
    const msgSnap = await getDocs(collection(db, 'users', uid, 'conversations', meta.id, 'messages'));
    if (!msgSnap.empty) {
      const batch = writeBatch(db);
      msgSnap.docs.forEach((d) => batch.delete(d.ref));
      await batch.commit();
    }
    await deleteDoc(doc(db, 'users', uid, 'conversations', meta.id));
    return true;
  } catch (err) {
    try {
      handleFirestoreError(err, OperationType.DELETE, convPath);
    } catch {
      return false;
    }
  }
}
