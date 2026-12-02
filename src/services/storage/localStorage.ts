import AsyncStorage from '@react-native-async-storage/async-storage';

export interface StorageResult<T> {
  ok: boolean;
  data: T | null;
  error?: string;
}

/**
 * LocalStorage Service
 * Menggunakan @react-native-async-storage/async-storage untuk data non-sensitif:
 * - Preferensi aplikasi (tema, filter katalog default, kategori favorit)
 * - Data sementara non-sensitif / UI preferences
 *
 * CATATAN KEAMANAN:
 * Jangan pernah menyimpan password, access token, atau data sensitif di sini.
 * Gunakan SecureStorage (expo-secure-store) untuk data sensitif.
 */

export const localStorage = {
  async setItem(key: string, value: string): Promise<void> {
    try {
      await AsyncStorage.setItem(key, value);
    } catch (e) {
      console.warn(`[LocalStorage] Gagal menyimpan key: ${key}`, e);
    }
  },

  async getItem(key: string): Promise<string | null> {
    try {
      return await AsyncStorage.getItem(key);
    } catch (e) {
      console.warn(`[LocalStorage] Gagal membaca key: ${key}`, e);
      return null;
    }
  },

  async removeItem(key: string): Promise<void> {
    try {
      await AsyncStorage.removeItem(key);
    } catch (e) {
      console.warn(`[LocalStorage] Gagal menghapus key: ${key}`, e);
    }
  },

  async setObject<T>(key: string, value: T): Promise<void> {
    try {
      await AsyncStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      console.warn(`[LocalStorage] Gagal menyimpan object: ${key}`, e);
    }
  },

  async getObject<T>(key: string): Promise<T | null> {
    try {
      const val = await AsyncStorage.getItem(key);
      if (!val) return null;
      return JSON.parse(val) as T;
    } catch (e) {
      console.warn(`[LocalStorage] Gagal membaca object: ${key}`, e);
      return null;
    }
  },

  async setObjectSafe<T>(key: string, value: T): Promise<{ ok: boolean; error?: string }> {
    try {
      await AsyncStorage.setItem(key, JSON.stringify(value));
      return { ok: true };
    } catch (e: unknown) {
      const message =
        e instanceof Error ? e.message : 'Gagal menyimpan data ke penyimpanan lokal.';
      console.warn(`[LocalStorage] Gagal menyimpan object (${key}):`, message);
      return { ok: false, error: message };
    }
  },

  async getObjectSafe<T>(key: string): Promise<StorageResult<T>> {
    try {
      const raw = await AsyncStorage.getItem(key);
      if (!raw) {
        return { ok: true, data: null };
      }
      const parsed = JSON.parse(raw) as T;
      return { ok: true, data: parsed };
    } catch (e: unknown) {
      const message =
        e instanceof Error ? e.message : 'Gagal membaca data dari penyimpanan lokal.';
      console.warn(`[LocalStorage] Gagal membaca object (${key}):`, message);
      return { ok: false, data: null, error: message };
    }
  },

  async clear(): Promise<void> {
    try {
      await AsyncStorage.clear();
    } catch (e) {
      console.warn('[LocalStorage] Gagal menghapus seluruh storage', e);
    }
  },
};
