import * as Notifications from 'expo-notifications';
import { useRouter } from 'expo-router';
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Alert, Platform } from 'react-native';

import { useAuth } from '@/context/AuthContext';
import {
  NotificationPayloadData,
  parseNotificationPayload,
  resolveNotificationRoute,
} from '@/services/notifications/notificationRouter';
import {
  isRunningInExpoGo,
  openNotificationSettingsAsync,
  PushRegistrationStatus,
  registerForPushNotificationsAsync,
  savePushToken,
  subscribeToPushTokenRefresh,
} from '@/services/notifications/pushService';
import { isPerfMonitoringEnabled } from '@/hooks/use-render-count';
//
export interface NotificationContextType {
  status: PushRegistrationStatus;
  statusMessage: string;
  expoPushToken: string | null;
  isRegistering: boolean;
  registerNow: (options?: { showFeedback?: boolean }) => Promise<void>;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export const NotificationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const router = useRouter();
  const { isAuthenticated, isLoadingAuth, user, role } = useAuth();

  const [status, setStatus] = useState<PushRegistrationStatus>('idle');
  const [statusMessage, setStatusMessage] = useState<string>(
    'Belum terdaftar. Masuk untuk mengaktifkan notifikasi.'
  );
  const [expoPushToken, setExpoPushToken] = useState<string | null>(null);
  const [isRegistering, setIsRegistering] = useState(false);

  const registeredForUserIdRef = useRef<string | null>(null);
  const lastHandledIdentifierRef = useRef<string | null>(null);
  const pendingPayloadRef = useRef<NotificationPayloadData | null>(null);
  const navTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const registerNow = useCallback(
    async (options?: { showFeedback?: boolean }) => {
      const showFeedback = options?.showFeedback ?? false;

      if (!isAuthenticated || !user?.id) {
        setStatus('idle');
        setStatusMessage('Masuk terlebih dahulu untuk mengaktifkan notifikasi.');
        return;
      }

      setIsRegistering(true);
      setStatus('registering');

      try {
        const result = await registerForPushNotificationsAsync();
        setStatus(result.status);
        setStatusMessage(result.message);

        if (result.status === 'granted' && result.token) {
          setExpoPushToken(result.token);
          const saved = await savePushToken(user.id, result.token);

          if (!saved) {
            setStatus('error');
            setStatusMessage('Token perangkat diperoleh, namun gagal disimpan ke server.');
            if (showFeedback) {
              Alert.alert(
                'Gagal Menyimpan Token',
                'Izin notifikasi aktif, tetapi token gagal disimpan ke Supabase. Coba beberapa saat lagi.'
              );
            }
            return;
          }

          console.info('[Notifications] Perangkat terdaftar untuk user:', user.id);
          if (showFeedback) {
            Alert.alert('Notifikasi Aktif', 'Perangkat berhasil didaftarkan untuk menerima notifikasi TemuIn.');
          }
          return;
        }

        if (result.status === 'denied') {
          Alert.alert(
            'Izin Notifikasi Diperlukan',
            result.message,
            [
              { text: 'Nanti Saja', style: 'cancel' },
              {
                text: 'Buka Pengaturan',
                onPress: () => {
                  openNotificationSettingsAsync().catch(() => {});
                },
              },
            ]
          );
          return;
        }

        if (showFeedback) {
          Alert.alert('Status Notifikasi', result.message);
        }
      } finally {
        setIsRegistering(false);
      }
    },
    [isAuthenticated, user?.id]
  );

  // Task 01: Registrasi otomatis setelah session + profil siap, dan dengarkan refresh token
  useEffect(() => {
    if (isLoadingAuth) {
      return;
    }

    if (!isAuthenticated || !user?.id) {
      registeredForUserIdRef.current = null;
      return;
    }

    if (registeredForUserIdRef.current !== user.id) {
      registeredForUserIdRef.current = user.id;
      void Promise.resolve().then(() => registerNow({ showFeedback: false })).catch((err) => {
        console.warn('[Notifications] Error registrasi otomatis:', err);
      });
    }

    const unsubscribeRefresh = subscribeToPushTokenRefresh(user.id, (newToken) => {
      setExpoPushToken(newToken);
      setStatus('granted');
      setStatusMessage('Notifikasi aktif dan token diperbarui.');
    });

    return () => {
      unsubscribeRefresh();
      if (isPerfMonitoringEnabled()) {
        console.log('[cleanup] PushTokenRefresh listener dilepas');
      }
    };
  }, [isLoadingAuth, isAuthenticated, user?.id, registerNow]);

  // Bersihkan timer navigasi tertunda saat NotificationProvider unmount
  useEffect(() => {
    return () => {
      if (navTimerRef.current) {
        clearTimeout(navTimerRef.current);
        navTimerRef.current = null;
        if (isPerfMonitoringEnabled()) {
          console.log('[cleanup] Notification navigation timer dilepas');
        }
      }
    };
  }, []);

  const navigateWithPayload = useCallback(
    (payload: NotificationPayloadData) => {
      if (isLoadingAuth || !isAuthenticated || !role) {
        pendingPayloadRef.current = payload;
        return;
      }

      const targetRoute = resolveNotificationRoute(payload, role);
      if (!targetRoute) {
        return;
      }

      pendingPayloadRef.current = null;
      if (navTimerRef.current) {
        clearTimeout(navTimerRef.current);
      }
      navTimerRef.current = setTimeout(() => {
        navTimerRef.current = null;
        router.push(targetRoute);
      }, 50);
    },
    [isLoadingAuth, isAuthenticated, role, router]
  );

  const handleNotificationResponse = useCallback(
    (response: Notifications.NotificationResponse | null | undefined) => {
      if (!response) return;

      const identifier = response.notification?.request?.identifier;
      if (identifier && lastHandledIdentifierRef.current === identifier) {
        return;
      }

      const payload = parseNotificationPayload(response.notification?.request?.content?.data);
      if (!payload) {
        return;
      }

      if (identifier) {
        lastHandledIdentifierRef.current = identifier;
      }

      navigateWithPayload(payload);
    },
    [navigateWithPayload]
  );

  // Task 03 (Terminated): Tangani notifikasi terakhir yang membuka aplikasi dari kondisi mati
  const lastNotificationResponse = Notifications.useLastNotificationResponse();
  useEffect(() => {
    if (Platform.OS === 'web' || isRunningInExpoGo()) return;
    handleNotificationResponse(lastNotificationResponse);
  }, [lastNotificationResponse, handleNotificationResponse]);

  // Task 03 (Foreground & Background): Listener saat pengguna mengetuk notifikasi
  useEffect(() => {
    if (Platform.OS === 'web' || isRunningInExpoGo()) return;

    const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
      handleNotificationResponse(response);
    });

    return () => {
      subscription.remove();
      if (isPerfMonitoringEnabled()) {
        console.log('[cleanup] NotificationResponseReceivedListener dilepas');
      }
    };
  }, [handleNotificationResponse]);

  // Task 03 (Guard Integration): Jalankan navigasi tertunda setelah auth & role siap
  useEffect(() => {
    if (isLoadingAuth || !isAuthenticated || !role || !pendingPayloadRef.current) {
      return;
    }

    const pending = pendingPayloadRef.current;
    pendingPayloadRef.current = null;
    const targetRoute = resolveNotificationRoute(pending, role);
    if (!targetRoute) return;

    const timer = setTimeout(() => {
      router.push(targetRoute);
    }, 80);

    return () => clearTimeout(timer);
  }, [isLoadingAuth, isAuthenticated, role, router]);

  const effectiveStatus: PushRegistrationStatus = isAuthenticated ? status : 'idle';
  const effectiveMessage = isAuthenticated
    ? statusMessage
    : 'Belum terdaftar. Masuk untuk mengaktifkan notifikasi.';
  const effectiveToken = isAuthenticated ? expoPushToken : null;

  return (
    <NotificationContext.Provider
      value={{
        status: effectiveStatus,
        statusMessage: effectiveMessage,
        expoPushToken: effectiveToken,
        isRegistering: isAuthenticated ? isRegistering : false,
        registerNow,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};

export function useNotifications(): NotificationContextType {
  const ctx = useContext(NotificationContext);
  if (!ctx) {
    throw new Error('useNotifications harus digunakan di dalam NotificationProvider');
  }
  return ctx;
}
