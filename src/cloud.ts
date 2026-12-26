import 'react-native-url-polyfill/auto';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { createClient } from '@supabase/supabase-js';
import { boundedFetch } from './network';
import { backendConfigured, backendKey, backendUrl } from './backendConfig';

// SecureStore has a small per-value limit. Commit a chunk manifest last so an
// interrupted write leaves the previous session readable. Never put tokens in backups.
const safe = (key: string) => key.replace(/[^a-zA-Z0-9._-]/g, '_');
type Manifest = { generation: string; count: number };
const manifest = (raw: string | null): Manifest | null => {
  if (!raw) return null;
  const v = JSON.parse(raw);
  if (!/^[a-z0-9-]+$/.test(v.generation) || !Number.isInteger(v.count) || v.count < 1 || v.count > 400) throw new Error('Account storage could not be read.');
  return v;
};
const storage = {
  async getItem(key: string) {
    if (Platform.OS === 'web') return typeof sessionStorage === 'undefined' ? null : sessionStorage.getItem(key);
    const root = safe(key), m = manifest(await SecureStore.getItemAsync(root));
    if (!m) return null;
    const chunks = await Promise.all(Array.from({ length: m.count }, (_, i) => SecureStore.getItemAsync(`${root}.${m.generation}.${i}`)));
    if (chunks.some(c => c === null)) throw new Error('Account storage is incomplete. Sign in again.');
    return chunks.join('');
  },
  async setItem(key: string, value: string) {
    if (Platform.OS === 'web') { sessionStorage.setItem(key, value); return; }
    if (value.length > 200_000) throw new Error('Account session exceeds secure storage limits.');
    const root = safe(key), prior = manifest(await SecureStore.getItemAsync(root));
    const generation = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`, count = Math.max(1, Math.ceil(value.length / 500));
    for (let i = 0; i < count; i++) await SecureStore.setItemAsync(`${root}.${generation}.${i}`, value.slice(i * 500, (i + 1) * 500));
    await SecureStore.setItemAsync(root, JSON.stringify({ generation, count }));
    if (prior) await Promise.all(Array.from({ length: prior.count }, (_, i) => SecureStore.deleteItemAsync(`${root}.${prior.generation}.${i}`).catch(() => undefined)));
  },
  async removeItem(key: string) {
    if (Platform.OS === 'web') { sessionStorage.removeItem(key); return; }
    const root = safe(key), prior = manifest(await SecureStore.getItemAsync(root));
    await SecureStore.deleteItemAsync(root);
    if (prior) await Promise.all(Array.from({ length: prior.count }, (_, i) => SecureStore.deleteItemAsync(`${root}.${prior.generation}.${i}`).catch(() => undefined)));
  },
};
export const cloudClient = backendConfigured ? createClient(backendUrl, backendKey, {
  global: { fetch: boundedFetch(fetch) },
  auth: { storage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
}) : null;
