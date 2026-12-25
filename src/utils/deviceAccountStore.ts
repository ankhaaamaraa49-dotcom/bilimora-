import type { ChatMessage, UserAccount } from '../types.ts';

export interface SavedDeviceAccountProfile {
  email: string;
  name: string;
  nickname?: string;
  preferredLang?: 'ru' | 'mn' | 'en';
  lastActiveAt: string;
}

const DEVICE_ACCOUNTS_KEY = 'bilimora_saved_device_accounts_v1';
const DEVICE_CHAT_KEY = 'bilimora_device_chat_history_v1';
const MAX_SAVED_ACCOUNTS = 6;
const MAX_SAVED_MESSAGES = 40;

/**
 * Stores ONLY non-secret display metadata (email, name, nickname, language, timestamp).
 * Passwords and session tokens are NEVER persisted in localStorage.
 */
export function loadSavedDeviceAccounts(): SavedDeviceAccountProfile[] {
  try {
    const raw = localStorage.getItem(DEVICE_ACCOUNTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SavedDeviceAccountProfile =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof item.email === 'string' &&
        typeof item.name === 'string'
    );
  } catch {
    return [];
  }
}

export function rememberDeviceAccount(account: UserAccount): SavedDeviceAccountProfile[] {
  if (!account.email || account.email.endsWith('@bilimora.local')) {
    return loadSavedDeviceAccounts();
  }
  const entry: SavedDeviceAccountProfile = {
    email: account.email,
    name: account.name || account.email.split('@')[0],
    nickname: account.nickname || undefined,
    preferredLang: account.preferredLang,
    lastActiveAt: new Date().toISOString(),
  };
  const next = [
    entry,
    ...loadSavedDeviceAccounts().filter((a) => a.email.toLowerCase() !== entry.email.toLowerCase()),
  ].slice(0, MAX_SAVED_ACCOUNTS);
  try {
    localStorage.setItem(DEVICE_ACCOUNTS_KEY, JSON.stringify(next));
  } catch {
    // Ignore restricted storage or quota
  }
  return next;
}

export function removeSavedDeviceAccount(email: string): SavedDeviceAccountProfile[] {
  const next = loadSavedDeviceAccounts().filter(
    (a) => a.email.toLowerCase() !== email.trim().toLowerCase()
  );
  try {
    localStorage.setItem(DEVICE_ACCOUNTS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  return next;
}

export function loadSavedDeviceChat(): ChatMessage[] | null {
  try {
    const raw = localStorage.getItem(DEVICE_CHAT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return null;
    const valid = parsed.filter(
      (m): m is ChatMessage =>
        Boolean(m) &&
        typeof m === 'object' &&
        typeof m.id === 'string' &&
        (m.role === 'user' || m.role === 'model') &&
        typeof m.text === 'string'
    );
    return valid.length > 0 ? valid.slice(-MAX_SAVED_MESSAGES) : null;
  } catch {
    return null;
  }
}

export function saveDeviceChat(messages: ChatMessage[]): void {
  try {
    const compact = messages.slice(-MAX_SAVED_MESSAGES).map((m) => ({
      ...m,
      isStreaming: false,
      // Keep generated image data URLs only if small enough so chat text always persists reliably
      ...(m.imageUrl && m.imageUrl.length > 180_000 ? { imageUrl: undefined } : {}),
    }));
    localStorage.setItem(DEVICE_CHAT_KEY, JSON.stringify(compact));
  } catch {
    // Retry without image payloads if quota is tight
    try {
      const textOnly = messages.slice(-24).map((m) => ({
        id: m.id,
        role: m.role,
        text: m.text,
        timestamp: m.timestamp,
        mode: m.mode,
      }));
      localStorage.setItem(DEVICE_CHAT_KEY, JSON.stringify(textOnly));
    } catch {
      // Ignore restricted storage
    }
  }
}

export function clearDeviceChat(): void {
  try {
    localStorage.removeItem(DEVICE_CHAT_KEY);
  } catch {
    // Ignore restricted storage
  }
}
