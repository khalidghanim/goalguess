import { Platform } from 'react-native';
import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database.types';

// URL polyfill is only needed on native (React Native lacks a global URL)
if (Platform.OS !== 'web') {
  require('react-native-url-polyfill/auto');
}

// ─── storage adapters ─────────────────────────────────────────────────────────

// Web: plain localStorage (no native secure enclave needed in a browser)
const LocalStorageAdapter = {
  getItem:    (key: string) => Promise.resolve(localStorage.getItem(key)),
  setItem:    (key: string, value: string) => { localStorage.setItem(key, value); return Promise.resolve(); },
  removeItem: (key: string) => { localStorage.removeItem(key); return Promise.resolve(); },
};

// Native: expo-secure-store (Keychain / Keystore)
// Imported lazily so the web bundle never tries to resolve the native module
const getNativeStorage = () => {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const SecureStore = require('expo-secure-store');
  return {
    getItem:    (key: string) => SecureStore.getItemAsync(key),
    setItem:    (key: string, value: string) => SecureStore.setItemAsync(key, value),
    removeItem: (key: string) => SecureStore.deleteItemAsync(key),
  };
};

// ─── client ───────────────────────────────────────────────────────────────────

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Missing Supabase environment variables. Check EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY.',
  );
}

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: Platform.OS === 'web' ? LocalStorageAdapter : getNativeStorage(),
    autoRefreshToken: true,
    persistSession: true,
    // On web, Supabase reads the auth code from the URL after an OAuth redirect
    detectSessionInUrl: Platform.OS === 'web',
  },
});
