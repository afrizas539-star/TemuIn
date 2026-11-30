import Constants, { ExecutionEnvironment } from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Linking, Platform } from 'react-native';

import { supabase } from '@/lib/supabase';

export type PushRegistrationStatus =
  | 'idle'
  | 'registering'
  | 'granted'
  | 'denied'
  | 'expo_go'
  | 'not_physical_device'
  | 'missing_project_id'
  | 'unsupported'
  | 'error';

export interface PushRegistrationResult {
  status: PushRegistrationStatus;
  token?: string;
  message: string;
}

export const NOTIFICATION_CHANNELS = {
  laporan: 'laporan',
  klaim: 'klaim',
  pengumuman: 'pengumuman',
} as const;

let isHandlerConfigured = false;
let currentDevicePushToken: string | null = null;

/**
 * Mengatur perilaku notifikasi saat aplikasi berada di foreground.
 * Menggunakan properti terbaru Expo SDK 58 (shouldShowBanner & shouldShowList).
 */
export function configureNotificationHandler(): void {
  if (isHandlerConfigured || Platform.OS === 'web') {
    return;
  }

  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });

  isHandlerConfigured = true;
}

// Konfigurasi sekali di level modul saat file ini dimuat
configureNotificationHandler();

/**
 * Mendeteksi apakah aplikasi berjalan di dalam Expo Go (StoreClient).
 * Pada Expo SDK 53+, remote push notification di Android tidak tersedia di Expo Go.
 */
export function isRunningInExpoGo(): boolean {
  return (
    Constants.executionEnvironment === ExecutionEnvironment.StoreClient ||
    Constants.appOwnership === 'expo'
  );
}

/**
 * Mengambil EAS projectId dari konfigurasi Expo.
 * Melempar error yang jelas jika belum dijalankan `eas init`.
 */
export function getEasProjectId(): string {
  const projectId =
    Constants?.expoConfig?.extra?.eas?.projectId ??
    Constants?.easConfig?.projectId ??
    '';

  if (typeof projectId !== 'string' || projectId.trim().length === 0) {
    throw new Error(
      'EAS projectId belum dikonfigurasi. Jalankan perintah "eas init" di root project agar extra.eas.projectId terisi di app.json.'
    );
  }

  return projectId.trim();
}

/**
 * Membuat Notification Channel di Android sebelum meminta push token.
 */
export async function ensureAndroidNotificationChannelsAsync(): Promise<void> {
  if (Platform.OS !== 'android') {
    return;
  }

  await Notifications.setNotificationChannelAsync(NOTIFICATION_CHANNELS.laporan, {
    name: 'Pembaruan Laporan',
    description: 'Notifikasi status verifikasi dan penemuan barang hilang.',
    importance: AndroidImportance.HIGH,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: '#0266B3',
  });

  await Notifications.setNotificationChannelAsync(NOTIFICATION_CHANNELS.klaim, {
    name: 'Klaim & Verifikasi',
    description: 'Notifikasi klaim barang baru dan hasil verifikasi petugas.',
    importance: AndroidImportance.HIGH,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: '#0266B3',
  });

  await Notifications.setNotificationChannelAsync(NOTIFICATION_CHANNELS.pengumuman, {
    name: 'Pengumuman Kampus',
    description: 'Informasi umum dan uji notifikasi layanan TemuIn UMM.',
    importance: AndroidImportance.DEFAULT,
    lightColor: '#0266B3',
  });
}

/**
 * Membuka pengaturan sistem aplikasi agar pengguna dapat mengaktifkan izin notifikasi.
 */
export async function openNotificationSettingsAsync(): Promise<void> {
  try {
    await Linking.openSettings();
  } catch (err) {
    console.warn('[PushService] Gagal membuka pengaturan sistem:', err);
  }
}

/**
 * Task 01: Meminta izin notifikasi dan mengambil Expo Push Token perangkat fisik.
 */
export async function registerForPushNotificationsAsync(): Promise<PushRegistrationResult> {
  if (Platform.OS === 'web') {
    return {
      status: 'unsupported',
      message: 'Push notification native tidak tersedia di platform web.',
    };
  }

  if (isRunningInExpoGo()) {
    return {
      status: 'expo_go',
      message:
        'Notifikasi jarak jauh tidak didukung di Expo Go (SDK 53+). Jalankan menggunakan development build (npm run start:dev).',
    };
  }

  if (!Device.isDevice) {
    return {
      status: 'not_physical_device',
      message: 'Registrasi push notification memerlukan perangkat fisik (HP Android/iOS).',
    };
  }

  try {
    await ensureAndroidNotificationChannelsAsync();

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status: requestedStatus } = await Notifications.requestPermissionsAsync();
      finalStatus = requestedStatus;
    }

    if (finalStatus !== 'granted') {
      return {
        status: 'denied',
        message:
          'Izin notifikasi belum diberikan. Aktifkan izin notifikasi di Pengaturan agar tidak ketinggalan pembaruan laporan atau klaim.',
      };
    }

    let projectId: string;
    try {
      projectId = getEasProjectId();
    } catch (projErr: unknown) {
      const msg =
        projErr instanceof Error ? projErr.message : 'EAS projectId belum dikonfigurasi.';
      return {
        status: 'missing_project_id',
        message: msg,
      };
    }

    const tokenResponse = await Notifications.getExpoPushTokenAsync({ projectId });
    const token = tokenResponse.data?.trim();

    if (!token) {
      return {
        status: 'error',
        message: 'Expo Push Token tidak berhasil diperoleh dari perangkat.',
      };
    }

    currentDevicePushToken = token;

    return {
      status: 'granted',
      token,
      message: 'Notifikasi aktif dan perangkat terdaftar.',
    };
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : 'Terjadi kesalahan saat mendaftarkan notifikasi.';
    console.warn('[PushService] Gagal registrasi push notification:', message);
    return {
      status: 'error',
      message,
    };
  }
}

/**
 * Menyimpan atau memindahkan kepemilikan Expo Push Token ke tabel `push_tokens` Supabase.
 */
export async function savePushToken(userId: string, token: string): Promise<boolean> {
  if (!userId || !token) return false;

  const platform = Platform.OS;
  const deviceName = Device.modelName || Device.deviceName || `${Platform.OS} device`;
  currentDevicePushToken = token;

  try {
    // Gunakan RPC aman agar jika token sebelumnya terdaftar atas akun lain di HP yang sama,
    // kepemilikannya otomatis berpindah ke pengguna yang sedang login.
    const { error: rpcError } = await supabase.rpc('claim_device_push_token', {
      p_token: token,
      p_platform: platform,
      p_device_name: deviceName,
    });

    if (!rpcError) {
      return true;
    }

    // Fallback ke upsert langsung jika fungsi RPC belum dibuat di SQL Editor
    const { error: upsertError } = await supabase.from('push_tokens').upsert(
      {
        user_id: userId,
        token,
        platform,
        device_name: deviceName,
        is_active: true,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'token' }
    );

    if (upsertError) {
      console.warn('[PushService] Gagal menyimpan push token ke Supabase:', upsertError.message);
      return false;
    }

    return true;
  } catch (err: unknown) {
    console.warn(
      '[PushService] Error savePushToken:',
      err instanceof Error ? err.message : err
    );
    return false;
  }
}

/**
 * Menonaktifkan token perangkat ini sebelum user logout agar akun berikutnya
 * di HP yang sama tidak menerima notifikasi akun lama.
 */
export async function deactivateCurrentDevicePushToken(userId?: string | null): Promise<void> {
  if (Platform.OS === 'web') return;

  try {
    let tokenToDeactivate = currentDevicePushToken;

    if (!tokenToDeactivate && Device.isDevice && !isRunningInExpoGo()) {
      try {
        const projectId = getEasProjectId();
        const { status } = await Notifications.getPermissionsAsync();
        if (status === 'granted') {
          const tokenRes = await Notifications.getExpoPushTokenAsync({ projectId });
          tokenToDeactivate = tokenRes.data?.trim() || null;
        }
      } catch {
        // Abaikan jika projectId belum ada atau gagal mengambil token saat logout
      }
    }

    if (!tokenToDeactivate) return;

    let query = supabase
      .from('push_tokens')
      .update({
        is_active: false,
        updated_at: new Date().toISOString(),
      })
      .eq('token', tokenToDeactivate);

    if (userId) {
      query = query.eq('user_id', userId);
    }

    const { error } = await query;
    if (error) {
      console.warn('[PushService] Gagal menonaktifkan token saat logout:', error.message);
    }
  } catch (err: unknown) {
    console.warn(
      '[PushService] Error saat menonaktifkan push token:',
      err instanceof Error ? err.message : err
    );
  } finally {
    currentDevicePushToken = null;
  }
}

/**
 * Mendengarkan perubahan push token dari sistem dan langsung menyinkronkan ke server.
 */
export function subscribeToPushTokenRefresh(
  userId: string,
  onSynced?: (newToken: string) => void
): () => void {
  if (Platform.OS === 'web' || isRunningInExpoGo()) {
    return () => {};
  }

  const subscription = Notifications.addPushTokenListener((tokenData) => {
    const newToken = typeof tokenData?.data === 'string' ? tokenData.data.trim() : '';
    if (!newToken) return;

    savePushToken(userId, newToken).then((saved) => {
      if (saved && onSynced) {
        onSynced(newToken);
      }
    });
  });

  return () => {
    subscription.remove();
  };
}

/**
 * Mengirim notifikasi uji melalui Edge Function `send-push` ke perangkat admin sendiri.
 */
export async function sendTestPushNotification(): Promise<{
  success: boolean;
  message: string;
}> {
  try {
    const { data, error } = await supabase.functions.invoke('send-push', {
      body: {
        title: 'Uji Notifikasi TemuIn',
        body: 'Pengiriman push notification dari Edge Function berhasil diterima.',
        channelId: NOTIFICATION_CHANNELS.pengumuman,
        data: {
          screen: 'claim',
        },
      },
    });

    if (error) {
      return {
        success: false,
        message: error.message || 'Gagal memanggil Edge Function send-push.',
      };
    }

    if (data?.skipped) {
      return {
        success: false,
        message:
          data.reason ||
          'Notifikasi dilewati: pastikan perangkat admin ini sudah terdaftar di tabel push_tokens.',
      };
    }

    return {
      success: true,
      message: `Notifikasi uji dikirim (${data?.sentCount ?? 0} berhasil, ${data?.failedCount ?? 0} gagal).`,
    };
  } catch (err: unknown) {
    return {
      success: false,
      message:
        err instanceof Error ? err.message : 'Terjadi kesalahan saat mengirim notifikasi uji.',
    };
  }
}
