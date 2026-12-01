import { createClient, SupabaseClient } from '@supabase/supabase-js';

export const SUPABASE_URL = 'https://vwsmyaayksajqbqzzbvn.supabase.co';
export const SUPABASE_ANON_KEY = 'sb_publishable_kuMwTvQZ7FRymnOpop03tQ_BtCP7jVM';

const STORAGE_URL_KEY = 'inhatc_supabase_url';
const STORAGE_ANON_KEY = 'inhatc_supabase_anon_key';

let cachedClient: SupabaseClient | null = null;
let cachedConfigKey = '';

export interface SupabaseRuntimeConfig {
  url: string;
  anonKey: string;
  isOverridden: boolean;
  isConfigured: boolean;
}

export function isValidSupabaseConfig(url: string, anonKey: string): boolean {
  const cleanUrl = url.trim();
  const cleanKey = anonKey.trim();
  if (!cleanUrl || !cleanKey) return false;
  if (cleanUrl === 'YOUR_SUPABASE_URL' || cleanKey === 'YOUR_SUPABASE_ANON_KEY') {
    return false;
  }
  try {
    const parsed = new URL(cleanUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
  } catch {
    return false;
  }
  return cleanKey.length >= 16;
}

export function getSupabaseRuntimeConfig(): SupabaseRuntimeConfig {
  let savedUrl = '';
  let savedKey = '';
  if (typeof window !== 'undefined') {
    savedUrl = window.localStorage.getItem(STORAGE_URL_KEY) || '';
    savedKey = window.localStorage.getItem(STORAGE_ANON_KEY) || '';
  }

  const url = (savedUrl || SUPABASE_URL).trim();
  const anonKey = (savedKey || SUPABASE_ANON_KEY).trim();
  const isOverridden = Boolean(savedUrl || savedKey);
  const isConfigured = isValidSupabaseConfig(url, anonKey);

  return {
    url,
    anonKey,
    isOverridden,
    isConfigured,
  };
}

export function saveSupabaseOverride(url: string, anonKey: string): SupabaseRuntimeConfig {
  if (typeof window !== 'undefined') {
    const cleanUrl = url.trim();
    const cleanKey = anonKey.trim();
    if (cleanUrl) {
      window.localStorage.setItem(STORAGE_URL_KEY, cleanUrl);
    } else {
      window.localStorage.removeItem(STORAGE_URL_KEY);
    }
    if (cleanKey) {
      window.localStorage.setItem(STORAGE_ANON_KEY, cleanKey);
    } else {
      window.localStorage.removeItem(STORAGE_ANON_KEY);
    }
  }
  cachedClient = null;
  cachedConfigKey = '';
  return getSupabaseRuntimeConfig();
}

export function resetSupabaseOverride(): SupabaseRuntimeConfig {
  if (typeof window !== 'undefined') {
    window.localStorage.removeItem(STORAGE_URL_KEY);
    window.localStorage.removeItem(STORAGE_ANON_KEY);
  }
  cachedClient = null;
  cachedConfigKey = '';
  return getSupabaseRuntimeConfig();
}

export function getSupabaseClient(): SupabaseClient | null {
  const config = getSupabaseRuntimeConfig();
  if (!config.isConfigured) {
    return null;
  }
  const key = `${config.url}::${config.anonKey}`;
  if (!cachedClient || cachedConfigKey !== key) {
    cachedClient = createClient(config.url, config.anonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
    cachedConfigKey = key;
  }
  return cachedClient;
}
