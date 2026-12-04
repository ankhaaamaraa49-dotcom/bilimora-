import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = (import.meta as any).env?.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = (import.meta as any).env?.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
  supabaseAnonKey &&
  supabaseUrl.startsWith('http') &&
  supabaseAnonKey.length > 20
);

export const supabaseClient: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl!, supabaseAnonKey!)
  : null;

export function getPersistenceStatus() {
  return {
    backendConnected: isSupabaseConfigured,
    modeLabel: isSupabaseConfigured ? 'Supabase Cloud Sync' : 'Local Browser Storage',
    detail: isSupabaseConfigured
      ? 'Синхронизация с облачной базой Supabase активна.'
      : 'Данные рабочего пространства сохраняются локально в браузере (переменные VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY не заданы).',
  };
}
