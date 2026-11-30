import { Href } from 'expo-router';

import { UserRole } from '@/types';

export interface NotificationPayloadData {
  screen?: string;
  id?: string;
}

const ALLOWED_SCREENS = new Set(['item', 'claim', 'laporan']);

/**
 * Mengekstrak dan memvalidasi payload data dari objek notifikasi Expo.
 * Mengabaikan payload yang tidak dikenal agar tidak pernah navigasi ke path mentah.
 */
export function parseNotificationPayload(rawData: unknown): NotificationPayloadData | null {
  if (!rawData || typeof rawData !== 'object') {
    return null;
  }

  const record = rawData as Record<string, unknown>;
  const rawScreen = typeof record.screen === 'string' ? record.screen.trim().toLowerCase() : '';

  if (!ALLOWED_SCREENS.has(rawScreen)) {
    return null;
  }

  const rawId = typeof record.id === 'string' ? record.id.trim() : '';

  if (rawScreen === 'item' && !rawId) {
    return null;
  }

  return {
    screen: rawScreen,
    ...(rawId ? { id: rawId } : {}),
  };
}

/**
 * Menentukan rute tujuan menggunakan WHITELIST berdasarkan payload dan role pengguna.
 * Jika role tidak berhak atas tujuan, arahkan ke dashboard sesuai role.
 */
export function resolveNotificationRoute(
  payload: NotificationPayloadData | null,
  role: UserRole | null
): Href | null {
  if (!payload || !payload.screen || !role) {
    return null;
  }

  const isAdminRole = role === 'admin' || role === 'super_admin';
  const fallbackRoute: Href = isAdminRole ? '/admin/dashboard' : '/home';

  switch (payload.screen) {
    case 'item': {
      if (!payload.id) {
        return fallbackRoute;
      }
      // Rute /item/[id] tersedia untuk mahasiswa maupun admin yang terautentikasi
      return `/item/${encodeURIComponent(payload.id)}` as Href;
    }

    case 'claim': {
      return isAdminRole ? '/admin/claims' : '/claims';
    }

    case 'laporan': {
      if (isAdminRole) {
        return '/admin/reports';
      }
      // Mahasiswa tidak berhak mengakses /admin/reports -> arahkan ke dashboard mahasiswa
      return '/home';
    }

    default:
      return null;
  }
}
